# 情侣点菜小程序 💕

一款专为情侣设计的门店点餐小程序，让每一餐都充满爱意。

---

## How to Run

### 方式一：Docker Compose 一键启动（推荐）

```bash
# 1. 克隆项目
git clone <repository-url>
cd 1349

# 2. 启动服务
docker-compose up --build -d

# 3. 等待服务启动完成（约 1-2 分钟）
docker ps  # 查看容器状态，确保 mysql 和 backend 都是 Up 状态
```

启动完成后：
- 后端 API：http://localhost:3001
- 数据库：localhost:3307

### 方式二：本地开发

1. **启动 MySQL**

   需本地安装 MySQL 8.0 或 MariaDB 10.11+，创建数据库并初始化：
   ```bash
   mysql -u root -p
   CREATE DATABASE couple_order CHARACTER SET utf8mb4;
   USE couple_order;
   SOURCE backend/init.sql;
   ```

2. **启动后端**

   ```bash
   cd backend
   npm install
   npm run dev
   ```

3. **微信小程序**

   - 下载 [微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)
   - 打开 `frontend-mp` 目录
   - AppID 配置：项目默认 AppID 为空，首次打开时选择「测试号」即可
   - 修改 `app.js` 中的 `apiBase` 为你的后端地址
   - **重要**：在微信开发者工具中勾选「不校验合法域名、web-view（业务域名）、TLS 版本以及 HTTPS 证书」

---

## Services

| 服务 | 端口 | 说明 |
|------|------|------|
| backend | 3001 | Node.js + Express + TypeScript 后端 API |
| mysql | 3307 | MariaDB 10.11 数据库 |
| frontend-mp | - | 微信小程序（需微信开发者工具打开） |

---

## 测试账号

系统已预置模拟数据，可直接使用：

| 类型 | 数据 |
|------|------|
| 情侣邀请码 | `LOVE2024`、`SWEET99` |
| 餐厅 | 浪漫西餐厅、日式居酒屋、川味小厨 |
| 菜品 | 每家餐厅 10+ 道菜品，含分类 |

---

## 测试步骤

### 1. 启动服务

```bash
# 确保 Docker 已启动
docker-compose up --build -d

# 检查服务状态
docker ps
# 应看到 couple-order-mysql 和 couple-order-backend 都是 Up 状态
```

### 2. 验证后端 API

```bash
# 获取餐厅列表
curl http://localhost:3001/api/restaurants

# 获取指定餐厅菜单
curl http://localhost:3001/api/restaurants/1/menu

# 预期返回 JSON 格式数据，code: 0 表示成功
```

### 3. 小程序测试流程

1. **打开微信开发者工具**，导入 `frontend-mp` 目录

2. **首页测试**
   - 查看餐厅列表是否正常显示
   - 图片、名称、评分是否正确

3. **点餐流程测试**
   - 点击任意餐厅进入
   - 选择桌号（如 A1）
   - 点击「开始点餐」
   - 浏览菜单，点击「+」添加菜品
   - 查看底部购物车数量和金额变化
   - 点击购物车图标，查看已选菜品弹窗
   - 点击「去结算」进入确认订单页

4. **订单提交测试**
   - 在确认订单页检查：餐厅名称、桌号、菜品列表
   - 输入备注（如：少辣）
   - 点击「提交订单」
   - 应显示下单成功提示并跳转订单页

5. **订单页测试**
   - 查看订单列表是否显示刚提交的订单
   - 检查订单状态、金额、时间

6. **个人中心测试**
   - 查看历史订单数量、累计消费
   - 点击「我的订单」跳转订单页
   - 复制邀请码功能

---

## 题目内容
这是一个微信小程序，你帮我写一个情侣之间的点菜小程序
**情侣点菜小程序** - 一款专为情侣设计的门店点餐应用

### 核心功能

| 功能 | 说明 |
|------|------|
| 餐厅浏览 | 首页展示餐厅列表，显示名称、评分、封面图 |
| 桌号选择 | 进入餐厅后先选择桌号，模拟门店就餐场景 |
| 菜品点餐 | 按分类浏览菜品，支持辣🌶️/热销🔥标识 |
| 购物车 | 实时显示已选数量和金额，支持增减菜品 |
| 订单备注 | 提交订单时可添加口味备注（如少辣、不要葱） |
| 订单管理 | 查看历史订单、订单状态 |
| 个人中心 | 统计数据、邀请码分享 |

### UI 设计

参考 Dribbble、Behance 情侣类 App 设计风格：

- **主题色**：柔粉色系（#e91e63、#f48fb1、#ffe8ef）
- **视觉风格**：圆角卡片、渐变背景、柔和阴影
- **情感氛围**：温馨浪漫，适合情侣使用
- **交互体验**：流畅动画、触感反馈

### 技术栈

| 层级 | 技术 |
|------|------|
| 后端 | Node.js + Express + TypeScript |
| 数据库 | MariaDB / MySQL |
| 小程序 | 微信原生（WXML、WXSS、JS） |
| 部署 | Docker + docker-compose |

### API 接口

| 接口 | 方法 | 说明 |
|------|------|------|
| `/api/restaurants` | GET | 获取餐厅列表 |
| `/api/restaurants/:id` | GET | 获取餐厅详情 |
| `/api/restaurants/:id/menu` | GET | 获取餐厅菜单 |
| `/api/orders` | GET | 获取订单列表 |
| `/api/orders` | POST | 创建订单 |
| `/api/stats` | GET | 获取统计数据 |

---

## 项目结构

```
├── backend/                 # 后端服务
│   ├── src/
│   │   └── index.ts        # Express 主入口
│   ├── init.sql            # 数据库初始化脚本
│   ├── Dockerfile          # 后端容器配置
│   ├── package.json
│   └── tsconfig.json
│
├── frontend-mp/            # 微信小程序
│   ├── pages/
│   │   ├── index/          # 首页（餐厅列表）
│   │   ├── restaurant/     # 点餐页（菜单浏览）
│   │   ├── cart/           # 确认订单页
│   │   ├── orders/         # 订单列表页
│   │   └── profile/        # 个人中心页
│   ├── custom-tab-bar/     # 自定义底部导航
│   ├── utils/
│   │   └── api.js          # API 请求封装
│   ├── app.js              # 小程序入口
│   ├── app.json            # 全局配置
│   └── app.wxss            # 全局样式
│
├── docker-compose.yml      # Docker 编排配置
├── .gitignore
└── README.md
```

---

## 注意事项

1. **AppID 配置**：项目 `project.config.json` 中 AppID 为空，首次导入时选择「测试号」或填入自己的 AppID
2. **域名校验**：本地开发需在微信开发者工具中勾选「详情 → 本地设置 → 不校验合法域名」
3. **真机调试**：真机调试需在微信公众平台配置 request 合法域名，或开启调试模式
4. **图片加载**：菜品图片使用 Unsplash 外链，需确保网络通畅
5. **数据持久化**：Docker 使用 volume 存储数据库，`docker-compose down -v` 会清空数据
