# node:20-alpine 官方镜像支持 ARM64/AMD64 多架构
FROM node:20-alpine AS builder

WORKDIR /app

# 复制依赖文件
COPY package*.json ./
COPY tsconfig.json ./

# 安装依赖
RUN npm install

# 复制源码
COPY src ./src

# 编译 TypeScript
RUN npm run build

# 生产阶段
FROM node:20-alpine

WORKDIR /app

# 复制依赖
COPY package*.json ./
RUN npm install --omit=dev

# 从构建阶段复制编译结果
COPY --from=builder /app/dist ./dist

RUN mkdir -p logs

EXPOSE 3000

CMD ["node", "dist/index.js"]
