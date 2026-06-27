import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api';

const githubApi = axios.create({
  baseURL: `${API_BASE_URL}/github`,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export interface GitHubUser {
  login: string;
  name: string | null;
  avatar_url: string;
  bio: string | null;
  public_repos: number;
  followers: number;
  following: number;
}

export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
}

/**
 * 启动GitHub OAuth授权
 */
export const startGitHubAuth = async (userId: string = 'default-user'): Promise<{ authUrl: string }> => {
  const response = await githubApi.get('/auth', { params: { userId } });
  return response.data;
};

/**
 * 保存Personal Access Token
 */
export const saveGitHubToken = async (token: string, userId: string = 'default-user'): Promise<ApiResponse> => {
  const response = await githubApi.post('/token', { token, userId });
  return response.data;
};

/**
 * 获取GitHub用户信息
 */
export const getGitHubUser = async (userId: string = 'default-user'): Promise<GitHubUser> => {
  const response = await githubApi.get('/user', { params: { userId } });
  return response.data.data;
};

/**
 * 验证Token有效性
 */
export const verifyGitHubToken = async (userId: string = 'default-user'): Promise<{ valid: boolean; message: string }> => {
  const response = await githubApi.get('/verify', { params: { userId } });
  return response.data;
};

/**
 * 断开GitHub连接
 */
export const disconnectGitHub = async (userId: string = 'default-user'): Promise<ApiResponse> => {
  const response = await githubApi.delete('/disconnect', { params: { userId } });
  return response.data;
};

/**
 * 检查连接状态
 */
export const checkGitHubStatus = async (userId: string = 'default-user'): Promise<{ connected: boolean }> => {
  const response = await githubApi.get('/status', { params: { userId } });
  return response.data;
};
