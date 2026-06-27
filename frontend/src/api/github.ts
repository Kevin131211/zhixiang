import { GitHubRepo, UserProfile, RepoStats } from '../types/github';

const API_BASE = '/api/github';

export const githubApi = {
  async getProfile(username: string): Promise<UserProfile> {
    const response = await fetch(`${API_BASE}/profile?username=${username}`);
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to fetch profile');
    }
    return response.json();
  },

  async getRepos(username: string): Promise<GitHubRepo[]> {
    const response = await fetch(`${API_BASE}/repos?username=${username}`);
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to fetch repos');
    }
    return response.json();
  },

  async getStats(username: string): Promise<RepoStats> {
    const response = await fetch(`${API_BASE}/stats?username=${username}`);
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to fetch stats');
    }
    return response.json();
  },

  async getRepoDetails(owner: string, repo: string): Promise<GitHubRepo> {
    const response = await fetch(`${API_BASE}/repos/${owner}/${repo}/details`);
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to fetch repo details');
    }
    return response.json();
  },
};
