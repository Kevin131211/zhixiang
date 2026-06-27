import type { AIConfig } from '../api/analysis';

export interface StoredConfig {
  aiConfig: AIConfig | null;
  githubToken: string | null;
  missingFields: string[];
}

/**
 * 从 localStorage 读取 AI / GitHub 配置
 */
export function loadStoredConfig(): StoredConfig {
  const rawProvider = localStorage.getItem('ai_provider');
  const provider: 'openai' | 'claude' = rawProvider === 'claude' ? 'claude' : 'openai';
  const apiKey = (localStorage.getItem('ai_api_key') || '').trim();
  const model = (localStorage.getItem('ai_model') || '').trim();
  const baseURL = (
    localStorage.getItem('ai_base_url') ||
    localStorage.getItem('custom_api_url') ||
    ''
  ).trim();
  const githubToken = (localStorage.getItem('github_token') || '').trim();

  const missingFields: string[] = [];
  if (!apiKey) missingFields.push('API 密钥');
  if (!model) missingFields.push('模型名称');
  if (!baseURL) missingFields.push('API 端点地址');

  const aiConfig: AIConfig | null = apiKey && model && baseURL
    ? { provider, apiKey, model, baseURL }
    : null;

  return {
    aiConfig,
    githubToken: githubToken || null,
    missingFields,
  };
}
