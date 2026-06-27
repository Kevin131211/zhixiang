import { AIProvider, AIConfig } from './AIProvider.js';
import { OpenAIProvider } from './OpenAIProvider.js';
import { AnthropicProvider } from './AnthropicProvider.js';

export class AIFactory {
  static createProvider(config: AIConfig): AIProvider {
    switch (config.provider) {
      case 'openai':
        return new OpenAIProvider(config);
      case 'claude':
        return new AnthropicProvider(config);
      default:
        throw new Error(`不支持的协议格式: ${(config as any).provider}（仅支持 openai / claude）`);
    }
  }
}
