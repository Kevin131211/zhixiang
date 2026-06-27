import { test, expect } from '@playwright/test'

test.describe('智享应用', () => {
  test('首页加载并显示导航栏', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('link', { name: /智.*享/ })).toBeVisible()
    await expect(page.getByRole('link', { name: '分析', exact: true })).toBeVisible()
    await expect(page.getByRole('link', { name: '对话', exact: true })).toBeVisible()
    await expect(page.getByRole('link', { name: '历史记录', exact: true })).toBeVisible()
    await expect(page.getByRole('link', { name: '额度', exact: true })).toBeVisible()
    await expect(page.getByRole('link', { name: '设置', exact: true })).toBeVisible()
  })

  test('导航到对话页', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('link', { name: '对话', exact: true }).click()
    await expect(page).toHaveURL(/\/chat$/)
    await expect(page.getByPlaceholder(/输入消息/)).toBeVisible()
  })

  test('导航到历史记录页', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('link', { name: '历史记录', exact: true }).click()
    await expect(page).toHaveURL(/\/history$/)
  })

  test('导航到设置页', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('link', { name: '设置', exact: true }).click()
    await expect(page).toHaveURL(/\/settings$/)
  })

  test('Dashboard 显示自定义分析要求输入框', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByText('自定义分析要求')).toBeVisible()
    await expect(page.getByPlaceholder(/重点分析/)).toBeVisible()
  })

  test('导航到额度页', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('link', { name: '额度', exact: true }).click()
    await expect(page).toHaveURL(/\/usage$/)
    await expect(page.getByRole('heading', { name: '本地调用统计' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'AI 提供商余额' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'GitHub API 配额' })).toBeVisible()
  })
})
