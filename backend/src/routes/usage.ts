import express, { Request, Response } from 'express';
import { usageStorage } from '../services/UsageStorage.js';
import { AIFactory } from '../ai/AIFactory.js';
import { GitHubService } from '../services/GitHubService.js';

const router = express.Router();

// GET /api/usage/summary?days=7  本地用量统计
router.get('/summary', async (req: Request, res: Response) => {
  try {
    const days = req.query.days ? parseInt(String(req.query.days), 10) : undefined;
    const summary = await usageStorage.summary(days);
    res.json(summary);
  } catch (error: any) {
    res.status(500).json({ error: error.message || '获取用量统计失败' });
  }
});

// GET /api/usage/records?limit=200  最近 N 条调用记录
router.get('/records', async (req: Request, res: Response) => {
  try {
    const limit = req.query.limit ? parseInt(String(req.query.limit), 10) : 200;
    const records = await usageStorage.list(limit);
    res.json(records);
  } catch (error: any) {
    res.status(500).json({ error: error.message || '获取调用记录失败' });
  }
});

// DELETE /api/usage  清空本地用量
router.delete('/', async (_req: Request, res: Response) => {
  try {
    await usageStorage.clear();
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message || '清空失败' });
  }
});

// POST /api/usage/ai-balance  远端 AI 余额查询
router.post('/ai-balance', async (req: Request, res: Response) => {
  try {
    const { aiConfig } = req.body;
    if (!aiConfig) {
      return res.status(400).json({ error: '缺少 aiConfig' });
    }
    const provider = AIFactory.createProvider(aiConfig);
    if (!provider.getBalance) {
      return res.json({ unsupportedReason: '该 Provider 未实现余额查询' });
    }
    const balance = await provider.getBalance();
    res.json(balance ?? { unsupportedReason: 'Provider 未返回余额信息' });
  } catch (error: any) {
    res.status(500).json({ error: error.message || '余额查询失败' });
  }
});

// POST /api/usage/github-quota  GitHub API 配额
router.post('/github-quota', async (req: Request, res: Response) => {
  try {
    const { githubToken } = req.body;
    if (!githubToken) {
      return res.status(400).json({ error: '缺少 githubToken' });
    }
    const gh = new GitHubService(githubToken);
    const rate = await gh.getRateLimit();
    res.json(rate);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'GitHub 配额查询失败' });
  }
});

export default router;
