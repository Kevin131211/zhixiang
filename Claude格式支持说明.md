# 自定义API支持Claude格式更新

## 更新内容

### 增强功能

自定义API现在支持两种格式：
1. **OpenAI格式** (Chat Completions API)
2. **Claude格式** (Messages API) ✨ 新增

### 自动识别

系统会根据API端点自动识别格式：
- 包含 `anthropic.com` → Claude格式
- 其他 → OpenAI格式

## Claude格式实现

### API调用差异

**OpenAI格式**:
```typescript
POST /v1/chat/completions
Headers:
  Authorization: Bearer {apiKey}
  Content-Type: application/json

Body:
{
  "model": "model-name",
  "messages": [
    { "role": "system", "content": "..." },
    { "role": "user", "content": "..." }
  ]
}
```

**Claude格式**:
```typescript
POST /v1/messages
Headers:
  x-api-key: {apiKey}
  anthropic-version: 2023-06-01
  Content-Type: application/json

Body:
{
  "model": "model-name",
  "max_tokens": 2000,
  "system": "...",
  "messages": [
    { "role": "user", "content": "..." }
  ]
}
```

### 主要区别

| 特性 | OpenAI格式 | Claude格式 |
|-----|-----------|-----------|
| **认证方式** | `Authorization: Bearer` | `x-api-key` |
| **端点路径** | `/v1/chat/completions` | `/v1/messages` |
| **系统提示** | messages中的system角色 | 独立的system字段 |
| **版本头** | 无 | `anthropic-version` |
| **响应格式** | `choices[0].message.content` | `content[0].text` |

## 配置示例

### Claude官方API
```
提供商: 自定义API
API端点: https://api.anthropic.com
API密钥: sk-ant-xxxxx
模型名称: claude-3-5-sonnet-20241022
```

### Claude兼容服务
```
提供商: 自定义API
API端点: https://claude-proxy.example.com
API密钥: your-key
模型名称: claude-3-opus-20240229
```

### OpenAI格式服务（现有）
```
提供商: 自定义API
API端点: https://api.openai.com/v1
API密钥: sk-xxxxx
模型名称: gpt-4
```

## 实现细节

### CustomProvider.ts更新

```typescript
export class CustomProvider implements AIProvider {
  private apiFormat: 'openai' | 'claude';

  constructor(config: AIConfig) {
    // 自动识别API格式
    this.apiFormat = config.customApiUrl.includes('anthropic.com') 
      ? 'claude' 
      : 'openai';
  }

  async generateAnalysis(prompt: string): Promise<string> {
    if (this.apiFormat === 'claude') {
      return this.callClaudeAPI(prompt);
    } else {
      return this.callOpenAIAPI(prompt);
    }
  }

  private async callClaudeAPI(prompt: string): Promise<string> {
    // Claude Messages API调用
  }

  private async callOpenAIAPI(prompt: string): Promise<string> {
    // OpenAI Chat Completions API调用
  }
}
```

## 支持的场景

### 1. Claude官方API
直接使用Anthropic官方API

### 2. Claude代理服务
通过代理访问Claude API

### 3. 混合部署
同时支持OpenAI和Claude格式的自建服务

### 4. API网关
企业API网关同时提供多种格式

## UI更新

Settings页面提示文字更新为：
```
支持OpenAI格式或Claude格式（自动识别）
OpenAI格式: https://api.example.com/v1
Claude格式: https://api.anthropic.com
```

## 错误处理

错误消息会明确指出使用的格式：
- `OpenAI格式API调用失败: ...`
- `Claude格式API调用失败: ...`

## 优势

1. **原生支持**: 直接使用Claude API，无需转换
2. **自动识别**: 无需手动选择格式
3. **双格式兼容**: 同一个自定义API功能支持两种主流格式
4. **便于调试**: 错误消息明确指出使用的格式

## 兼容性

### Claude模型
- claude-3-5-sonnet-20241022
- claude-3-opus-20240229
- claude-3-sonnet-20240229
- claude-3-haiku-20240307

### OpenAI兼容模型
- gpt-4-turbo-preview
- gpt-4
- gpt-3.5-turbo
- 本地模型（Ollama、LM Studio等）

## 测试建议

1. **Claude官方API测试**
   ```
   端点: https://api.anthropic.com
   密钥: sk-ant-xxxxx
   模型: claude-3-5-sonnet-20241022
   ```

2. **OpenAI API测试**
   ```
   端点: https://api.openai.com/v1
   密钥: sk-xxxxx
   模型: gpt-4
   ```

3. **混合测试**
   - 先测试Claude格式
   - 再测试OpenAI格式
   - 验证自动识别是否正确

## 完成状态

✅ Claude格式API调用实现
✅ OpenAI格式保持兼容
✅ 自动格式识别
✅ UI提示更新
✅ 错误处理优化
✅ 文档完善
