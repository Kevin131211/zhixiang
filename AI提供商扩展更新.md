# AI提供商扩展更新

## 更新内容

### 1. 新增国内AI提供商支持

现在支持以下AI提供商：

**国际提供商**:
- ✅ OpenAI (GPT系列)
- ✅ Anthropic (Claude系列)
- ✅ Google (Gemini系列)

**国内提供商** (新增):
- ✅ 智谱AI (GLM系列)
- ✅ 豆包 (字节跳动)
- ✅ 通义千问 (阿里云)
- ✅ DeepSeek
- ✅ Moonshot (月之暗面)

### 2. UI布局优化

- 提供商选择改为4列x2行网格布局
- 更好地展示8个AI提供商选项
- 保持统一的设计风格

### 3. 移除推荐模型提示

- 删除了模型输入框下方的推荐模型提示
- 用户可以自由输入任意模型名称
- 简化界面，减少视觉干扰

## 技术实现

### 前端更新

#### Settings.tsx
```typescript
// 类型定义扩展
type AIProvider = 'openai' | 'anthropic' | 'google' | 
                  'zhipu' | 'doubao' | 'qwen' | 
                  'deepseek' | 'moonshot';

// 提供商选择UI - 4x2网格布局
<div className="grid grid-cols-4 gap-3 mb-3">
  {/* 第一行：国际提供商 + 智谱 */}
</div>
<div className="grid grid-cols-4 gap-3">
  {/* 第二行：国内提供商 */}
</div>
```

#### Dashboard.tsx
- 更新类型定义以支持新的提供商
- 配置验证逻辑保持不变

#### analysis.ts (API)
- 扩展AIConfig接口的provider类型

### 后端更新

#### AIProvider.ts
```typescript
export interface AIConfig {
  provider: 'openai' | 'anthropic' | 'google' | 
            'zhipu' | 'doubao' | 'qwen' | 
            'deepseek' | 'moonshot';
  apiKey: string;
  model: string;
}
```

#### ChinaProviders.ts (新文件)
实现了5个国内AI提供商的适配器：

1. **ZhipuProvider** (智谱AI)
   - API: `https://open.bigmodel.cn/api/paas/v4`
   - 兼容OpenAI接口格式

2. **DoubaoProvider** (豆包)
   - API: `https://ark.cn-beijing.volces.com/api/v3`
   - 兼容OpenAI接口格式

3. **QwenProvider** (通义千问)
   - API: `https://dashscope.aliyuncs.com/api/v1/services/aigc/text-generation/generation`
   - 阿里云DashScope接口

4. **DeepSeekProvider**
   - API: `https://api.deepseek.com/v1`
   - 兼容OpenAI接口格式

5. **MoonshotProvider**
   - API: `https://api.moonshot.cn/v1`
   - 兼容OpenAI接口格式

#### AIFactory.ts
扩展了工厂方法以支持所有新提供商：
```typescript
import { ZhipuProvider, DoubaoProvider, QwenProvider, 
         DeepSeekProvider, MoonshotProvider } from './ChinaProviders.js';

// 新增case分支处理
case 'zhipu': return new ZhipuProvider(config);
case 'doubao': return new DoubaoProvider(config);
// ... 等等
```

## 使用说明

### 配置示例

**智谱AI**:
- 提供商: 智谱AI
- 模型: `glm-4` 或 `glm-3-turbo`
- API密钥: 从 [智谱AI开放平台](https://open.bigmodel.cn/) 获取

**豆包**:
- 提供商: 豆包
- 模型: `doubao-pro` 或 `doubao-lite`
- API密钥: 从火山引擎获取

**通义千问**:
- 提供商: 通义千问
- 模型: `qwen-turbo` 或 `qwen-plus`
- API密钥: 从阿里云控制台获取

**DeepSeek**:
- 提供商: DeepSeek
- 模型: `deepseek-chat` 或 `deepseek-coder`
- API密钥: 从 [DeepSeek平台](https://platform.deepseek.com/) 获取

**Moonshot**:
- 提供商: Moonshot
- 模型: `moonshot-v1-8k` 或 `moonshot-v1-32k`
- API密钥: 从 [Moonshot AI](https://platform.moonshot.cn/) 获取

## 界面截图说明

### 设置页面
```
AI 模型配置

选择 AI 提供商
┌─────────┬─────────┬─────────┬─────────┐
│ OpenAI  │Anthropic│ Google  │ 智谱AI  │
└─────────┴─────────┴─────────┴─────────┘
┌─────────┬─────────┬─────────┬─────────┐
│  豆包   │通义千问 │DeepSeek │Moonshot │
└─────────┴─────────┴─────────┴─────────┘

API 密钥
[输入框]

模型名称
[输入框]  (无推荐提示)
```

## API兼容性说明

### OpenAI兼容
以下提供商使用OpenAI兼容接口：
- 智谱AI
- 豆包
- DeepSeek
- Moonshot

### 专有接口
- 通义千问：使用阿里云DashScope API格式

## 注意事项

1. **API密钥安全**: 所有密钥仅存储在浏览器localStorage
2. **模型名称**: 用户需要自行确认模型名称的正确性
3. **网络环境**: 国内提供商可能有更好的访问速度
4. **费用**: 不同提供商定价不同，请查看各自官网
5. **功能差异**: 某些模型可能对复杂分析任务的支持程度不同

## 文件清单

### 新增文件
- `backend/src/ai/ChinaProviders.ts` - 国内AI提供商适配器

### 修改文件
- `frontend/src/components/Settings.tsx` - UI更新和类型扩展
- `frontend/src/components/Dashboard.tsx` - 类型扩展
- `frontend/src/api/analysis.ts` - API类型扩展
- `backend/src/ai/AIProvider.ts` - 接口类型扩展
- `backend/src/ai/AIFactory.ts` - 工厂方法扩展

## 测试建议

1. 测试每个提供商的配置保存
2. 验证API调用是否正常
3. 检查错误处理是否友好
4. 确认不同提供商的分析质量

## 未来扩展

可以轻松添加更多提供商：
- 百川智能
- MiniMax
- 讯飞星火
- 腾讯混元
- 等等

只需：
1. 在`ChinaProviders.ts`添加新的Provider类
2. 在类型定义中添加provider名称
3. 在`AIFactory`添加case分支
4. 在UI添加按钮
