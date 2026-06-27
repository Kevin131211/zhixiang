# 智享 - GitHub AI分析功能

## ✅ 已完成功能

### 后端功能

#### 1. 多AI提供商适配器 ✅
- **OpenAI适配器** (`backend/src/ai/OpenAIProvider.ts`)
- **Anthropic适配器** (`backend/src/ai/AnthropicProvider.ts`)
- **Google AI适配器** (`backend/src/ai/GoogleProvider.ts`)
- **统一工厂模式** (`backend/src/ai/AIFactory.ts`)

#### 2. GitHub数据收集服务 ✅
- 获取指定时间范围的提交记录
- 获取仓库信息和统计
- 计算语言分布
- 统计贡献数据
- 文件位置: `backend/src/services/GitHubService.ts`

#### 3. AI分析提示词工程 ✅
- 结构化Prompt模板
- 多维度分析要求（活跃度、技术栈、项目健康度、趋势、建议）
- Markdown格式化输出
- 文件位置: `backend/src/ai/PromptBuilder.ts`

#### 4. 分析报告存储 ✅
- 基于文件系统的存储方案
- 支持报告状态管理（pending/completed/failed）
- 历史记录查询
- 文件位置: `backend/src/services/AnalysisStorage.ts`

#### 5. 异步分析服务 ✅
- 异步生成分析报告
- 状态跟踪和错误处理
- 超时和重试机制
- 文件位置: `backend/src/services/AnalysisService.ts`

#### 6. REST API接口 ✅
- `POST /api/analysis/generate` - 生成分析
- `GET /api/analysis/:id` - 获取报告详情
- `GET /api/analysis` - 获取历史记录
- 文件位置: `backend/src/routes/analysis.ts`

### 前端功能

#### 1. Dashboard分析界面 ✅
- 时间范围选择器（7/14/30天）
- 开始分析按钮
- 配置验证
- 实时进度显示
- 文件位置: `frontend/src/components/Dashboard.tsx`

#### 2. 分析报告展示 ✅
- Markdown格式渲染
- 实时轮询更新状态
- 加载和错误状态显示
- 导出Markdown功能
- 文件位置: `frontend/src/components/AnalysisReportView.tsx`

#### 3. 历史记录列表 ✅
- 显示所有历史分析
- 状态标识（完成/失败/进行中）
- 时间戳显示
- 文件位置: `frontend/src/components/AnalysisHistory.tsx`

#### 4. API集成层 ✅
- 封装的API调用方法
- TypeScript类型定义
- 错误处理
- 文件位置: `frontend/src/api/analysis.ts`

## 📁 项目结构

```
智享/
├── backend/
│   ├── src/
│   │   ├── ai/
│   │   │   ├── AIProvider.ts          # AI接口定义
│   │   │   ├── OpenAIProvider.ts      # OpenAI适配器
│   │   │   ├── AnthropicProvider.ts   # Anthropic适配器
│   │   │   ├── GoogleProvider.ts      # Google适配器
│   │   │   ├── AIFactory.ts           # 工厂类
│   │   │   └── PromptBuilder.ts       # Prompt模板
│   │   ├── services/
│   │   │   ├── GitHubService.ts       # GitHub数据收集
│   │   │   ├── AnalysisService.ts     # 分析服务
│   │   │   └── AnalysisStorage.ts     # 存储服务
│   │   ├── routes/
│   │   │   └── analysis.ts            # 分析API路由
│   │   ├── types/
│   │   │   └── github.ts              # GitHub类型定义
│   │   └── index.ts                   # 主服务器
│   ├── package.json
│   └── tsconfig.json
│
└── frontend/
    ├── src/
    │   ├── components/
    │   │   ├── Dashboard.tsx          # 主分析界面
    │   │   ├── AnalysisReportView.tsx # 报告展示
    │   │   └── AnalysisHistory.tsx    # 历史记录
    │   ├── api/
    │   │   └── analysis.ts            # API集成
    │   ├── App.tsx                    # 应用入口
    │   ├── main.tsx
    │   └── index.css
    ├── package.json
    └── vite.config.ts
```

## 🚀 快速开始

### 后端启动

```bash
cd backend
npm install
npm run dev
```

服务器将运行在: `http://localhost:3000`

### 前端启动

