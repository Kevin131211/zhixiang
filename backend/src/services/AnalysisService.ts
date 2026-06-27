import { v4 as uuidv4 } from 'uuid';
import { AIFactory } from '../ai/AIFactory.js';
import {
  AIConfig,
  ChatMessage,
  ChatResult,
  ChatStreamCallbacks,
} from '../ai/AIProvider.js';
import { GitHubService } from './GitHubService.js';
import { AnalysisStorage, AnalysisReport } from './AnalysisStorage.js';
import { PromptBuilder, RepoContext } from '../ai/PromptBuilder.js';
import { usageStorage, UsageKind } from './UsageStorage.js';
import { estimateCostUSD } from '../ai/pricing.js';
import { RepoSearchTool, SearchIntent } from './RepoSearchTool.js';

async function recordUsage(
  kind: UsageKind,
  aiConfig: AIConfig,
  result: ChatResult | null,
  durationMs: number,
  success: boolean,
  errorMessage?: string
) {
  const prompt = result?.usage?.promptTokens || 0;
  const completion = result?.usage?.completionTokens || 0;
  const total = result?.usage?.totalTokens || prompt + completion;
  await usageStorage.record({
    timestamp: new Date().toISOString(),
    kind,
    provider: aiConfig.provider,
    model: aiConfig.model,
    baseURL: aiConfig.baseURL,
    promptTokens: prompt || undefined,
    completionTokens: completion || undefined,
    totalTokens: total || undefined,
    estimatedCostUSD: total ? estimateCostUSD(aiConfig.model, prompt, completion) : 0,
    durationMs,
    success,
    errorMessage,
  });
}

/**
 * 抓取 top N 仓库的内容详情（README + 顶层目录 + 元信息）
 */
async function fetchRepoContextForActivity(
  github: GitHubService,
  repoNames: string[],
  limit: number
): Promise<RepoContext[]> {
  const targets = repoNames.slice(0, limit);
  const results: RepoContext[] = [];
  await Promise.all(
    targets.map(async (name) => {
      try {
        const [info, readme, tree] = await Promise.all([
          github.getRepoInfo(name).catch(() => null),
          github.getReadme(name).catch(() => null),
          github.getRepoTree(name).catch(() => []),
        ]);
        results.push({
          name,
          description: info?.description,
          topics: info?.topics,
          homepage: info?.homepage,
          language: info?.language,
          readme,
          tree: tree.map((t) => `${t.path}${t.type === 'dir' ? '/' : ''}`),
        });
      } catch {
        // 跳过失败仓库
      }
    })
  );
  // 保持原 order
  results.sort((a, b) => targets.indexOf(a.name) - targets.indexOf(b.name));
  return results;
}

export class AnalysisService {
  private storage: AnalysisStorage;

  constructor() {
    this.storage = new AnalysisStorage();
  }

  async initialize() {
    await this.storage.initialize();
    await usageStorage.initialize();
  }

  async generateAnalysis(
    aiConfig: AIConfig,
    githubToken: string,
    timeRange: number,
    customRequirement?: string,
    includeRepoContent = true,
    repoContentLimit = 3
  ): Promise<string> {
    const reportId = uuidv4();

    const report: AnalysisReport = {
      id: reportId,
      timeRange,
      content: '',
      createdAt: new Date().toISOString(),
      status: 'pending',
      customRequirement,
      messages: [],
    };

    await this.storage.saveReport(report);

    this.performAnalysis(
      reportId,
      aiConfig,
      githubToken,
      timeRange,
      customRequirement,
      includeRepoContent,
      repoContentLimit
    ).catch((error) => {
      console.error('分析生成失败:', error);
    });

    return reportId;
  }

