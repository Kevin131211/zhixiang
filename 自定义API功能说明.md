# 自定义API功能说明

## 功能概述

新增自定义API功能，允许用户配置任意兼容OpenAI格式的API端点，实现更灵活的AI模型接入。

## 更新内容

### 1. 前端UI更新

#### Settings页面
- 新增"🔧 自定义API"按钮（独立一行，全宽显示）
- 选择自定义API时，显示API端点地址输入框
- 输入框提示："需要兼容OpenAI接口格式的API端点"
- 配置完整性验证：自定义API必须填写端点地址

**布局结构**:
```
┌─────────┬─────────┬─────────┬─────────┐
│ OpenAI  │Anthropic│ Google  │ 智谱AI  │
└─────────┴─────────┴─────────┴─────────┘
┌─────────┬─────────┬─────────┬─────────┐
│  豆包   │通义千问 │DeepSeek │Moonshot │
└─────────┴─────────┴─────────┴─────────┘
┌───────────────────────────────────────┐
│         🔧 自定义API                   │
└───────────────────────────────────────┘

[API端点地址输入框] ← 仅在选择自定义API时显示
```

#### Dashboard页面
- 增加自定义API配置验证
- 如果选择自定义API但未配置端点，显示错误提示

### 2. 后端实现

#### CustomProvider.ts (新文件)
```typescript
export class CustomProvider implements AIProvider {
  name = 'Custom';
  private apiKey: string;
  private model: string;
  private baseURL: string;

  constructor(config: AIConfig) {
    if (!config.customApiUrl) {
      throw new Error('自定义API需要提供API端点地址');
    }
    this.apiKey = config.apiKey;
    this.model = config.model;
    this.baseURL = config.customApiUrl;
  }

  async generateAnalysis(prompt: string): Promise<string> {
    // 调用自定义API端点
    // 使用OpenAI兼容格式
  }
}
```

#### 类型定义更新
- `AIConfig.provider` 新增 `'custom'` 类型
- `AIConfig` 新增可选字段 `customApiUrl?: string`
- 所有相关类型定义同步更新

### 3. 配置存储

**localStorage存储**:
```javascript
localStorage.setItem('ai_provider', 'custom');
localStorage.setItem('ai_api_key', 'your-api-key');
localStorage.setItem('ai_model', 'your-model-name');
localStorage.setItem('custom_api_url', 'https://api.example.com/v1');
localStorage.setItem('github_token', 'ghp_...');
```

## 使用场景

### 1. 私有部署的AI服务
用户可以接入自己部署的AI模型服务：
```
API端点: https://your-server.com/v1
模型名称: your-private-model
```

### 2. 代理服务
通过代理访问AI服务：
```
API端点: https://proxy.example.com/v1
模型名称: gpt-4
```

### 3. 其他兼容OpenAI接口的服务
- LocalAI
- FastChat
- vLLM
- Ollama (通过适配器)
- LM Studio
- 其他开源模型服务

### 4. 企业内部AI服务
```
API端点: https://internal-ai.company.com/api/v1
模型名称: company-model-v2
```

## 接口要求

自定义API必须兼容OpenAI Chat Completions格式：

### 请求格式
```json
POST {baseURL}/chat/completions
Headers:
  Content-Type: application/json
  Authorization: Bearer {apiKey}

Body:
{
  "model": "model-name",
  "messages": [
    {
      "role": "system",
      "content": "系统提示"
    },
    {
      "role": "user",
      "content": "用户消息"
    }
  ],
  "temperature": 0.7,
  "max_tokens": 2000
}
```

### 响应格式
```json
{
  "choices": [
    {
      "message": {
        "role": "assistant",
        "content": "AI生成的回复内容"
      }
    }
  ]
}
```

## 配置示例

### 示例1: 本地Ollama服务
```
提供商: 自定义API
API端点: http://localhost:11434/v1
API密钥: ollama (任意值)
模型名称: llama2
```

### 示例2: LM Studio
```
提供商: 自定义API
API端点: http://localhost:1234/v1
API密钥: lm-studio (任意值)
模型名称: local-model
```

### 示例3: 代理服务
```
提供商: 自定义API
API端点: https://openai-proxy.example.com/v1
API密钥: your-api-key
模型名称: gpt-4
```

### 示例4: 私有云服务
```
提供商: 自定义API
API端点: https://ai.yourcompany.com/api/v1
API密钥: company-api-key-xxx
模型名称: custom-model-v1
```

## 错误处理

### 常见错误

1. **端点地址未填写**
   - 错误: "请先在设置页面配置自定义API地址"
   - 解决: 填写完整的API端点URL

2. **API调用失败**
   - 错误: "自定义API调用失败: [具体错误]"
   - 检查:
     - 端点地址是否正确
     - API密钥是否有效
     - 网络连接是否正常
     - 服务是否在运行

3. **接口格式不兼容**
   - 错误: "分析生成失败"
   - 解决: 确保API响应格式符合OpenAI标准

## 优势

1. **灵活性**: 接入任意兼容服务
2. **隐私性**: 使用私有部署的模型
3. **成本控制**: 使用开源或自建服务
4. **本地化**: 完全离线运行（配合本地模型）
5. **企业适配**: 接入企业内部AI服务

## 安全注意事项

1. **HTTPS**: 生产环境建议使用HTTPS端点
2. **API密钥**: 妥善保管，不要泄露
3. **网络隔离**: 企业内网服务注意访问控制
4. **数据安全**: 敏感数据不要发送到不信任的端点

## 技术细节

### 文件修改清单

**前端**:
- `frontend/src/components/Settings.tsx` - UI和状态管理
- `frontend/src/components/Dashboard.tsx` - 配置验证
- `frontend/src/api/analysis.ts` - 类型定义

**后端**:
- `backend/src/ai/CustomProvider.ts` - 新增自定义API适配器
- `backend/src/ai/AIProvider.ts` - 接口类型扩展
- `backend/src/ai/AIFactory.ts` - 工厂方法扩展

### 核心逻辑

```typescript
// 配置验证
const isConfigComplete = 
  aiProvider && 
  aiApiKey && 
  aiModel && 
  githubToken && 
  (aiProvider !== 'custom' || customApiUrl);

// 自定义API调用
const response = await fetch(`${customApiUrl}/chat/completions`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${apiKey}`,
  },
  body: JSON.stringify({
    model,
    messages: [...],
    temperature: 0.7,
    max_tokens: 2000,
  }),
});
```

## 测试建议

1. **测试本地服务**: 使用Ollama或LM Studio测试
2. **测试代理服务**: 验证代理转发是否正常
3. **测试错误处理**: 故意输入错误配置
4. **测试性能**: 比较不同端点的响应速度

## 未来扩展

1. 支持非OpenAI格式的API（需要自定义适配器）
2. 批量配置多个自定义端点
3. 端点健康检查
4. 自动故障转移
5. 负载均衡配置

## 完成状态

✅ 前端UI实现
✅ 后端适配器实现
✅ 类型定义更新
✅ 配置验证
✅ 错误处理
✅ 文档完善
