# 智享 - AI分析功能实现文档

## 功能概述

已完成核心AI分析功能，包括多AI提供商适配、GitHub数据收集、异步分析生成、报告存储和前端展示。

## 后端实现

### 1. AI适配器架构

**文件位置**: `backend/src/ai/`

- `AIProvider.ts` - AI提供商接口定义
- `OpenAIProvider.ts` - OpenAI适配器
- `AnthropicProvider.ts` - Anthropic适配器  
- `GoogleProvider.ts` - Google AI适配器
- `AIFactory.ts` - 工厂模式统一创建AI提供商
- `PromptBuilder.ts` - 高质量分析提示词生成

### 2. GitHub数据收集

**文件位置**: `backend/src/services/GitHubService.ts`

功能：
- 获取指定时间范围内的提交记录
- 获取仓库列表和详细信息
- 统计语言分布
- 计算贡献统计数据

### 3. 分析服务

**文件位置**: `backend/src/services/AnalysisService.ts`

核心功能：
- 异步生成分析报告
- 调用GitHub服务收集数据
- 使用AI适配器生成分析
- 管理分析状态和错误处理

### 4. 存储服务

**文件位置**: `backend/src/services/AnalysisStorage.ts`

功能：
- 基于文件系统的报告存储
- 支持查询单个报告
- 获取历史记录列表
- 更新报告状态

### 5. API接口

**文件位置**: `backend/src/routes/analysis.ts`

提供接口：
- `POST /api/analysis/generate` - 生成AI分析
- `GET /api/analysis/:id` - 获取指定分析报告
- `GET /api/analysis/` - 获取历史分析记录

### 6. 主服务器

**文件位置**: `backend/src/index.ts`

配置：
- Express服务器
- CORS跨域
- Helmet安全
- 速率限制
- 错误处理

## 前端实现

### 1. API集成

**文件位置**: `frontend/src/api/analysis.ts`

封装的API方法：
- `generateAnalysis()` - 生成分析
- `getReport()` - 获取报告
- `getHistory()` - 获取历史

### 2. Dashboard组件

**文件位置**: `frontend/src/components/Dashboard.tsx`

功能：
- 时间范围选择器（7/14/30天）
- 开始分析按钮
- 配置验证
- 错误提示
- 报告展示

### 3. 分析报告展示

**文件位置**: `frontend/src/components/AnalysisReportView.tsx`

功能：
- Markdown格式渲染
- 实时轮询获取分析状态
- 加载状态显示
- 导出Markdown功能
- 进度和错误提示

### 4. 历史记录

**文件位置**: `frontend/src/components/AnalysisHistory.tsx`

功能：
- 展示所有历史分析记录
- 状态标识（完成/失败/进行中）
- 点击查看详情

### 5. 应用主入口

**文件位置**: `frontend/src/App.tsx`

功能：
- 路由配置
- 导航栏
- 页面布局

## 使用方式

### 后端启动

```bash
cd backend
npm install
npm run dev
```

服务器运行在: http://localhost:3000

### 前端启动

```bash
cd frontend
npm install
npm run dev
```

应用运行在: http://localhost:5173

### 配置要求

**AI配置**（存储在localStorage）:
- `ai_provider`: 'openai' | 'anthropic' | 'google'
- `ai_api_key`: AI API密钥
- `ai_model`: 模型名称

**GitHub配置**:
- `github_token`: GitHub Personal Access Token

## API使用示例

### 生成分析

```javascript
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

响应:
{
  "reportId": "uuid",
  "status": "pending"
}
```

### 获取报告

```javascript
GET /api/analysis/{reportId}

响应:
{
  "id": "uuid",
  "timeRange": 7,
  "content": "# 分析报告...",
  "createdAt": "2026-06-25T10:00:00.000Z",
  "status": "completed"
}
```

## 安全性

- API密钥不存储在后端，由前端传递
- 速率限制：15分钟100次请求
- Helmet安全头
- CORS配置
- 输入验证

## 注意事项

1. 前端npm install可能需要清理缓存后重试
2. AI API密钥需要用户自行配置
3. GitHub Token需要相应的读取权限
4. 分析是异步的，需要轮询获取结果
5. 报告存储在`backend/data/analyses/`目录

## 后续优化建议

1. 添加WebSocket实现实时进度推送
2. 实现PDF导出功能
3. 添加数据可视化图表
4. 支持更多AI提供商
5. 添加报告对比功能
6. 实现用户认证和多用户支持