  private async performAnalysis(
    reportId: string,
    aiConfig: AIConfig,
    githubToken: string,
    timeRange: number,
    customRequirement: string | undefined,
    includeRepoContent: boolean,
    repoContentLimit: number
  ): Promise<void> {
    const started = Date.now();
    let result: ChatResult | null = null;
    try {
      const githubService = new GitHubService(githubToken);
      const activityData = await githubService.getActivityData(timeRange);

      // 抓 top N 仓库内容详情
      let repoContext: RepoContext[] | undefined;
      if (includeRepoContent && activityData.repositories.length > 0) {
        const topNames = activityData.repositories
          .slice(0, repoContentLimit)
          .map((r) => r.name);
        repoContext = await fetchRepoContextForActivity(
          githubService,
          topNames,
          repoContentLimit
        );
      }

      const prompt = PromptBuilder.buildAnalysisPrompt(
        activityData,
        timeRange,
        customRequirement,
        repoContext
      );

      const aiProvider = AIFactory.createProvider(aiConfig);
      result = await aiProvider.generateAnalysis(prompt);

      const initialMessages: ChatMessage[] = [
        {
          role: 'system',
          content:
            '你是一个专业的GitHub数据分析专家。当上下文中提供了仓库的真实 README、目录结构等内容时，请基于真实内容做具体分析，不要回避或声称"无法访问 GitHub"。',
        },
        { role: 'user', content: prompt },
        { role: 'assistant', content: result.content },
      ];

      await this.storage.updateReport(reportId, {
        status: 'completed',
        content: result.content,
        messages: initialMessages,
        analyzedRepos: repoContext?.map((r) => r.name),
      });

      await recordUsage('analysis', aiConfig, result, Date.now() - started, true);
    } catch (error: any) {
      await this.storage.updateReport(reportId, {
        status: 'failed',
        error: error.message || '分析生成失败',
      });
      await recordUsage(
        'analysis',
        aiConfig,
        result,
        Date.now() - started,
        false,
        error.message
      );
    }
  }

  /**
   * 追问。支持可选 repoRefs：自动抓取仓库内容拼到问题里
   */
  async followUpOnReport(
    reportId: string,
    question: string,
    aiConfig: AIConfig,
    options?: { githubToken?: string; repoRefs?: string[] }
  ): Promise<{ answer: string; messages: ChatMessage[] }> {
    const report = await this.storage.getReport(reportId);
    if (!report) {
      throw new Error('报告不存在');
    }
    if (report.status !== 'completed') {
      throw new Error('报告未完成，无法追问');
    }

    const history: ChatMessage[] =
      report.messages && report.messages.length
        ? [...report.messages]
        : [
            { role: 'system', content: '你是一个专业的GitHub数据分析专家。' },
            { role: 'assistant', content: report.content },
          ];

    let userMessage = question;
    if (options?.repoRefs?.length && options.githubToken) {
      const github = new GitHubService(options.githubToken);
      const contexts = await fetchRepoContextForActivity(
        github,
        options.repoRefs,
        Math.min(options.repoRefs.length, 3)
      );
      if (contexts.length) {
        userMessage =
          question +
          '\n\n以下是相关仓库的真实内容（请基于实际内容回答，不要声称"无法访问"）：\n' +
          PromptBuilder.renderRepoContextForFollowUp(contexts);
      }
    }

    history.push({ role: 'user', content: userMessage });

    const aiProvider = AIFactory.createProvider(aiConfig);
    const started = Date.now();
    let result: ChatResult | null = null;
    try {
      result = await aiProvider.chat(history);
      history.push({ role: 'assistant', content: result.content });
      await this.storage.updateReport(reportId, { messages: history });
      await recordUsage('followup', aiConfig, result, Date.now() - started, true);
      return { answer: result.content, messages: history };
    } catch (error: any) {
      await recordUsage(
        'followup',
        aiConfig,
        result,
        Date.now() - started,
        false,
        error.message
      );
      throw error;
    }
  }

  /**
   * 独立聊天，可选附加 repoRefs
   */
  async standaloneChat(
    messages: ChatMessage[],
    aiConfig: AIConfig,
    options?: { githubToken?: string; repoRefs?: string[] }
  ): Promise<string> {
    let effectiveMessages = messages;
    if (options?.repoRefs?.length && options.githubToken && messages.length > 0) {
      const github = new GitHubService(options.githubToken);
      const contexts = await fetchRepoContextForActivity(
        github,
        options.repoRefs,
        Math.min(options.repoRefs.length, 3)
      );
      if (contexts.length) {
        const cloned = [...messages];
        const last = cloned[cloned.length - 1];
        if (last && last.role === 'user') {
          cloned[cloned.length - 1] = {
            ...last,
            content:
              last.content +
              '\n\n以下是相关仓库的真实内容（请基于实际内容回答，不要声称"无法访问"）：\n' +
              PromptBuilder.renderRepoContextForFollowUp(contexts),
          };
        }
        effectiveMessages = cloned;
      }
    }

    const aiProvider = AIFactory.createProvider(aiConfig);
    const started = Date.now();
    let result: ChatResult | null = null;
    try {
      result = await aiProvider.chat(effectiveMessages);
      await recordUsage('chat', aiConfig, result, Date.now() - started, true);
      return result.content;
    } catch (error: any) {
      await recordUsage('chat', aiConfig, result, Date.now() - started, false, error.message);
      throw error;
    }
  }

