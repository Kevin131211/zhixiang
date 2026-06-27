// GitHub活动数据接口
export interface GitHubActivity {
  commits: CommitData[];
  repositories: RepositoryData[];
  starChanges: StarChange[];
  languageDistribution: LanguageStats[];
  contributionStats: ContributionStats;
}

export interface CommitData {
  sha: string;
  message: string;
  date: string;
  repository: string;
  additions: number;
  deletions: number;
}

export interface RepositoryData {
  name: string;
  description: string;
  stars: number;
  forks: number;
  language: string;
  updatedAt: string;
  isNew: boolean;
}

export interface StarChange {
  repository: string;
  change: number;
  currentStars: number;
}

export interface LanguageStats {
  language: string;
  percentage: number;
  lines: number;
}

export interface ContributionStats {
  totalCommits: number;
  totalAdditions: number;
  totalDeletions: number;
  activeDays: number;
  repositoriesContributed: number;
}

// 用于services/github.ts的旧版接口
export interface GitHubUser {
  login: string;
  id: number;
  avatar_url: string;
  name: string | null;
  company: string | null;
  blog: string | null;
  location: string | null;
  bio: string | null;
  public_repos: number;
  followers: number;
  following: number;
  created_at: string;
}

export interface GitHubRepo {
  name: string;
  full_name: string;
  description: string | null;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  size: number;
  created_at: string;
  updated_at: string;
}

export interface UserProfile {
  user: GitHubUser;
  totalStars: number;
  repos: GitHubRepo[];
}

export interface RepoStats {
  totalStars: number;
  totalForks: number;
  languageDistribution: { [key: string]: number };
  starTrend: { date: string; stars: number }[];
  repoActivity: { name: string; commits: number; updated: string }[];
}

export interface CacheEntry<T> {
  data: T;
  timestamp: number;
}
