import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface AIConfig {
  provider: 'openai' | 'anthropic' | 'google' | ''
  apiKey: string
  modelName: string
}

export interface GitHubConfig {
  token: string
  username: string
}

interface ConfigStore {
  aiConfig: AIConfig
  githubConfig: GitHubConfig
  setAIConfig: (config: Partial<AIConfig>) => void
  setGitHubConfig: (config: Partial<GitHubConfig>) => void
  clearAllConfig: () => void
  exportConfig: () => string
  importConfig: (data: string) => boolean
}

const defaultAIConfig: AIConfig = {
  provider: '',
  apiKey: '',
  modelName: '',
}

const defaultGitHubConfig: GitHubConfig = {
  token: '',
  username: '',
}

export const useConfigStore = create<ConfigStore>()(
  persist(
    (set, get) => ({
      aiConfig: defaultAIConfig,
      githubConfig: defaultGitHubConfig,
      
      setAIConfig: (config) =>
        set((state) => ({
          aiConfig: { ...state.aiConfig, ...config },
        })),
      
      setGitHubConfig: (config) =>
        set((state) => ({
          githubConfig: { ...state.githubConfig, ...config },
        })),
      
      clearAllConfig: () =>
        set({
          aiConfig: defaultAIConfig,
          githubConfig: defaultGitHubConfig,
        }),
      
      exportConfig: () => {
        const { aiConfig, githubConfig } = get()
        return JSON.stringify({ aiConfig, githubConfig }, null, 2)
      },
      
      importConfig: (data) => {
        try {
          const parsed = JSON.parse(data)
          if (parsed.aiConfig) set({ aiConfig: parsed.aiConfig })
          if (parsed.githubConfig) set({ githubConfig: parsed.githubConfig })
          return true
        } catch {
          return false
        }
      },
    }),
    {
      name: 'zhixiang-config',
    }
  )
)