  async getAnalysisReport(id: string): Promise<AnalysisReport | null> {
    return this.storage.getReport(id);
  }

  async getAnalysisHistory(): Promise<AnalysisReport[]> {
    return this.storage.getAllReports();
  }

  // =============== 流式版本 ===============

  /**
   * 流式生成分析：返回 reportId，且通过回调推送增量
   */
  async generateAnalysisStream(
    aiConfig: AIConfig,
    githubToken: string,
    timeRange: number,
    customRequirement: string | undefined,
    includeRepoContent: boolean,
    repoContentLimit: number,
    cb: ChatStreamCallbacks & { onReportId?: (id: string) => void; onPhase?: (p: string) => void }
  ): Promise<void> {
    const reportId = uuidv4();
    const report: AnalysisReport = {
      id: reportId,
      timeRange,
      content: '',
      createdAt: new Date().toISOString(),
      status: 'pending',
      customRequirement,
      messages: [],
    };
    await this.storage.saveReport(report);
    cb.onReportId?.(reportId);

    const started = Date.now();
    let result: ChatResult | null = null;
    try {
      cb.onPhase?.('fetching_github');
      const githubService = new GitHubService(githubToken);
      const activityData = await githubService.getActivityData(timeRange);

      let repoContext: RepoContext[] | undefined;
      if (includeRepoContent && activityData.repositories.length > 0) {
        cb.onPhase?.('fetching_repos');
        const topNames = activityData.repositories
          .slice(0, repoContentLimit)
          .map((r) => r.name);
        repoContext = await fetchRepoContextForActivity(
          githubService,
          topNames,
          repoContentLimit
        );
      }

      const prompt = PromptBuilder.buildAnalysisPrompt(
        activityData,
        timeRange,
        customRequirement,
        repoContext
      );

      cb.onPhase?.('streaming');
      const aiProvider = AIFactory.createProvider(aiConfig);
      const messagesPayload: ChatMessage[] = [
        {
          role: 'system',
          content:
            '你是一个专业的GitHub数据分析专家。当上下文中提供了仓库的真实 README、目录结构等内容时，请基于真实内容做具体分析，不要回避或声称"无法访问 GitHub"。',
        },
        { role: 'user', content: prompt },
      ];
      result = await aiProvider.chatStream(messagesPayload, {
        onDelta: cb.onDelta,
        onError: cb.onError,
      });

      const initialMessages: ChatMessage[] = [
        ...messagesPayload,
        { role: 'assistant', content: result.content },
      ];

      await this.storage.updateReport(reportId, {
        status: 'completed',
        content: result.content,
        messages: initialMessages,
        analyzedRepos: repoContext?.map((r) => r.name),
      });

      await recordUsage('analysis', aiConfig, result, Date.now() - started, true);
      cb.onDone?.(result);
    } catch (error: any) {
      await this.storage.updateReport(reportId, {
        status: 'failed',
        error: error.message || '分析生成失败',
      });
      await recordUsage(
        'analysis',
        aiConfig,
        result,
        Date.now() - started,
        false,
        error.message
      );
      cb.onError?.(error);
      throw error;
    }
  }

