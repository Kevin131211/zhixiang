import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { ChatMessage } from '../ai/AIProvider.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface AnalysisReport {
  id: string;
  timeRange: number;
  content: string;
  createdAt: string;
  status: 'pending' | 'completed' | 'failed';
  error?: string;
  customRequirement?: string;
  // 用于报告追问的完整对话历史
  messages?: ChatMessage[];
  // 本次分析所抓取的仓库内容列表（owner/repo 或 repo 名）
  analyzedRepos?: string[];
}

export class AnalysisStorage {
  private storageDir: string;

  constructor() {
    this.storageDir = path.join(__dirname, '../../data/analyses');
  }

  async initialize() {
    try {
      await fs.mkdir(this.storageDir, { recursive: true });
    } catch (error) {
      console.error('创建存储目录失败:', error);
    }
  }

  async saveReport(report: AnalysisReport): Promise<void> {
    const filePath = path.join(this.storageDir, `${report.id}.json`);
    await fs.writeFile(filePath, JSON.stringify(report, null, 2), 'utf-8');
  }

  async getReport(id: string): Promise<AnalysisReport | null> {
    try {
      const filePath = path.join(this.storageDir, `${id}.json`);
      const content = await fs.readFile(filePath, 'utf-8');
      return JSON.parse(content);
    } catch (error) {
      return null;
    }
  }

  async getAllReports(): Promise<AnalysisReport[]> {
    try {
      const files = await fs.readdir(this.storageDir);
      const reports: AnalysisReport[] = [];

      for (const file of files) {
        if (file.endsWith('.json')) {
          const content = await fs.readFile(path.join(this.storageDir, file), 'utf-8');
          reports.push(JSON.parse(content));
        }
      }

      return reports.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    } catch (error) {
      return [];
    }
  }

  /**
   * 通用部分更新
   */
  async updateReport(id: string, patch: Partial<AnalysisReport>): Promise<void> {
    const report = await this.getReport(id);
    if (!report) return;
    const merged: AnalysisReport = { ...report, ...patch };
    await this.saveReport(merged);
  }

  // 保留旧 API 以防外部调用
  async updateReportStatus(
    id: string,
    status: 'pending' | 'completed' | 'failed',
    content?: string,
    error?: string
  ): Promise<void> {
    const patch: Partial<AnalysisReport> = { status };
    if (content !== undefined) patch.content = content;
    if (error !== undefined) patch.error = error;
    await this.updateReport(id, patch);
  }
}
