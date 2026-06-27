# 智享项目结构说明

## 目录结构

```
智享/
├── frontend/                # 前端项目
│   ├── src/
│   │   ├── components/     # React组件
│   │   │   ├── Navbar.tsx           # 导航栏
│   │   │   ├── Layout.tsx           # 页面布局
│   │   │   ├── Breadcrumb.tsx       # 面包屑导航
│   │   │   ├── ErrorBoundary.tsx    # 错误边界
│   │   │   ├── LoadingSpinner.tsx   # 加载动画
│   │   │   ├── Skeleton.tsx         # 骨架屏
│   │   │   ├── Tooltip.tsx          # 提示框
│   │   │   └── EmptyState.tsx       # 空状态
│   │   ├── pages/          # 页面组件
│   │   │   ├── Dashboard.tsx        # 主页
│   │   │   ├── Analysis.tsx         # 分析页面
│   │   │   ├── Help.tsx             # 帮助页面
│   │   │   ├── NotFound.tsx         # 404页面
│   │   │   └── settings/
│   │   │       ├── AISettings.tsx   # AI配置
│   │   │       └── GitHubSettings.tsx # GitHub配置
│   │   ├── store/          # 状态管理
│   │   │   └── configStore.ts       # 配置状态
│   │   ├── lib/            # 工具库
│   │   │   ├── api.ts               # API客户端
│   │   │   └── security.ts          # 安全工具
│   │   ├── tests/          # 测试文件
│   │   ├── App.tsx         # 根组件
│   │   ├── main.tsx        # 入口文件
│   │   └── index.css       # 全局样式
│   ├── e2e/                # E2E测试
│   ├── public/             # 静态资源
│   ├── index.html          # HTML模板
│   ├── package.json        # 依赖配置
│   ├── vite.config.ts      # Vite配置
│   ├── tailwind.config.js  # Tailwind配置
│   ├── vitest.config.ts    # 测试配置
│   ├── playwright.config.ts # E2E配置
│   ├── nginx.conf          # Nginx配置
│   └── Dockerfile          # Docker配置
│
├── backend/                # 后端项目
│   ├── src/
│   │   └── index.ts        # 服务器入口
│   ├── package.json        # 依赖配置
│   ├── tsconfig.json       # TypeScript配置
│   ├── .env.example        # 环境变量示例
│   └── Dockerfile          # Docker配置
│
├── docs/                   # 文档
│   ├── API.md              # API文档
│   └── USER_GUIDE.md       # 用户手册
│
├── docker-compose.yml      # Docker Compose配置
└── README.md               # 项目说明

## 技术栈

### 前端
- React 18 + TypeScript
- React Router v6 (路由)
- Zustand (状态管理)
- TailwindCSS (样式)
- Vite (构建工具)
- Axios (HTTP请求)
- Zod (输入验证)
- DOMPurify (XSS防护)

### 后端
- Node.js + Express
- TypeScript
- Helmet (安全头)
- Express Rate Limit (速率限制)
- CORS (跨域)

## 核心功能

1. **导航与路由**
   - 响应式导航栏
   - 面包屑导航
   - 移动端菜单

2. **配置管理**
   - AI模型配置
   - GitHub账号配置
   - 配置导出/导入
   - 本地加密存储

3. **错误处理**
   - 全局错误边界
   - API错误拦截
   - 友好错误提示
   - 网络错误重试

4. **加载状态**
   - Loading组件
   - Skeleton占位
   - Toast通知
   - 空状态提示

5. **安全性**
   - XSS防护
   - 输入验证
   - API速率限制
   - Helmet安全头

6. **部署**
   - Docker容器化
   - Nginx反向代理
   - 生产环境配置

## 启动指南

### 开发环境

1. 安装依赖：
```bash
cd frontend
npm install

cd ../backend
npm install
```

2. 启动后端：
```bash
cd backend
npm run dev
```

3. 启动前端：
```bash
cd frontend
npm run dev
```

### 生产环境

使用Docker Compose：
```bash
docker-compose up -d
```

## 测试

```bash
# 单元测试
cd frontend
npm test

# E2E测试
npm run test:e2e
```