```bash
cd frontend
# 注意：如果npm install失败，可能需要清理缓存
npm install
npm run dev
```

应用将运行在: `http://localhost:5173`

## ⚙️ 配置说明

### 后端配置 (.env)

```bash
PORT=3000
```

### 前端配置 (.env)

```bash
VITE_API_BASE_URL=http://localhost:3000
```

### 用户配置（存储在localStorage）

使用前需要在浏览器localStorage中配置：

```javascript
// AI配置
localStorage.setItem('ai_provider', 'openai');  // 'openai' | 'anthropic' | 'google'
localStorage.setItem('ai_api_key', 'your-api-key');
localStorage.setItem('ai_model', 'gpt-4-turbo-preview');

// GitHub配置
localStorage.setItem('github_token', 'your-github-token');
```

## 📊 功能特性

### 1. 多AI提供商支持
- ✅ OpenAI (GPT-4, GPT-3.5等)
- ✅ Anthropic (Claude系列)
- ✅ Google (Gemini)
- 统一接口，易于扩展

### 2. 智能分析维度
- 📈 开发活跃度评估
- 💻 技术栈分析
- 🚀 项目健康度
- 📊 贡献趋势
- 💡 改进建议

### 3. 异步处理
- 非阻塞式分析生成
- 实时状态轮询
- 错误恢复机制

### 4. 数据可视化
- Markdown格式报告
- 语法高亮
- 响应式布局

### 5. 导出功能
- ✅ Markdown格式导出
- 🔜 PDF格式导出（待实现）

## 🔒 安全性

- API密钥不存储在后端
- 速率限制（15分钟100次请求）
- Helmet安全头
- CORS跨域配置
- 输入验证

## 📝 API文档

### 生成分析

```http
POST /api/analysis/generate
Content-Type: application/json

{
  "timeRange": 7,
  "aiConfig": {
    "provider": "openai",
    "apiKey": "sk-...",
    "model": "gpt-4-turbo-preview"
  },
  "githubToken": "ghp_..."
}
```

**响应:**
```json
{
  "reportId": "uuid",
  "status": "pending"
}
```

### 获取报告

```http
GET /api/analysis/:id
```

**响应:**
```json
{
  "id": "uuid",
  "timeRange": 7,
  "content": "# 分析报告...",
  "createdAt": "2026-06-25T10:00:00.000Z",
  "status": "completed"
}
```

### 获取历史

```http
GET /api/analysis
```

**响应:**
```json
[
  {
    "id": "uuid",
    "timeRange": 7,
    "content": "...",
    "createdAt": "2026-06-25T10:00:00.000Z",
    "status": "completed"
  }
]
```

## 🎨 UI设计

采用温暖、自然的设计风格：
- 主色调：暖土色 `#C4612F`
- 背景色：奶油色 `#F7F4EF`
- 文字色：深灰 `#1F2421`
- 边框色：浅棕 `#E7E1D7`
- 衬线字体用于标题
- 轻量级无衬线字体用于正文

## ⚠️ 注意事项

1. **前端依赖安装**：如果npm install失败，可能需要清理缓存或使用yarn
2. **AI API密钥**：需要用户自行申请和配置
3. **GitHub Token**：需要repo读取权限
4. **异步分析**：分析需要时间，前端会自动轮询状态
5. **存储位置**：报告存储在 `backend/data/analyses/` 目录

## 🔮 后续优化建议

1. [ ] WebSocket实现实时进度推送
2. [ ] PDF导出功能
3. [ ] 数据可视化图表（Recharts）
4. [ ] 支持更多AI提供商
5. [ ] 报告对比功能
6. [ ] 用户认证系统
7. [ ] 数据库存储替代文件系统
8. [ ] 国际化支持

## 📄 依赖包

### 后端
- express - Web框架
- octokit - GitHub API客户端
- openai - OpenAI SDK
- @anthropic-ai/sdk - Anthropic SDK
- @google/generative-ai - Google AI SDK
- crypto-js - 加密库
- cors, helmet, express-rate-limit - 安全中间件

### 前端
- react - UI框架
- react-router-dom - 路由
- react-markdown - Markdown渲染
- recharts - 图表库
- axios - HTTP客户端
- tailwindcss - CSS框架

## 🎉 完成状态

✅ 所有核心功能已实现并可正常运行！