  async followUpOnReportStream(
    reportId: string,
    question: string,
    aiConfig: AIConfig,
    options: { githubToken?: string; repoRefs?: string[] },
    cb: ChatStreamCallbacks
  ): Promise<void> {
    const report = await this.storage.getReport(reportId);
    if (!report) throw new Error('报告不存在');
    if (report.status !== 'completed') throw new Error('报告未完成，无法追问');

    const history: ChatMessage[] =
      report.messages && report.messages.length
        ? [...report.messages]
        : [
            { role: 'system', content: '你是一个专业的GitHub数据分析专家。' },
            { role: 'assistant', content: report.content },
          ];

    let userMessage = question;
    if (options.repoRefs?.length && options.githubToken) {
      const github = new GitHubService(options.githubToken);
      const contexts = await fetchRepoContextForActivity(
        github,
        options.repoRefs,
        Math.min(options.repoRefs.length, 3)
      );
      if (contexts.length) {
        userMessage =
          question +
          '\n\n以下是相关仓库的真实内容（请基于实际内容回答，不要声称"无法访问"）：\n' +
          PromptBuilder.renderRepoContextForFollowUp(contexts);
      }
    }
    history.push({ role: 'user', content: userMessage });

    const aiProvider = AIFactory.createProvider(aiConfig);
    const started = Date.now();
    let result: ChatResult | null = null;
    try {
      result = await aiProvider.chatStream(history, {
        onDelta: cb.onDelta,
        onError: cb.onError,
      });
      history.push({ role: 'assistant', content: result.content });
      await this.storage.updateReport(reportId, { messages: history });
      await recordUsage('followup', aiConfig, result, Date.now() - started, true);
      cb.onDone?.(result);
    } catch (error: any) {
      await recordUsage(
        'followup',
        aiConfig,
        result,
        Date.now() - started,
        false,
        error.message
      );
      throw error;
    }
  }

  async standaloneChatStream(
    messages: ChatMessage[],
    aiConfig: AIConfig,
    options: { githubToken?: string; repoRefs?: string[]; enableSearch?: boolean },
    cb: ChatStreamCallbacks & {
      onSearch?: (info: { query: string; count: number; repos: any[] }) => void;
      onPhase?: (phase: string) => void;
    }
  ): Promise<void> {
    let effective = messages;

    // ============= 自动搜库 =============
    if (options.enableSearch !== false && options.githubToken && messages.length > 0) {
      cb.onPhase?.('intent_detect');
      const intent = await RepoSearchTool.detectIntent(messages, aiConfig).catch(
        () => ({ needSearch: false } as SearchIntent)
      );
      if (intent.needSearch && intent.query) {
        cb.onPhase?.('searching_github');
        const searchResult = await RepoSearchTool.search(intent, options.githubToken).catch(
          () => null
        );
        if (searchResult && searchResult.repos.length > 0) {
          cb.onSearch?.({
            query: intent.query,
            count: searchResult.repos.length,
            repos: searchResult.repos,
          });
          // 把搜索结果拼到最后一条 user 消息
          const cloned = [...messages];
          const last = cloned[cloned.length - 1];
          if (last && last.role === 'user') {
            cloned[cloned.length - 1] = {
              ...last,
              content: last.content + '\n\n' + searchResult.prompt,
            };
          }
          effective = cloned;
        }
      }
    }

    // ============= repoRefs（用户手动附加仓库） =============
    if (options.repoRefs?.length && options.githubToken && effective.length > 0) {
      const github = new GitHubService(options.githubToken);
      const contexts = await fetchRepoContextForActivity(
        github,
        options.repoRefs,
        Math.min(options.repoRefs.length, 3)
      );
      if (contexts.length) {
        const cloned = [...effective];
        const last = cloned[cloned.length - 1];
        if (last && last.role === 'user') {
          cloned[cloned.length - 1] = {
            ...last,
            content:
              last.content +
              '\n\n以下是相关仓库的真实内容 请基于实际内容回答 不要声称"无法访问"\n' +
              PromptBuilder.renderRepoContextForFollowUp(contexts),
          };
        }
        effective = cloned;
      }
    }

    cb.onPhase?.('streaming');
    const aiProvider = AIFactory.createProvider(aiConfig);
    const started = Date.now();
    let result: ChatResult | null = null;
    try {
      result = await aiProvider.chatStream(effective, {
        onDelta: cb.onDelta,
        onError: cb.onError,
      });
      await recordUsage('chat', aiConfig, result, Date.now() - started, true);
      cb.onDone?.(result);
    } catch (error: any) {
      await recordUsage('chat', aiConfig, result, Date.now() - started, false, error.message);
      throw error;
    }
  }
}
