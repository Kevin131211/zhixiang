import express, { Request, Response } from 'express';
import { AnalysisService } from '../services/AnalysisService.js';
import { ChatMessage } from '../ai/AIProvider.js';
import { GitHubService } from '../services/GitHubService.js';

const router = express.Router();
const analysisService = new AnalysisService();

analysisService.initialize();

/**
 * 把 SSE 包装好的句柄返回
 */
function openSSE(res: Response) {
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.write(': ok\n\n');
  // 心跳
  const ping = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch {
      /* ignore */
    }
  }, 15000);
  res.on('close', () => clearInterval(ping));
  return {
    send(event: string, data: unknown) {
      res.write(`event: ${event}\n`);
      res.write(`data: ${JSON.stringify(data)}\n\n`);
    },
    end() {
      clearInterval(ping);
      res.end();
    },
  };
}

// POST /api/analysis/generate - 生成AI分析（非流式，向后兼容）
router.post('/generate', async (req: Request, res: Response) => {
  try {
    const {
      timeRange,
      aiConfig,
      githubToken,
      customRequirement,
      includeRepoContent = true,
      repoContentLimit = 3,
    } = req.body;

    if (!timeRange || !aiConfig || !githubToken) {
      return res.status(400).json({ error: '缺少必要参数' });
    }
    if (![7, 14, 30].includes(timeRange)) {
      return res.status(400).json({ error: '时间范围必须是7、14或30天' });
    }

    const reportId = await analysisService.generateAnalysis(
      aiConfig,
      githubToken,
      timeRange,
      typeof customRequirement === 'string' ? customRequirement : undefined,
      !!includeRepoContent,
      typeof repoContentLimit === 'number' ? repoContentLimit : 3
    );
    res.json({ reportId, status: 'pending' });
  } catch (error: any) {
    console.error('生成分析失败:', error);
    res.status(500).json({ error: error.message || '生成分析失败' });
  }
});

// POST /api/analysis/generate-stream - 流式生成（SSE）
router.post('/generate-stream', async (req: Request, res: Response) => {
  const {
    timeRange,
    aiConfig,
    githubToken,
    customRequirement,
    includeRepoContent = true,
    repoContentLimit = 3,
  } = req.body;

  if (!timeRange || !aiConfig || !githubToken) {
    return res.status(400).json({ error: '缺少必要参数' });
  }
  if (![7, 14, 30].includes(timeRange)) {
    return res.status(400).json({ error: '时间范围必须是7、14或30天' });
  }

  const sse = openSSE(res);

  try {
    await analysisService.generateAnalysisStream(
      aiConfig,
      githubToken,
      timeRange,
      typeof customRequirement === 'string' ? customRequirement : undefined,
      !!includeRepoContent,
      typeof repoContentLimit === 'number' ? repoContentLimit : 3,
      {
        onReportId: (id) => sse.send('report_id', { reportId: id }),
        onPhase: (p) => sse.send('phase', { phase: p }),
        onDelta: (d) => sse.send('delta', { content: d }),
        onDone: (r) => sse.send('done', { usage: r.usage }),
        onError: (e) => sse.send('error', { message: e.message }),
      }
    );
  } catch (error: any) {
    sse.send('error', { message: error.message || '生成失败' });
  } finally {
    sse.end();
  }
});

// POST /api/analysis/chat - 独立聊天（非流式）
router.post('/chat', async (req: Request, res: Response) => {
  try {
    const { messages, aiConfig, githubToken, repoRefs } = req.body as {
      messages: ChatMessage[];
      aiConfig: any;
      githubToken?: string;
      repoRefs?: string[];
    };

    if (!Array.isArray(messages) || messages.length === 0 || !aiConfig) {
      return res.status(400).json({ error: '缺少必要参数 messages 或 aiConfig' });
    }

    const answer = await analysisService.standaloneChat(messages, aiConfig, {
      githubToken,
      repoRefs,
    });
    res.json({ answer });
  } catch (error: any) {
    console.error('聊天失败:', error);
    res.status(500).json({ error: error.message || '聊天失败' });
  }
});

