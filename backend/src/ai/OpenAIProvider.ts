import OpenAI from 'openai';
import { AIProvider, AIConfig, ChatMessage, ChatResult, BalanceInfo } from './AIProvider.js';

// OpenAI 协议格式提供商（兼容所有 OpenAI 兼容端点）
export class OpenAIProvider implements AIProvider {
  name = 'OpenAI-Compatible';
  private client: OpenAI;
  private model: string;
  private apiKey: string;
  private baseURL: string;

  constructor(config: AIConfig) {
    if (!config.baseURL) {
      throw new Error('请填写 API 端点地址（baseURL）');
    }
    this.apiKey = config.apiKey;
    this.baseURL = config.baseURL.replace(/\/+$/, '');
    this.client = new OpenAI({
      apiKey: config.apiKey,
      baseURL: this.baseURL,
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
      const response = await this.client.chat.completions.create({
        model: this.model,
        messages: messages.map((m) => ({ role: m.role, content: m.content })),
        temperature: 0.7,
        max_tokens: 2000,
      });

      const content = response.choices[0]?.message?.content || '回复生成失败';
      return {
        content,
        usage: response.usage
          ? {
              promptTokens: response.usage.prompt_tokens,
              completionTokens: response.usage.completion_tokens,
              totalTokens: response.usage.total_tokens,
            }
          : undefined,
      };
    } catch (error: any) {
      throw new Error(`OpenAI格式 API 调用失败: ${error.message}`);
    }
  }

  async chatStream(
    messages: ChatMessage[],
    cb: import('./AIProvider.js').ChatStreamCallbacks
  ): Promise<ChatResult> {
    try {
      const stream = await this.client.chat.completions.create({
        model: this.model,
        messages: messages.map((m) => ({ role: m.role, content: m.content })),
        temperature: 0.7,
        max_tokens: 2000,
        stream: true,
        stream_options: { include_usage: true },
      });

      let full = '';
      let usage: ChatResult['usage'] | undefined;
      for await (const chunk of stream) {
        const delta = chunk.choices?.[0]?.delta?.content;
        if (delta) {
          full += delta;
          cb.onDelta(delta);
        }
        const u = (chunk as any).usage;
        if (u) {
          usage = {
            promptTokens: u.prompt_tokens,
            completionTokens: u.completion_tokens,
            totalTokens: u.total_tokens,
          };
        }
      }
      const result: ChatResult = { content: full || '回复生成失败', usage };
      cb.onDone?.(result);
      return result;
    } catch (error: any) {
      const err = new Error(`OpenAI格式 API 流式调用失败: ${error.message}`);
      cb.onError?.(err);
      throw err;
    }
  }

  /**
   * 查询余额。OpenAI 兼容端点没有统一接口。
   * - 官方 OpenAI: /v1/dashboard/billing/credit_grants 已停用，无可靠公开接口
   * - DeepSeek: GET /user/balance（baseURL 末段去掉 /v1 后拼）
   * - 其他：不支持
   */
  async getBalance(): Promise<BalanceInfo | null> {
    const url = this.baseURL.toLowerCase();
    if (url.includes('deepseek')) {
      return this.queryDeepSeekBalance();
    }
    return {
      unsupportedReason:
        '当前 OpenAI 兼容端点未提供统一的余额查询接口，请直接登录提供商控制台查看。',
    };
  }

  private async queryDeepSeekBalance(): Promise<BalanceInfo> {
    // baseURL 形如 https://api.deepseek.com/v1，将 /v1 去掉后拼 /user/balance
    const root = this.baseURL.replace(/\/v\d+$/, '');
    const url = `${root}/user/balance`;
    try {
      const resp = await fetch(url, {
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          Accept: 'application/json',
        },
      });
      if (!resp.ok) {
        return {
          unsupportedReason: `DeepSeek 余额查询失败（HTTP ${resp.status}）`,
        };
      }
      const data = (await resp.json()) as any;
      // DeepSeek 返回：{ is_available, balance_infos: [{ currency, total_balance, granted_balance, topped_up_balance }] }
      const info = Array.isArray(data?.balance_infos) ? data.balance_infos[0] : null;
      if (!info) return { raw: data };
      return {
        balance: parseFloat(info.total_balance),
        currency: info.currency,
        grantedCredits: parseFloat(info.granted_balance ?? 0),
        usedCredits: null,
        raw: data,
      };
    } catch (err: any) {
      return { unsupportedReason: `DeepSeek 余额查询异常：${err.message}` };
    }
  }
}
