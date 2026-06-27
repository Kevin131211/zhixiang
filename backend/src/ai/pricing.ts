// 模型每百万 token 单价（美元）。粗略估算，仅用于内部展示，不保证精确。
// 若模型不在表中，则费用按 0 估算（但仍记录 token 数）。
interface Price {
  inputPerMTok: number;
  outputPerMTok: number;
}

const PRICE_TABLE: Record<string, Price> = {
  // OpenAI
  'gpt-4o': { inputPerMTok: 2.5, outputPerMTok: 10 },
  'gpt-4o-mini': { inputPerMTok: 0.15, outputPerMTok: 0.6 },
  'gpt-4-turbo': { inputPerMTok: 10, outputPerMTok: 30 },
  'gpt-4-turbo-preview': { inputPerMTok: 10, outputPerMTok: 30 },
  'gpt-4': { inputPerMTok: 30, outputPerMTok: 60 },
  'gpt-3.5-turbo': { inputPerMTok: 0.5, outputPerMTok: 1.5 },

  // Anthropic
  'claude-3-5-sonnet-20241022': { inputPerMTok: 3, outputPerMTok: 15 },
  'claude-3-5-sonnet-latest': { inputPerMTok: 3, outputPerMTok: 15 },
  'claude-3-5-haiku-20241022': { inputPerMTok: 0.8, outputPerMTok: 4 },
  'claude-3-opus-20240229': { inputPerMTok: 15, outputPerMTok: 75 },
  'claude-3-sonnet-20240229': { inputPerMTok: 3, outputPerMTok: 15 },
  'claude-3-haiku-20240307': { inputPerMTok: 0.25, outputPerMTok: 1.25 },

  // DeepSeek (USD 估算，按官方价格折算)
  'deepseek-chat': { inputPerMTok: 0.27, outputPerMTok: 1.1 },
  'deepseek-reasoner': { inputPerMTok: 0.55, outputPerMTok: 2.19 },

  // 阿里通义千问（DashScope 兼容模式，按官方价格折算 USD 估算）
  'qwen-turbo': { inputPerMTok: 0.05, outputPerMTok: 0.2 },
  'qwen-plus': { inputPerMTok: 0.4, outputPerMTok: 1.2 },
  'qwen-max': { inputPerMTok: 1.6, outputPerMTok: 6.4 },
};

/**
 * 估算费用（USD）。若模型未登记则返回 0。
 */
export function estimateCostUSD(
  model: string,
  promptTokens: number,
  completionTokens: number
): number {
  const key = model.toLowerCase();
  // 尝试精确匹配；失败时按前缀模糊匹配
  let price: Price | undefined = PRICE_TABLE[key];
  if (!price) {
    for (const k of Object.keys(PRICE_TABLE)) {
      if (key.startsWith(k.toLowerCase())) {
        price = PRICE_TABLE[k];
        break;
      }
    }
  }
  if (!price) return 0;

  const cost =
    (promptTokens / 1_000_000) * price.inputPerMTok +
    (completionTokens / 1_000_000) * price.outputPerMTok;
  return Number(cost.toFixed(6));
}