// POST /api/analysis/chat-stream - 流式聊天（SSE）
router.post('/chat-stream', async (req: Request, res: Response) => {
  const { messages, aiConfig, githubToken, repoRefs, enableSearch } = req.body as {
    messages: ChatMessage[];
    aiConfig: any;
    githubToken?: string;
    repoRefs?: string[];
    enableSearch?: boolean;
  };

  if (!Array.isArray(messages) || messages.length === 0 || !aiConfig) {
    return res.status(400).json({ error: '缺少必要参数 messages 或 aiConfig' });
  }

  const sse = openSSE(res);
  try {
    await analysisService.standaloneChatStream(
      messages,
      aiConfig,
      { githubToken, repoRefs, enableSearch },
      {
        onPhase: (p) => sse.send('phase', { phase: p }),
        onSearch: (info) => sse.send('search', info),
        onDelta: (d) => sse.send('delta', { content: d }),
        onDone: (r) => sse.send('done', { usage: r.usage }),
        onError: (e) => sse.send('error', { message: e.message }),
      }
    );
  } catch (error: any) {
    sse.send('error', { message: error.message || '聊天失败' });
  } finally {
    sse.end();
  }
});

// POST /api/analysis/:id/followup - 追问（非流式）
router.post('/:id/followup', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { question, aiConfig, githubToken, repoRefs } = req.body;

    if (!question || !aiConfig) {
      return res.status(400).json({ error: '缺少必要参数 question 或 aiConfig' });
    }

    const result = await analysisService.followUpOnReport(id, question, aiConfig, {
      githubToken,
      repoRefs,
    });
    res.json(result);
  } catch (error: any) {
    console.error('追问失败:', error);
    res.status(500).json({ error: error.message || '追问失败' });
  }
});

// POST /api/analysis/:id/followup-stream - 流式追问（SSE）
router.post('/:id/followup-stream', async (req: Request, res: Response) => {
  const { id } = req.params;
  const { question, aiConfig, githubToken, repoRefs } = req.body;

  if (!question || !aiConfig) {
    return res.status(400).json({ error: '缺少必要参数 question 或 aiConfig' });
  }

  const sse = openSSE(res);
  try {
    await analysisService.followUpOnReportStream(
      id,
      question,
      aiConfig,
      { githubToken, repoRefs },
      {
        onDelta: (d) => sse.send('delta', { content: d }),
        onDone: (r) => sse.send('done', { usage: r.usage }),
        onError: (e) => sse.send('error', { message: e.message }),
      }
    );
  } catch (error: any) {
    sse.send('error', { message: error.message || '追问失败' });
  } finally {
    sse.end();
  }
});

// GET /api/analysis/:id - 获取指定分析报告
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const report = await analysisService.getAnalysisReport(id);
    if (!report) return res.status(404).json({ error: '报告不存在' });
    res.json(report);
  } catch (error: any) {
    console.error('获取报告失败:', error);
    res.status(500).json({ error: error.message || '获取报告失败' });
  }
});

// GET /api/analysis - 获取历史分析记录
router.get('/', async (req: Request, res: Response) => {
  try {
    const reports = await analysisService.getAnalysisHistory();
    res.json(reports);
  } catch (error: any) {
    console.error('获取历史记录失败:', error);
    res.status(500).json({ error: error.message || '获取历史记录失败' });
  }
});

// =============== 仓库内容查询 ===============

router.post('/repo/readme', async (req: Request, res: Response) => {
  try {
    const { githubToken, repo } = req.body;
    if (!githubToken || !repo) {
      return res.status(400).json({ error: '缺少 githubToken 或 repo' });
    }
    const gh = new GitHubService(githubToken);
    const readme = await gh.getReadme(repo);
    const info = await gh.getRepoInfo(repo).catch(() => null);
    const tree = await gh.getRepoTree(repo).catch(() => []);
    res.json({ readme, info, tree });
  } catch (error: any) {
    res.status(500).json({ error: error.message || '查询仓库失败' });
  }
});

router.post('/repo/file', async (req: Request, res: Response) => {
  try {
    const { githubToken, repo, path } = req.body;
    if (!githubToken || !repo || !path) {
      return res.status(400).json({ error: '缺少 githubToken / repo / path' });
    }
    const gh = new GitHubService(githubToken);
    const file = await gh.getFile(repo, path);
    if (!file) return res.status(404).json({ error: '文件不存在或为目录' });
    res.json(file);
  } catch (error: any) {
    res.status(500).json({ error: error.message || '读取文件失败' });
  }
});

export default router;
