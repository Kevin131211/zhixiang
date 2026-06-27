import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export type UsageKind = 'analysis' | 'followup' | 'chat';

export interface UsageRecord {
  timestamp: string; // ISO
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

const RECORDS_PER_FILE_LIMIT = 5000;

export class UsageStorage {
  private filePath: string;
  private cache: UsageRecord[] | null = null;

  constructor() {
    const dir = path.join(__dirname, '../../data');
    this.filePath = path.join(dir, 'usage.json');
  }

  async initialize(): Promise<void> {
    const dir = path.dirname(this.filePath);
    await fs.mkdir(dir, { recursive: true });
    try {
      await fs.access(this.filePath);
    } catch {
      await fs.writeFile(this.filePath, '[]', 'utf-8');
    }
  }

  private async readAll(): Promise<UsageRecord[]> {
    if (this.cache) return this.cache;
    try {
      const raw = await fs.readFile(this.filePath, 'utf-8');
      this.cache = JSON.parse(raw) as UsageRecord[];
    } catch {
      this.cache = [];
    }
    return this.cache;
  }

  private async persist(records: UsageRecord[]): Promise<void> {
    // 滚动裁剪，避免文件无限增长
    const trimmed = records.slice(-RECORDS_PER_FILE_LIMIT);
    this.cache = trimmed;
    await fs.writeFile(this.filePath, JSON.stringify(trimmed, null, 2), 'utf-8');
  }

  async record(rec: UsageRecord): Promise<void> {
    const all = await this.readAll();
    all.push(rec);
    await this.persist(all);
  }

  async list(limit = 200): Promise<UsageRecord[]> {
    const all = await this.readAll();
    return all.slice(-limit).reverse();
  }

  async summary(days?: number): Promise<UsageSummary> {
    const all = await this.readAll();
    const cutoff = days
      ? Date.now() - days * 24 * 60 * 60 * 1000
      : null;
    const filtered = cutoff
      ? all.filter((r) => new Date(r.timestamp).getTime() >= cutoff)
      : all;

    const sum: UsageSummary = {
      totalCalls: 0,
      successCalls: 0,
      failedCalls: 0,
      totalPromptTokens: 0,
      totalCompletionTokens: 0,
      totalTokens: 0,
      estimatedCostUSD: 0,
      byKind: {
        analysis: { calls: 0, tokens: 0, costUSD: 0 },
        followup: { calls: 0, tokens: 0, costUSD: 0 },
        chat: { calls: 0, tokens: 0, costUSD: 0 },
      },
      byModel: {},
    };

    for (const r of filtered) {
      sum.totalCalls++;
      if (r.success) sum.successCalls++;
      else sum.failedCalls++;
      sum.totalPromptTokens += r.promptTokens || 0;
      sum.totalCompletionTokens += r.completionTokens || 0;
      sum.totalTokens += r.totalTokens || 0;
      sum.estimatedCostUSD += r.estimatedCostUSD || 0;

      const k = sum.byKind[r.kind];
      k.calls++;
      k.tokens += r.totalTokens || 0;
      k.costUSD += r.estimatedCostUSD || 0;

      const m = sum.byModel[r.model] || { calls: 0, tokens: 0, costUSD: 0 };
      m.calls++;
      m.tokens += r.totalTokens || 0;
      m.costUSD += r.estimatedCostUSD || 0;
      sum.byModel[r.model] = m;
    }

    // 浮点修正
    sum.estimatedCostUSD = Number(sum.estimatedCostUSD.toFixed(6));
    for (const k of Object.keys(sum.byKind) as UsageKind[]) {
      sum.byKind[k].costUSD = Number(sum.byKind[k].costUSD.toFixed(6));
    }
    for (const m of Object.keys(sum.byModel)) {
      sum.byModel[m].costUSD = Number(sum.byModel[m].costUSD.toFixed(6));
    }

    return sum;
  }

  async clear(): Promise<void> {
    await this.persist([]);
  }
}

export const usageStorage = new UsageStorage();
