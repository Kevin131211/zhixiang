import { Octokit } from 'octokit';
import { encryptToken, decryptToken } from '../utils/encryption.js';

// 存储用户Token的简单内存存储（生产环境应使用数据库）
const tokenStorage = new Map<string, { encryptedToken: string; lastVerified: number }>();

export class GitHubService {
  /**
   * 保存Personal Access Token
   */
  static async saveToken(userId: string, token: string): Promise<{ success: boolean; message: string }> {
    try {
      // 验证Token是否有效
      const octokit = new Octokit({ auth: token });
      await octokit.rest.users.getAuthenticated();

      // 加密并存储Token
      const encryptedToken = encryptToken(token);
      tokenStorage.set(userId, {
        encryptedToken,
        lastVerified: Date.now(),
      });

      return { success: true, message: 'Token保存成功' };
    } catch (error: any) {
      return { success: false, message: `Token验证失败: ${error.message}` };
    }
  }

  /**
   * 获取GitHub用户信息
   */
  static async getUserInfo(userId: string) {
    const tokenData = tokenStorage.get(userId);
    if (!tokenData) {
      throw new Error('未找到Token，请先配置GitHub账号');
    }

    const token = decryptToken(tokenData.encryptedToken);
    const octokit = new Octokit({ auth: token });

    try {
      const { data } = await octokit.rest.users.getAuthenticated();
      return {
        login: data.login,
        name: data.name,
        avatar_url: data.avatar_url,
        bio: data.bio,
        public_repos: data.public_repos,
        followers: data.followers,
        following: data.following,
      };
    } catch (error: any) {
      throw new Error(`获取用户信息失败: ${error.message}`);
    }
  }

  /**
   * 验证Token有效性
   */
  static async verifyToken(userId: string): Promise<{ valid: boolean; message: string }> {
    try {
      const tokenData = tokenStorage.get(userId);
      if (!tokenData) {
        return { valid: false, message: '未找到Token' };
      }

      const token = decryptToken(tokenData.encryptedToken);
      const octokit = new Octokit({ auth: token });
      await octokit.rest.users.getAuthenticated();

      // 更新最后验证时间
      tokenData.lastVerified = Date.now();
      tokenStorage.set(userId, tokenData);

      return { valid: true, message: 'Token有效' };
    } catch (error: any) {
      // Token无效，删除存储的Token
      tokenStorage.delete(userId);
      return { valid: false, message: `Token无效: ${error.message}` };
    }
  }

  /**
   * 删除Token（断开连接）
   */
  static disconnect(userId: string): void {
    tokenStorage.delete(userId);
  }

  /**
   * 检查Token是否存在
   */
  static hasToken(userId: string): boolean {
    return tokenStorage.has(userId);
  }

  /**
   * 获取Octokit实例
   */
  static getOctokit(userId: string): Octokit {
    const tokenData = tokenStorage.get(userId);
    if (!tokenData) {
      throw new Error('未找到Token，请先配置GitHub账号');
    }

    const token = decryptToken(tokenData.encryptedToken);
    return new Octokit({ auth: token });
  }
}
