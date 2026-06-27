# 智享 API 文档

## 基础信息

- **Base URL**: `http://localhost:5000/api`
- **Content-Type**: `application/json`
- **速率限制**: 100请求/15分钟

## 健康检查

### GET /health

检查服务器状态

**响应**

```json
{
  "status": "ok",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

## GitHub API

### POST /github/repos

获取用户的GitHub仓库列表

**请求体**

```json
{
  "token": "ghp_xxxxxxxxxxxx"
}
```

**响应**

```json
[
  {
    "id": 123456,
    "name": "repo-name",
    "full_name": "username/repo-name",
    "description": "Repository description",
    "stargazers_count": 100,
    "forks_count": 20,
    "language": "TypeScript"
  }
]
```

## 错误响应

```json
{
  "error": "错误类型",
  "message": "详细错误信息"
}
```
