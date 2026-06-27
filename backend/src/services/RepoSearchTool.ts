import { GitHubService, SearchedRepo } from './GitHubService.js';
import { AIFactory } from '../ai/AIFactory.js';
import { AIConfig, ChatMessage } from '../ai/AIProvider.js';

export interface SearchIntent {
  needSearch: boolean;
  query?: string;
  language?: string;
  sort?: 'stars' | 'forks' | 'updated';
  reason?: string;
}

const INTENT_SYSTEM = `你是一个意图识别助手 你的工作是判断用户的最新一句话是否需要去 GitHub 搜索仓库

规则
- 只在用户明确想"找一个/推荐一个/有没有什么"开源项目 工具 库 IDE 框架 模板 等场景才需要搜索
- 通用闲聊 解释概念 写代码 分析已有数据等都不需要搜索
- 如果需要搜索 给出英文搜索关键词 query（GitHub 搜索语法 简洁高质量）
- 如果用户限定语言 给 language 字段（如 typescript python rust）
- 排序默认 stars

只能输出严格 JSON 不要解释 不要 markdown 围栏 格式
{"needSearch": true|false, "query": "...", "language": "...", "sort": "stars"|"forks"|"updated", "reason": "..."}`;

export class RepoSearchTool {
  /**
   * 让 AI 判断是否需要搜库
   */
  static async detectIntent(
    messages: ChatMessage[],
    aiConfig: AIConfig
  ): Promise<SearchIntent> {
    // 取最后一条 user
    const lastUser = [...messages].reverse().find((m) => m.role === 'user');
    if (!lastUser) return { needSearch: false };

    // 显式指令 /search xxx 直接走
    const explicit = lastUser.content.match(/^\s*\/search\s+(.+)/i);
    if (explicit) {
      return { needSearch: true, query: explicit[1].trim(), sort: 'stars' };
    }

    try {
      const provider = AIFactory.createProvider(aiConfig);
      const probe: ChatMessage[] = [
        { role: 'system', content: INTENT_SYSTEM },
        { role: 'user', content: lastUser.content },
      ];
      const result = await provider.chat(probe);
      const text = result.content.trim();
      // 取出 JSON 段
      const m = text.match(/\{[\s\S]*\}/);
      const jsonStr = m ? m[0] : text;
      const parsed = JSON.parse(jsonStr);
      if (parsed && typeof parsed === 'object' && parsed.needSearch) {
        return {
          needSearch: true,
          query: String(parsed.query || '').trim(),
          language: parsed.language ? String(parsed.language) : undefined,
          sort: parsed.sort === 'forks' || parsed.sort === 'updated' ? parsed.sort : 'stars',
          reason: parsed.reason,
        };
      }
      return { needSearch: false };
    } catch {
      return { needSearch: false };
    }
  }

  /**
   * 执行搜索并把结果渲染成 prompt 段
   */
  static async search(
    intent: SearchIntent,
    githubToken: string,
    limit = 8
  ): Promise<{ repos: SearchedRepo[]; prompt: string } | null> {
    if (!intent.needSearch || !intent.query) return null;
    const gh = new GitHubService(githubToken);
    const repos = await gh.searchRepositories(intent.query, {
      sort: intent.sort ?? 'stars',
      perPage: limit,
      language: intent.language,
    });

    const lines: string[] = [
      `\n以下是从 GitHub 实时搜索到的仓库结果 关键词: ${intent.query}${intent.language ? ' language:' + intent.language : ''}`,
      '请基于这些真实结果回答用户 推荐其中最匹配的几个 并给出每个仓库的 下载链接 仓库地址 简述 stars 数 语言 许可证 是否归档等关键信息',
      '使用 markdown 列表展示 每个仓库一段 链接放在仓库名上',
      '',
    ];
    repos.forEach((r, i) => {
      lines.push(
        `${i + 1}. [${r.fullName}](${r.htmlUrl}) stars:${r.stars} | ${r.language || '未知语言'} | ${r.license || '未声明许可'}${r.archived ? ' | 已归档' : ''}\n   - 简介: ${r.description || '无'}\n   - 主页: ${r.homepage || '无'}\n   - 克隆: \`git clone ${r.cloneUrl}\``
      );
    });
    return { repos, prompt: lines.join('\n') };
  }
}
