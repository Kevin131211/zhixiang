# GitHub账号配置模块 - 设置指南

## 📋 概述

GitHub账号配置模块已完成开发，提供两种授权方式：
1. **GitHub OAuth授权**（推荐）
2. **Personal Access Token手动输入**

## 🎯 功能特性

### 后端功能
- ✅ GitHub OAuth授权流程
- ✅ Personal Access Token管理
- ✅ Token加密存储（AES加密）
- ✅ Token有效性验证
- ✅ 用户信息获取
- ✅ 连接状态检查
- ✅ 断开连接功能

### 前端功能
- ✅ 双授权方式切换
- ✅ GitHub用户信息展示（头像、用户名、Bio）
- ✅ 仓库/关注者/正在关注统计
- ✅ 授权状态实时显示
- ✅ Token验证功能
- ✅ 断开连接确认
- ✅ 权限说明和隐私承诺

## 🚀 快速开始

### 1. 创建GitHub OAuth App

在使用OAuth授权前，需要先在GitHub创建OAuth App：

1. 访问 [GitHub Developer Settings](https://github.com/settings/developers)
2. 点击 "New OAuth App"
3. 填写以下信息：
   - **Application name**: 智享 GitHub Analytics
   - **Homepage URL**: `http://localhost:5173`
   - **Authorization callback URL**: `http://localhost:3000/api/github/callback`
4. 创建后获取 **Client ID** 和 **Client Secret**

### 2. 配置后端环境变量

复制 `.env.example` 为 `.env`：

```bash
cd backend
cp .env.example .env
```

编辑 `.env` 文件，填入真实配置：

```env
PORT=3000
FRONTEND_URL=http://localhost:5173

# 填入你的GitHub OAuth App信息
GITHUB_CLIENT_ID=your_actual_client_id
GITHUB_CLIENT_SECRET=your_actual_client_secret
GITHUB_CALLBACK_URL=http://localhost:3000/api/github/callback

# 生成一个强密钥（至少32字符）
ENCRYPTION_KEY=your-random-secret-key-min-32-chars-long

NODE_ENV=development
```

### 3. 配置前端环境变量

复制前端 `.env.example` 为 `.env`：

```bash
cd ../frontend
cp .env.example .env
```

内容：
```env
VITE_API_BASE_URL=http://localhost:3000/api
```

### 4. 安装依赖

**后端：**
```bash
cd backend
npm install
```

**前端：**
```bash
cd frontend
npm install
```

### 5. 启动服务

**启动后端（在backend目录）：**
```bash
npm run dev
```

后端将运行在：`http://localhost:3000`

**启动前端（在frontend目录）：**
```bash
npm run dev
```

前端将运行在：`http://localhost:5173`

## 📡 API接口文档

### 1. 启动OAuth授权
```
GET /api/github/auth?userId=default-user
```

**响应：**
```json
{
  "success": true,
  "authUrl": "https://github.com/login/oauth/authorize?..."
}
```

### 2. OAuth回调处理
```
GET /api/github/callback?code=xxx&state=xxx
```

自动重定向到前端页面：
- 成功：`/settings?auth=success`
- 失败：`/settings?auth=failed`

### 3. 保存Personal Access Token
```
POST /api/github/token
Content-Type: application/json

{
  "token": "ghp_xxxx",
  "userId": "default-user"
}
```

**响应：**
```json
{
  "success": true,
  "message": "Token保存成功"
}
```

### 4. 获取用户信息
```
GET /api/github/user?userId=default-user
```

**响应：**
```json
{
  "success": true,
  "data": {
    "login": "username",
    "name": "Full Name",
    "avatar_url": "https://...",
    "bio": "Developer",
    "public_repos": 50,
    "followers": 100,
    "following": 80
  }
}
```

### 5. 验证Token有效性
```
GET /api/github/verify?userId=default-user
```

**响应：**
```json
{
  "valid": true,
  "message": "Token有效"
}
```

### 6. 断开连接
```
DELETE /api/github/disconnect?userId=default-user
```

**响应：**
```json
{
  "success": true,
  "message": "GitHub账号已断开连接"
}
```

### 7. 检查连接状态
```
GET /api/github/status?userId=default-user
```

**响应：**
```json
{
  "success": true,
  "connected": true
}
```

## 🔒 安全特性

### Token加密存储
- 使用 **AES加密算法** 加密Token
- 加密密钥通过环境变量配置
- Token仅存储在服务器内存（当前版本）

### OAuth安全
- 使用 **state参数** 防止CSRF攻击
- State有效期为10分钟
- 使用官方 `@octokit/auth-oauth-app` 库

### 请求限制
- 启用 **rate-limit** 中间件（15分钟100次请求）
- 使用 **helmet** 增强安全性

## 🎨 前端组件使用

在需要的页面引入 `GitHubConfig` 组件：

```tsx
import GitHubConfig from './components/GitHubConfig';

function SettingsPage() {
  return <GitHubConfig />;
}
```

## 📝 创建Personal Access Token

如果用户选择Token方式，需要：

1. 访问 [GitHub Tokens](https://github.com/settings/tokens)
2. 点击 "Generate new token" → "Generate new token (classic)"
3. 选择以下权限：
   - ✅ `read:user` - 读取用户信息
   - ✅ `user:email` - 访问邮箱
   - ✅ `repo` - 访问仓库（用于分析）
4. 生成Token并复制

## 🔧 技术栈

### 后端
- Express.js - Web框架
- Octokit - GitHub API客户端
- crypto-js - Token加密
- helmet - 安全中间件
- express-rate-limit - 请求限制

### 前端
- React + TypeScript
- Axios - HTTP客户端
- TailwindCSS - 样式框架

## 📁 文件结构

```
backend/
├── src/
│   ├── config/
│   │   └── github.config.ts       # GitHub配置
│   ├── services/
│   │   └── github.service.ts      # GitHub业务逻辑
│   ├── routes/
│   │   └── github.routes.ts       # GitHub路由
│   ├── utils/
│   │   └── encryption.ts          # 加密工具
│   └── index.ts                   # 入口文件
├── .env.example                   # 环境变量示例
└── package.json

frontend/
├── src/
│   ├── components/
│   │   └── GitHubConfig.tsx       # GitHub配置组件
│   ├── services/
│   │   └── github.api.ts          # API封装
│   └── main.tsx
├── .env.example
└── package.json
```

## ⚠️ 注意事项

1. **生产环境配置**
   - 更换强加密密钥（至少32字符随机字符串）
   - 使用数据库存储Token（当前使用内存存储）
   - 配置HTTPS
   - 更新CORS配置

2. **GitHub权限**
   - `repo` 权限可访问私有仓库，确保用户知晓
   - 明确告知用户权限用途

3. **Token管理**
   - Token存储在服务器内存，重启后会丢失
   - 建议实现持久化存储（Redis/数据库）

## 🐛 常见问题

### 1. OAuth授权失败
- 检查 GitHub OAuth App 配置是否正确
- 确认回调URL是否匹配
- 查看环境变量是否正确设置

### 2. Token验证失败
- 检查Token是否过期
- 确认Token权限是否足够
- 查看GitHub API限制

### 3. CORS错误
- 检查后端CORS配置
- 确认前端API地址正确

## 📞 支持

如有问题，请查看：
- [GitHub API文档](https://docs.github.com/en/rest)
- [Octokit文档](https://github.com/octokit/octokit.js)

---

**开发完成时间：** 2026-06-25  
**版本：** 1.0.0
