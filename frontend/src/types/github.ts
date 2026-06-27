export interface GitHubUser {
  login: string;
  id: number;
  avatar_url: string;
  name: string;
  bio: string;
  followers: number;
  following: number;
  public_repos: number;
  created_at: string;
  updated_at: string;
}

export interface GitHubRepo {
  id: number;
  name: string;
  full_name: string;
  description: string;
  html_url: string;
  stargazers_count: number;
  forks_count: number;
  language: string;
  updated_at: string;
  created_at: string;
  pushed_at: string;
  size: number;
  open_issues_count: number;
  topics: string[];
}

export interface RepoStats {
  totalStars: number;
  totalForks: number;
  languageDistribution: { [key: string]: number };
  starTrend: { date: string; stars: number }[];
  repoActivity: { name: string; commits: number; updated: string }[];
}

export interface UserProfile {
  user: GitHubUser;
  totalStars: number;
  repos: GitHubRepo[];
}
