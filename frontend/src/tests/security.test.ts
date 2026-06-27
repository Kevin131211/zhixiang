import { describe, it, expect } from 'vitest'
import { sanitizeHTML, isValidURL } from '@/lib/security'

describe('Security Utils', () => {
  it('should remove script tags', () => {
    const dirty = '<script>alert("xss")</script><p>Hello</p>'
    const clean = sanitizeHTML(dirty)
    expect(clean).not.toContain('<script>')
  })

  it('should validate URLs', () => {
    expect(isValidURL('https://github.com')).toBe(true)
    expect(isValidURL('invalid')).toBe(false)
  })
})
