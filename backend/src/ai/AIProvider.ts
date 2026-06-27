// AI提供商接口定义
export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface ChatUsage {
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
}

export interface ChatResult {
  content: string;
  usage?: ChatUsage;
}

export interface ChatStreamCallbacks {
  onDelta: (delta: string) => void;
  onDone?: (result: ChatResult) => void;
  onError?: (err: Error) => void;
}

export interface AIProvider {
  name: string;
  // 单轮：构建好 prompt 后调用
  generateAnalysis(prompt: string): Promise<ChatResult>;
  // 多轮：完整 messages 数组，用于聊天/追问
  chat(messages: ChatMessage[]): Promise<ChatResult>;
  // 流式：逐 token 返回
  chatStream(messages: ChatMessage[], cb: ChatStreamCallbacks): Promise<ChatResult>;
  /**
   * 查询余额（如果提供商支持）。无统一标准，返回 raw 信息。
   * 不支持的提供商返回 null。
   */
  getBalance?(): Promise<BalanceInfo | null>;
}

export interface BalanceInfo {
  // 余额（货币单位由 currency 指定），可能为 null 表示无此数据
  balance?: number | null;
  currency?: string;
  // 充值/额度（若 API 返回）
  grantedCredits?: number | null;
  usedCredits?: number | null;
  // 原始响应，前端可展示给高级用户
  raw?: unknown;
  // 如果该提供商不支持查询，则给出说明
  unsupportedReason?: string;
}

// AI配置接口
// 只保留两种API协议格式，URL由用户填写
export interface AIConfig {
  provider: 'openai' | 'claude';
  apiKey: string;
  model: string;
  baseURL: string;
}
