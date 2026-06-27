import express, { Request, Response } from 'express';
import { GitHubService } from '../services/github.service.js';
import { githubConfig } from '../config/github.config.js';
import { createOAuthAppAuth } from '@octokit/auth-oauth-app';

const router = express.Router();

// 临时存储OAuth state（生产环境应使用Redis等）
const stateStorage = new Map<string, { userId: string; timestamp: number }>();

/**
 * 启动GitHub OAuth授权流程
 * GET /api/github/auth
 */
router.get('/auth', (req: Request, res: Response) => {
  try {
    const userId = req.query.userId as string || 'default-user';
    
    // 生成随机state防止CSRF攻击
    const state = Math.random().toString(36).substring(7);
    stateStorage.set(state, { userId, timestamp: Date.now() });

    // 构建GitHub授权URL
    const authUrl = `https://github.com/login/oauth/authorize?client_id=${githubConfig.clientId}&redirect_uri=${encodeURIComponent(githubConfig.callbackUrl)}&scope=${githubConfig.scopes.join(' ')}&state=${state}`;

    res.json({
      success: true,
      authUrl,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: `启动授权失败: ${error.message}`,
    });
  }
});

/**
 * GitHub OAuth回调处理
 * GET /api/github/callback
 */
router.get('/callback', async (req: Request, res: Response) => {
  try {
    const { code, state } = req.query;

    if (!code || !state) {
      return res.status(400).json({
        success: false,
        message: '缺少授权码或state参数',
      });
    }

    // 验证state
    const stateData = stateStorage.get(state as string);
    if (!stateData) {
      return res.status(400).json({
        success: false,
        message: 'Invalid state参数',
      });
    }

    // 清理过期的state（超过10分钟）
    if (Date.now() - stateData.timestamp > 10 * 60 * 1000) {
      stateStorage.delete(state as string);
      return res.status(400).json({
        success: false,
        message: 'State已过期，请重新授权',
      });
    }

    const userId = stateData.userId;
    stateStorage.delete(state as string);

    // 使用OAuth App进行身份验证
    const auth = createOAuthAppAuth({
      clientType: 'oauth-app',
      clientId: githubConfig.clientId,
      clientSecret: githubConfig.clientSecret,
    });

    // 交换code获取access token
    const { token } = await auth({
      type: 'oauth-user',
      code: code as string,
    });

    // 保存Token
    const result = await GitHubService.saveToken(userId, token);

    if (result.success) {
      // 重定向到前端页面
      res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:5173'}/settings?auth=success`);
    } else {
      res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:5173'}/settings?auth=failed`);
    }
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: `OAuth回调处理失败: ${error.message}`,
    });
  }
});

/**
 * 保存Personal Access Token
 * POST /api/github/token
 */
router.post('/token', async (req: Request, res: Response) => {
  try {
    const { token, userId = 'default-user' } = req.body;

    if (!token) {
      return res.status(400).json({
        success: false,
        message: 'Token不能为空',
      });
    }

    const result = await GitHubService.saveToken(userId, token);
    res.json(result);
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: `保存Token失败: ${error.message}`,
    });
  }
});

/**
 * 获取GitHub用户信息
 * GET /api/github/user
 */
router.get('/user', async (req: Request, res: Response) => {
  try {
    const userId = req.query.userId as string || 'default-user';
    const userInfo = await GitHubService.getUserInfo(userId);
    
    res.json({
      success: true,
      data: userInfo,
    });
  } catch (error: any) {
    res.status(401).json({
      success: false,
      message: error.message,
    });
  }
});

/**
 * 验证Token有效性
 * GET /api/github/verify
 */
router.get('/verify', async (req: Request, res: Response) => {
  try {
    const userId = req.query.userId as string || 'default-user';
    const result = await GitHubService.verifyToken(userId);
    
    res.json(result);
  } catch (error: any) {
    res.status(500).json({
      success: false,
      valid: false,
      message: `验证失败: ${error.message}`,
    });
  }
});

/**
 * 断开GitHub连接
 * DELETE /api/github/disconnect
 */
router.delete('/disconnect', (req: Request, res: Response) => {
  try {
    const userId = req.query.userId as string || 'default-user';
    GitHubService.disconnect(userId);
    
    res.json({
      success: true,
      message: 'GitHub账号已断开连接',
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: `断开连接失败: ${error.message}`,
    });
  }
});

/**
 * 检查连接状态
 * GET /api/github/status
 */
router.get('/status', (req: Request, res: Response) => {
  try {
    const userId = req.query.userId as string || 'default-user';
    const connected = GitHubService.hasToken(userId);
    
    res.json({
      success: true,
      connected,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: `检查状态失败: ${error.message}`,
    });
  }
});

export default router;
