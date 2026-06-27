import { Octokit } from 'octokit';
import { GitHubActivity, CommitData, RepositoryData, LanguageStats, ContributionStats } from '../types/github.js';

export interface SearchedRepo {
  fullName: string;
  htmlUrl: string;
  cloneUrl: string;
  sshUrl: string;
  description: string;
  stars: number;
  forks: number;
  language: string;
  topics: string[];
  license: string | null;
  updatedAt: string;
  pushedAt: string;
  archived: boolean;
  homepage: string;
  openIssues: number;
}

export class GitHubService {
  private octokit: Octokit;
  private username: string | null = null;

  constructor(token: string) {
    this.octokit = new Octokit({ auth: token });
  }

  async initialize() {
    const { data } = await this.octokit.rest.users.getAuthenticated();
    this.username = data.login;
  }

  async getRateLimit() {
    const { data } = await this.octokit.rest.rateLimit.get();
    return data;
  }

  private async resolveRepoIdentifier(identifier: string): Promise<{ owner: string; repo: string }> {
    const trimmed = identifier.trim();
    if (trimmed.includes('/')) {
      const [owner, repo] = trimmed.split('/');
      return { owner, repo };
    }
    if (!this.username) await this.initialize();
    return { owner: this.username!, repo: trimmed };
  }

  async getReadme(identifier: string): Promise<string | null> {
    try {
      const { owner, repo } = await this.resolveRepoIdentifier(identifier);
      const { data } = await this.octokit.rest.repos.getReadme({ owner, repo });
      if (data.encoding === 'base64' && data.content) {
        return Buffer.from(data.content, 'base64').toString('utf-8');
      }
      return null;
    } catch (error: any) {
      if (error.status === 404) return null;
      console.error('获取 README 失败:', error.message);
      return null;
    }
  }

  async getRepoTree(identifier: string): Promise<Array<{ path: string; type: string; size?: number }>> {
    try {
      const { owner, repo } = await this.resolveRepoIdentifier(identifier);
      const { data } = await this.octokit.rest.repos.getContent({ owner, repo, path: '' });
      if (!Array.isArray(data)) return [];
      return data.map((item) => ({
        path: item.path,
        type: item.type,
        size: item.size,
      }));
    } catch (error: any) {
      console.error('获取仓库目录失败:', error.message);
      return [];
    }
  }

  async getFile(
    identifier: string,
    filePath: string,
    maxBytes = 30 * 1024
  ): Promise<{ path: string; content: string; truncated: boolean; size: number } | null> {
    try {
      const { owner, repo } = await this.resolveRepoIdentifier(identifier);
      const { data } = await this.octokit.rest.repos.getContent({
        owner,
        repo,
        path: filePath,
      });
      if (Array.isArray(data) || !('content' in data)) {
        return null;
      }
      const decoded =
        data.encoding === 'base64' && data.content
          ? Buffer.from(data.content, 'base64').toString('utf-8')
          : '';
      const truncated = decoded.length > maxBytes;
      return {
        path: data.path,
        content: truncated ? decoded.slice(0, maxBytes) : decoded,
        truncated,
        size: data.size,
      };
    } catch (error: any) {
      console.error('获取文件失败:', error.message);
      return null;
    }
  }

  async getRepoInfo(identifier: string) {
    const { owner, repo } = await this.resolveRepoIdentifier(identifier);
    const { data } = await this.octokit.rest.repos.get({ owner, repo });
    return {
      fullName: data.full_name,
      description: data.description || '',
      homepage: data.homepage || '',
      topics: data.topics || [],
      language: data.language || '',
      stars: data.stargazers_count,
      forks: data.forks_count,
      openIssues: data.open_issues_count,
      defaultBranch: data.default_branch,
      pushedAt: data.pushed_at,
      license: data.license?.spdx_id || null,
    };
  }

