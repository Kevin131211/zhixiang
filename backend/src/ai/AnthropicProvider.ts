import Anthropic from '@anthropic-ai/sdk';
import { AIProvider, AIConfig, ChatMessage, ChatResult, BalanceInfo } from './AIProvider.js';

// Claude (Anthropic) 协议格式提供商，支持自定义 baseURL
export class AnthropicProvider implements AIProvider {
  name = 'Claude-Compatible';
  private client: Anthropic;
  private model: string;

  constructor(config: AIConfig) {
    if (!config.baseURL) {
      throw new Error('请填写 API 端点地址（baseURL）');
    }
    this.client = new Anthropic({
      apiKey: config.apiKey,
      baseURL: config.baseURL,
    });
    this.model = config.model;
  }

  async generateAnalysis(prompt: string): Promise<ChatResult> {
    return this.chat([
      {
        role: 'system',
        content: '你是一个专业的GitHub数据分析专家，擅长从开发者的GitHub活动中提取洞察和建议。',
      },
      { role: 'user', content: prompt },
    ]);
  }

  async chat(messages: ChatMessage[]): Promise<ChatResult> {
    try {
      const systemMsgs = messages.filter((m) => m.role === 'system').map((m) => m.content);
      const convo = messages.filter((m) => m.role !== 'system');

      const response = await this.client.messages.create({
        model: this.model,
        max_tokens: 2000,
        system: systemMsgs.join('\n\n') || undefined,
        messages: convo.map((m) => ({
          role: m.role as 'user' | 'assistant',
          content: m.content,
        })),
      });

      const first = response.content[0];
      const content = first && first.type === 'text' ? first.text : '回复生成失败';
      return {
        content,
        usage: response.usage
          ? {
              promptTokens: response.usage.input_tokens,
              completionTokens: response.usage.output_tokens,
              totalTokens:
                (response.usage.input_tokens || 0) +
                (response.usage.output_tokens || 0),
            }
          : undefined,
      };
    } catch (error: any) {
      throw new Error(`Claude格式 API 调用失败: ${error.message}`);
    }
  }

  async chatStream(
    messages: ChatMessage[],
    cb: import('./AIProvider.js').ChatStreamCallbacks
  ): Promise<ChatResult> {
    try {
      const systemMsgs = messages.filter((m) => m.role === 'system').map((m) => m.content);
      const convo = messages.filter((m) => m.role !== 'system');

      const stream = this.client.messages.stream({
        model: this.model,
        max_tokens: 2000,
        system: systemMsgs.join('\n\n') || undefined,
        messages: convo.map((m) => ({
          role: m.role as 'user' | 'assistant',
          content: m.content,
        })),
      });

      let full = '';
      stream.on('text', (text) => {
        full += text;
        cb.onDelta(text);
      });

      const final = await stream.finalMessage();
      const result: ChatResult = {
        content: full || '回复生成失败',
        usage: final.usage
          ? {
              promptTokens: final.usage.input_tokens,
              completionTokens: final.usage.output_tokens,
              totalTokens:
                (final.usage.input_tokens || 0) + (final.usage.output_tokens || 0),
            }
          : undefined,
      };
      cb.onDone?.(result);
      return result;
    } catch (error: any) {
      const err = new Error(`Claude格式 API 流式调用失败: ${error.message}`);
      cb.onError?.(err);
      throw err;
    }
  }

  /**
   * Anthropic 官方 API 没有公开余额查询接口。
   */
  async getBalance(): Promise<BalanceInfo | null> {
    return {
      unsupportedReason: 'Claude / Anthropic API 没有公开的余额查询接口，请登录 console.anthropic.com 查看。',
    };
  }
}
