import { GitHubUser, GitHubRepo, UserProfile, RepoStats } from '../types/github.js';
import { cacheService } from './cache.js';

class GitHubService {
  private readonly baseURL = 'https://api.github.com';
  private readonly token = process.env.GITHUB_TOKEN || '';

  private async fetch<T>(url: string): Promise<T> {
    const headers: HeadersInit = {
      'Accept': 'application/vnd.github.v3+json',
      'User-Agent': 'ZhiXiang-GitHub-Analytics',
    };

    if (this.token) {
      headers['Authorization'] = `token ${this.token}`;
    }

    const response = await fetch(url, { headers });

    if (!response.ok) {
      if (response.status === 403) {
        const rateLimitReset = response.headers.get('X-RateLimit-Reset');
        throw new Error(`GitHub API rate limit exceeded. Resets at ${rateLimitReset}`);
      }
      throw new Error(`GitHub API error: ${response.status} ${response.statusText}`);
    }

    return response.json() as Promise<T>;
  }

  private async fetchAllPages<T>(url: string): Promise<T[]> {
    let allData: T[] = [];
    let page = 1;
    const perPage = 100;

    while (true) {
      const pageUrl = `${url}${url.includes('?') ? '&' : '?'}per_page=${perPage}&page=${page}`;
      const data = await this.fetch<T[]>(pageUrl);
      
      if (data.length === 0) break;
      
      allData = allData.concat(data);
      
      if (data.length < perPage) break;
      
      page++;
    }

    return allData;
  }

  async getUserProfile(username: string): Promise<UserProfile> {
    const cacheKey = `profile:${username}`;
    const cached = cacheService.get<UserProfile>(cacheKey);
    if (cached) return cached;

    const user = await this.fetch<GitHubUser>(`${this.baseURL}/users/${username}`);
    const repos = await this.fetchAllPages<GitHubRepo>(`${this.baseURL}/users/${username}/repos`);

    const totalStars = repos.reduce((sum, repo) => sum + repo.stargazers_count, 0);

    const profile: UserProfile = {
      user,
      totalStars,
      repos,
    };

    cacheService.set(cacheKey, profile);
    return profile;
  }

  async getRepos(username: string): Promise<GitHubRepo[]> {
    const cacheKey = `repos:${username}`;
    const cached = cacheService.get<GitHubRepo[]>(cacheKey);
    if (cached) return cached;

    const repos = await this.fetchAllPages<GitHubRepo>(`${this.baseURL}/users/${username}/repos`);
    
    cacheService.set(cacheKey, repos);
    return repos;
  }

  async getRepoDetails(owner: string, repo: string): Promise<GitHubRepo> {
    const cacheKey = `repo:${owner}/${repo}`;
    const cached = cacheService.get<GitHubRepo>(cacheKey);
    if (cached) return cached;

    const repoData = await this.fetch<GitHubRepo>(`${this.baseURL}/repos/${owner}/${repo}`);
    
    cacheService.set(cacheKey, repoData);
    return repoData;
  }

  async getStats(username: string): Promise<RepoStats> {
    const cacheKey = `stats:${username}`;
    const cached = cacheService.get<RepoStats>(cacheKey);
    if (cached) return cached;

    const repos = await this.getRepos(username);

    // 总星数和总Fork数
    const totalStars = repos.reduce((sum, repo) => sum + repo.stargazers_count, 0);
    const totalForks = repos.reduce((sum, repo) => sum + repo.forks_count, 0);

    // 语言分布
    const languageDistribution: { [key: string]: number } = {};
    repos.forEach(repo => {
      if (repo.language) {
        languageDistribution[repo.language] = (languageDistribution[repo.language] || 0) + 1;
      }
    });

    // Star趋势（按创建时间排序）
    const starTrend = repos
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
      .map(repo => ({
        date: repo.created_at,
        stars: repo.stargazers_count,
      }));

    // 仓库活跃度（按更新时间）
    const repoActivity = repos
      .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
      .slice(0, 10)
      .map(repo => ({
        name: repo.name,
        commits: repo.size, // 使用size作为活跃度的近似指标
        updated: repo.updated_at,
      }));

    const stats: RepoStats = {
      totalStars,
      totalForks,
      languageDistribution,
      starTrend,
      repoActivity,
    };

    cacheService.set(cacheKey, stats);
    return stats;
  }
}

export const githubService = new GitHubService();
