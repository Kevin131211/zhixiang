# GitHub 数据分析工具

一个用于查看和分析 GitHub 用户数据的全栈应用，包含数据展示、统计分析和可视化功能。

## 功能特性

### 后端功能
- ✅ GitHub REST API 集成
- ✅ 用户资料获取
- ✅ 仓库列表获取
- ✅ 统计数据分析
- ✅ 数据缓存机制（1小时TTL）
- ✅ API速率限制处理
- ✅ 分页数据自动获取

### 前端功能
- ✅ 用户概览卡片
  - 用户头像、用户名、Bio
  - Followers、Following 数量
  - Public 仓库总数
  - 总 Star 数统计
- ✅ 仓库列表组件
  - 表格展示仓库信息
  - 按 Star、Fork、更新时间排序
  - 搜索过滤功能
- ✅ 数据可视化图表
  - 语言分布饼图
  - Star 趋势折线图
  - 仓库活跃度展示

## 技术栈

### 后端
- Node.js + Express
- TypeScript
- GitHub REST API
- 内存缓存系统

### 前端
- React 18
- TypeScript
- Vite
- Chart.js + react-chartjs-2
- date-fns
- Tailwind CSS

## 快速开始

### 环境要求
- Node.js >= 16
- npm 或 pnpm

### 安装依赖

```bash
# 后端
cd backend
npm install

# 前端
cd frontend
npm install
```

### 配置环境变量

在 `backend` 目录下创建 `.env` 文件：

```env
PORT=3000
GITHUB_TOKEN=your_github_token_here
```

> 注意：不配置 GitHub Token 时，API 调用限制为每小时 60 次；配置后可提升至 5000 次/小时。

### 启动服务

```bash
# 启动后端
cd backend
npm run dev

# 启动前端
cd frontend
npm run dev
```

## API 接口

- `GET /api/github/profile?username={username}` - 获取用户完整资料
- `GET /api/github/repos?username={username}` - 获取仓库列表
- `GET /api/github/stats?username={username}` - 获取统计数据
- `GET /api/github/repos/:owner/:repo/details` - 获取单个仓库详情

## License

MIT
