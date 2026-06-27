const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';

// API 协议格式：openai (OpenAI 兼容) 或 claude (Anthropic 兼容)
export interface AIConfig {
  provider: 'openai' | 'claude';
  apiKey: string;
  model: string;
  baseURL: string;
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface AnalysisRequest {
  timeRange: 7 | 14 | 30;
  aiConfig: AIConfig;
  githubToken: string;
  customRequirement?: string;
  includeRepoContent?: boolean;
  repoContentLimit?: number;
}

export interface AnalysisReport {
  id: string;
  timeRange: number;
  content: string;
  createdAt: string;
  status: 'pending' | 'completed' | 'failed';
  error?: string;
  customRequirement?: string;
  messages?: ChatMessage[];
  analyzedRepos?: string[];
}

async function jsonRequest<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  if (!response.ok) {
    let err: any;
    try {
      err = await response.json();
    } catch {
      err = { error: `HTTP ${response.status}` };
    }
    throw new Error(err.error || '请求失败');
  }
  return response.json();
}

export const analysisApi = {
  async generateAnalysis(
    data: AnalysisRequest
  ): Promise<{ reportId: string; status: string }> {
    return jsonRequest(`${API_BASE_URL}/api/analysis/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
  },

  async getReport(id: string): Promise<AnalysisReport> {
    return jsonRequest(`${API_BASE_URL}/api/analysis/${id}`);
  },

  async getHistory(): Promise<AnalysisReport[]> {
    return jsonRequest(`${API_BASE_URL}/api/analysis`);
  },

  /** 针对已有报告追问 */
  async followUp(
    reportId: string,
    question: string,
    aiConfig: AIConfig,
    options?: { githubToken?: string; repoRefs?: string[] }
  ): Promise<{ answer: string; messages: ChatMessage[] }> {
    return jsonRequest(`${API_BASE_URL}/api/analysis/${reportId}/followup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, aiConfig, ...options }),
    });
  },

  /** 独立聊天，可选附加 repoRefs */
  async chat(
    messages: ChatMessage[],
    aiConfig: AIConfig,
    options?: { githubToken?: string; repoRefs?: string[] }
  ): Promise<{ answer: string }> {
    return jsonRequest(`${API_BASE_URL}/api/analysis/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages, aiConfig, ...options }),
    });
  },

  /** 仓库 README + 元信息 + 顶层目录 */
  async repoReadme(
    githubToken: string,
    repo: string
  ): Promise<{ readme: string | null; info: any; tree: any[] }> {
    return jsonRequest(`${API_BASE_URL}/api/analysis/repo/readme`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ githubToken, repo }),
    });
  },
};

// ============ 流式 URL（前端用 postSSE 调用） ============
export const streamUrls = {
  generate: () => `${API_BASE_URL}/api/analysis/generate-stream`,
  chat: () => `${API_BASE_URL}/api/analysis/chat-stream`,
  followUp: (reportId: string) =>
    `${API_BASE_URL}/api/analysis/${reportId}/followup-stream`,
};

// ============ Usage / 额度 ============

export type UsageKind = 'analysis' | 'followup' | 'chat';

export interface UsageRecord {
  timestamp: string;
  kind: UsageKind;
  provider: 'openai' | 'claude';
  model: string;
  baseURL: string;
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
  estimatedCostUSD?: number;
  durationMs: number;
  success: boolean;
  errorMessage?: string;
}

export interface UsageSummary {
  totalCalls: number;
  successCalls: number;
  failedCalls: number;
  totalPromptTokens: number;
  totalCompletionTokens: number;
  totalTokens: number;
  estimatedCostUSD: number;
  byKind: Record<UsageKind, { calls: number; tokens: number; costUSD: number }>;
  byModel: Record<string, { calls: number; tokens: number; costUSD: number }>;
}

export interface BalanceInfo {
  balance?: number | null;
  currency?: string;
  grantedCredits?: number | null;
  usedCredits?: number | null;
  raw?: unknown;
  unsupportedReason?: string;
}

export interface GitHubRateLimit {
  resources: Record<
    string,
    { limit: number; used: number; remaining: number; reset: number }
  >;
  rate: { limit: number; used: number; remaining: number; reset: number };
}

export const usageApi = {
  summary(days?: number): Promise<UsageSummary> {
    const qs = days ? `?days=${days}` : '';
    return jsonRequest(`${API_BASE_URL}/api/usage/summary${qs}`);
  },
  records(limit = 200): Promise<UsageRecord[]> {
    return jsonRequest(`${API_BASE_URL}/api/usage/records?limit=${limit}`);
  },
  clear(): Promise<{ success: boolean }> {
    return jsonRequest(`${API_BASE_URL}/api/usage`, { method: 'DELETE' });
  },
  aiBalance(aiConfig: AIConfig): Promise<BalanceInfo> {
    return jsonRequest(`${API_BASE_URL}/api/usage/ai-balance`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ aiConfig }),
    });
  },
  githubQuota(githubToken: string): Promise<GitHubRateLimit> {
    return jsonRequest(`${API_BASE_URL}/api/usage/github-quota`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ githubToken }),
    });
  },
};