  /**
   * 在 GitHub 搜索仓库
   */
  async searchRepositories(
    query: string,
    options: { sort?: 'stars' | 'forks' | 'updated'; perPage?: number; language?: string } = {}
  ): Promise<SearchedRepo[]> {
    const perPage = Math.min(options.perPage ?? 10, 30);
    const sort = options.sort;
    let q = query;
    if (options.language) q += ` language:${options.language}`;
    const { data } = await this.octokit.rest.search.repos({
      q,
      sort,
      order: 'desc',
      per_page: perPage,
    });
    return data.items.map((r) => ({
      fullName: r.full_name,
      htmlUrl: r.html_url,
      cloneUrl: r.clone_url,
      sshUrl: r.ssh_url,
      description: r.description || '',
      stars: r.stargazers_count ?? 0,
      forks: r.forks_count ?? 0,
      language: r.language || '',
      topics: r.topics || [],
      license: r.license?.spdx_id || null,
      updatedAt: r.updated_at ?? '',
      pushedAt: r.pushed_at ?? '',
      archived: r.archived,
      homepage: r.homepage || '',
      openIssues: r.open_issues_count ?? 0,
    }));
  }

  async getActivityData(days: number): Promise<GitHubActivity> {
    if (!this.username) {
      await this.initialize();
    }

    const since = new Date();
    since.setDate(since.getDate() - days);

    const [commits, repositories, languageDistribution] = await Promise.all([
      this.getCommits(since),
      this.getRepositories(),
      this.getLanguageDistribution(),
    ]);

    const contributionStats = this.calculateContributionStats(commits);

    return {
      commits,
      repositories,
      starChanges: [],
      languageDistribution,
      contributionStats,
    };
  }

  private async getCommits(since: Date): Promise<CommitData[]> {
    try {
      const { data: events } = await this.octokit.rest.activity.listEventsForAuthenticatedUser({
        username: this.username!,
        per_page: 100,
      });

      const commitEvents = events.filter(
        (event) =>
          event.type === 'PushEvent' &&
          event.created_at !== null &&
          new Date(event.created_at) >= since
      );

      const commits: CommitData[] = [];
      for (const event of commitEvents) {
        const payload = event.payload as any;
        if (payload.commits) {
          for (const commit of payload.commits) {
            commits.push({
              sha: commit.sha,
              message: commit.message,
              date: event.created_at ?? new Date().toISOString(),
              repository: event.repo.name,
              additions: 0,
              deletions: 0,
            });
          }
        }
      }

      return commits;
    } catch (error) {
      console.error('获取提交记录失败:', error);
      return [];
    }
  }

  private async getRepositories(): Promise<RepositoryData[]> {
    try {
      const { data: repos } = await this.octokit.rest.repos.listForAuthenticatedUser({
        sort: 'updated',
        per_page: 50,
      });

      return repos.map((repo) => ({
        name: repo.name,
        description: repo.description || '',
        stars: repo.stargazers_count ?? 0,
        forks: repo.forks_count ?? 0,
        language: repo.language || 'Unknown',
        updatedAt: repo.updated_at ?? '',
        isNew: this.isRecentlyCreated(repo.created_at ?? ''),
      }));
    } catch (error) {
      console.error('获取仓库列表失败:', error);
      return [];
    }
  }

  private async getLanguageDistribution(): Promise<LanguageStats[]> {
    try {
      const { data: repos } = await this.octokit.rest.repos.listForAuthenticatedUser({
        per_page: 100,
      });

      const languageMap = new Map<string, number>();
      let total = 0;

      for (const repo of repos) {
        if (repo.language) {
          const count = languageMap.get(repo.language) || 0;
          languageMap.set(repo.language, count + 1);
          total++;
        }
      }

      const languageStats: LanguageStats[] = [];
      languageMap.forEach((count, language) => {
        languageStats.push({
          language,
          percentage: (count / total) * 100,
          lines: count,
        });
      });

      return languageStats.sort((a, b) => b.percentage - a.percentage);
    } catch (error) {
      console.error('获取语言分布失败:', error);
      return [];
    }
  }

  private calculateContributionStats(commits: CommitData[]): ContributionStats {
    const uniqueDays = new Set(commits.map((c) => c.date.split('T')[0]));
    const uniqueRepos = new Set(commits.map((c) => c.repository));

    return {
      totalCommits: commits.length,
      totalAdditions: commits.reduce((sum, c) => sum + c.additions, 0),
      totalDeletions: commits.reduce((sum, c) => sum + c.deletions, 0),
      activeDays: uniqueDays.size,
      repositoriesContributed: uniqueRepos.size,
    };
  }

  private isRecentlyCreated(createdAt: string): boolean {
    const created = new Date(createdAt);
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    return created >= thirtyDaysAgo;
  }
}
