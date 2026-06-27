# 部署指南

## 本地开发部署

### 前置要求
- Node.js >= 18
- npm >= 9

### 步骤

1. **克隆项目**
```bash
git clone <repository-url>
cd 智享
```

2. **安装依赖**
```bash
# 前端
cd frontend
npm install

# 后端
cd ../backend
npm install
```

3. **配置环境变量**
```bash
cd backend
copy .env.example .env
# 编辑 .env 文件
```

4. **启动服务**
```bash
# 终端1 - 后端
cd backend
npm run dev

# 终端2 - 前端
cd frontend
npm run dev
```

5. **访问应用**
打开浏览器访问 http://localhost:3000

---

## Docker部署

### 使用Docker Compose（推荐）

1. **构建并启动**
```bash
docker-compose up -d
```

2. **查看日志**
```bash
docker-compose logs -f
```

3. **停止服务**
```bash
docker-compose down
```

### 手动Docker部署

1. **构建镜像**
```bash
# 前端
cd frontend
docker build -t zhixiang-frontend .

# 后端
cd ../backend
docker build -t zhixiang-backend .
```

2. **运行容器**
```bash
# 后端
docker run -d -p 5000:5000 --name backend zhixiang-backend

# 前端
docker run -d -p 80:80 --name frontend zhixiang-frontend
```

---

## 生产环境部署

### 使用Nginx

1. **构建前端**
```bash
cd frontend
npm run build
```

2. **配置Nginx**
```nginx
server {
    listen 80;
    server_name yourdomain.com;
    root /path/to/frontend/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
    }
}
```

3. **启动后端**
```bash
cd backend
npm run build
npm start
```

### 使用PM2

1. **安装PM2**
```bash
npm install -g pm2
```

2. **启动应用**
```bash
cd backend
pm2 start dist/index.js --name zhixiang-backend
```

3. **设置开机自启**
```bash
pm2 startup
pm2 save
```

---

## 环境变量配置

### 后端环境变量

```env
PORT=5000
NODE_ENV=production
FRONTEND_URL=https://yourdomain.com
```

---

## 故障排除

### 端口被占用
```bash
# Windows
netstat -ano | findstr :3000
taskkill /PID <PID> /F

# Linux/Mac
lsof -ti:3000 | xargs kill
```

### Docker构建失败
```bash
# 清理缓存
docker system prune -a
```

### 依赖安装失败
```bash
# 清理缓存
npm cache clean --force
rm -rf node_modules package-lock.json
npm install
```

---

## 性能优化建议

1. **启用Gzip压缩**（已在nginx.conf配置）
2. **使用CDN加速静态资源**
3. **配置Redis缓存**（可选）
4. **启用HTTP/2**
5. **配置SSL证书**

---

## 监控与日志

### 使用PM2监控
```bash
pm2 monit
```

### 查看日志
```bash
pm2 logs zhixiang-backend
```

### Docker日志
```bash
docker logs -f <container-name>
```
