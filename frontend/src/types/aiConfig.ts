// API 协议格式
export type AIProvider = 'openai' | 'claude';

export interface AIConfig {
  provider: AIProvider;
  apiKey: string;
  model: string;
  baseURL: string;
}
