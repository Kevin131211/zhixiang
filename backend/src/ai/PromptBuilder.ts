import { GitHubActivity } from '../types/github.js';

export interface RepoContext {
  name: string;
  description?: string;
  topics?: string[];
  homepage?: string;
  language?: string;
  readme?: string | null;
  tree?: string[];
}

const MAX_README_CHARS = 4000;
const MAX_TREE_ITEMS = 40;

function clipReadme(readme: string | null | undefined): string {
  if (!readme) return '';
  if (readme.length <= MAX_README_CHARS) return readme;
  return readme.slice(0, MAX_README_CHARS) + '\n…（README 内容过长已截断）';
}

function formatRepoContext(repos: RepoContext[]): string {
  if (!repos.length) return '';
  const parts: string[] = ['\n## 仓库内容详情（已抓取实际 README / 目录结构）\n'];
  for (const r of repos) {
    parts.push(`\n### 仓库：${r.name}`);
    if (r.description) parts.push(`- 描述：${r.description}`);
    if (r.language) parts.push(`- 主要语言：${r.language}`);
    if (r.topics?.length) parts.push(`- 标签：${r.topics.join(', ')}`);
    if (r.homepage) parts.push(`- 主页：${r.homepage}`);
    if (r.tree?.length) {
      const list = r.tree.slice(0, MAX_TREE_ITEMS);
      parts.push(`- 顶层目录（${r.tree.length} 项${r.tree.length > MAX_TREE_ITEMS ? '，已截断' : ''}）：\n  ${list.join(', ')}`);
    }
    const readme = clipReadme(r.readme);
    if (readme) {
      parts.push(`\n**README 内容：**\n\`\`\`markdown\n${readme}\n\`\`\``);
    } else {
      parts.push(`- README：暂未抓取或不存在`);
    }
  }
  return parts.join('\n');
}

export class PromptBuilder {
  static buildAnalysisPrompt(
    data: GitHubActivity,
    timeRange: number,
    customRequirement?: string,
    repoContext?: RepoContext[]
  ): string {
    const { commits, repositories, languageDistribution, contributionStats } = data;

    const customSection = customRequirement && customRequirement.trim()
      ? `\n## 用户自定义分析要求\n${customRequirement.trim()}\n\n请在分析中重点关注上述自定义要求，并将相关内容融入到下文的各个维度。\n`
      : '';

    const repoSection = repoContext && repoContext.length ? formatRepoContext(repoContext) : '';

    const prompt = `
# GitHub活动数据分析任务

请基于以下GitHub活动数据，提供专业的分析报告。

## 时间范围
过去 ${timeRange} 天

## 数据概览

### 代码贡献统计
- 总提交次数: ${contributionStats.totalCommits}
- 新增代码行数: ${contributionStats.totalAdditions}
- 删除代码行数: ${contributionStats.totalDeletions}
- 活跃天数: ${contributionStats.activeDays}
- 贡献仓库数: ${contributionStats.repositoriesContributed}

### 仓库活动
活跃仓库总数: ${repositories.length}
${repositories.slice(0, 5).map(repo => `- ${repo.name} (${repo.language}) - ${repo.stars} stars`).join('\n')}

### 编程语言分布
${languageDistribution.slice(0, 5).map(lang => `- ${lang.language}: ${lang.percentage.toFixed(1)}%`).join('\n')}

### 最近提交
${commits.slice(0, 10).map(commit => `- [${commit.repository}] ${commit.message}`).join('\n')}
${customSection}${repoSection}

## 分析要求

请从以下维度进行分析，使用Markdown格式输出。当存在"仓库内容详情"时，请**基于真实的 README 和目录结构**给出针对该项目的具体洞察，不要回避或声称"无法访问"。

### 1. 开发活跃度评估
- 分析提交频率和活跃天数
- 评估代码产出量（新增/删除比例）
- 判断开发节奏是否健康

### 2. 技术栈分析
- 识别主要使用的编程语言
- 评估技术栈的多样性
- 提供技术发展方向建议

### 3. 项目健康度
- 分析仓库的活跃程度
- 评估Star增长趋势
- 识别最有价值的项目
- 若存在"仓库内容详情"，请就该项目的功能定位、亮点、可改进点给出具体建议

### 4. 贡献趋势
- 对比近期贡献变化
- 识别贡献高峰期
- 分析贡献模式

### 5. 改进建议
- 提供3-5条具体的改进建议
- 建议新的技术学习方向
- 提出项目管理优化建议

## 输出格式

请使用以下Markdown结构输出分析报告：

# GitHub活动分析报告

## 数据概览
[简要总结关键数据]

## 开发活跃度
[详细分析]

## 技术栈分析
[详细分析]

## 项目健康度
[详细分析]

## 贡献趋势
[详细分析]

## 改进建议
1. [建议1]
2. [建议2]
3. [建议3]

## 总结
[整体评价和未来展望]

---

请确保分析客观、具体、有洞察力，并提供可操作的建议。
`;

    return prompt;
  }

  /**
   * 把 RepoContext 渲染成可拼进追问的 markdown 段
   */
  static renderRepoContextForFollowUp(repos: RepoContext[]): string {
    return formatRepoContext(repos);
  }
}
