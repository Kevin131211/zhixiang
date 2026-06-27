import { Router, Request, Response } from 'express';
import { githubService } from '../services/github.js';

const router = Router();

// GET /api/github/profile?username=xxx - 获取用户完整资料
router.get('/profile', async (req: Request, res: Response) => {
  try {
    const { username } = req.query;
    
    if (!username || typeof username !== 'string') {
      return res.status(400).json({ error: 'Username is required' });
    }

    const profile = await githubService.getUserProfile(username);
    res.json(profile);
  } catch (error: any) {
    console.error('Error fetching profile:', error);
    res.status(500).json({ error: error.message || 'Failed to fetch profile' });
  }
});

// GET /api/github/repos?username=xxx - 获取所有仓库列表
router.get('/repos', async (req: Request, res: Response) => {
  try {
    const { username } = req.query;
    
    if (!username || typeof username !== 'string') {
      return res.status(400).json({ error: 'Username is required' });
    }

    const repos = await githubService.getRepos(username);
    res.json(repos);
  } catch (error: any) {
    console.error('Error fetching repos:', error);
    res.status(500).json({ error: error.message || 'Failed to fetch repos' });
  }
});

// GET /api/github/stats?username=xxx - 获取统计数据
router.get('/stats', async (req: Request, res: Response) => {
  try {
    const { username } = req.query;
    
    if (!username || typeof username !== 'string') {
      return res.status(400).json({ error: 'Username is required' });
    }

    const stats = await githubService.getStats(username);
    res.json(stats);
  } catch (error: any) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ error: error.message || 'Failed to fetch stats' });
  }
});

// GET /api/github/repos/:owner/:repo/details - 获取单个仓库详情
router.get('/repos/:owner/:repo/details', async (req: Request, res: Response) => {
  try {
    const { owner, repo } = req.params;

    if (!owner || !repo) {
      return res.status(400).json({ error: 'Owner and repo are required' });
    }

    const repoDetails = await githubService.getRepoDetails(owner, repo);
    res.json(repoDetails);
  } catch (error: any) {
    console.error('Error fetching repo details:', error);
    res.status(500).json({ error: error.message || 'Failed to fetch repo details' });
  }
});

export default router;
