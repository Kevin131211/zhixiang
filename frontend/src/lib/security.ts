import DOMPurify from 'dompurify'
import { z } from 'zod'

// XSS防护 - 清理HTML内容
export function sanitizeHTML(dirty: string): string {
  return DOMPurify.sanitize(dirty, {
    ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'a', 'p', 'br'],
    ALLOWED_ATTR: ['href', 'target'],
  })
}

// 输入验证schemas
export const aiConfigSchema = z.object({
  provider: z.enum(['openai', 'anthropic', 'google']),
  apiKey: z.string().min(10, 'API密钥长度不足'),
  modelName: z.string().min(1, '请输入模型名称'),
})

export const githubConfigSchema = z.object({
  token: z.string().min(20, 'GitHub Token长度不足'),
  username: z.string().min(1, '请输入用户名'),
})

// 验证URL
export function isValidURL(url: string): boolean {
  try {
    new URL(url)
    return true
  } catch {
    return false
  }
}

// 加密存储敏感信息（简单实现，生产环境建议使用更强的加密）
export function encryptData(data: string): string {
  return btoa(data)
}

export function decryptData(encrypted: string): string {
  try {
    return atob(encrypted)
  } catch {
    return ''
  }
}

// 生成CSRF Token
export function generateCSRFToken(): string {
  return Math.random().toString(36).substring(2) + Date.now().toString(36)
}
