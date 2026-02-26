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

系统已预置测试数据，可直接使用：

| 类型 | 账号 | 手机号 |
|------|------|--------|
| 用户1 | 小明 | 13800138001 |
| 用户2 | 小红 | 13800138002 |
| 用户3 | 阿杰 | 13800138003 |
| 用户4 | 美美 | 13800138004 |

情侣关系：
- 小明 + 小红（邀请码: LOVE2024）
- 阿杰 + 美美（邀请码: SWEET99）

登录方式：输入手机号即可登录，或点击"使用测试账号登录"快速体验。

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

2. **登录测试**
   - 首次打开进入登录页
   - 输入测试手机号（如 13800138001）
   - 或点击「使用测试账号登录」快速登录
   - 登录成功后跳转首页

3. **首页测试**
   - 查看餐厅列表是否正常显示
   - 图片、名称、评分是否正确

4. **点餐流程测试**
   - 点击任意餐厅进入
   - 选择桌号（如 A1）
   - 点击「开始点餐」
   - 浏览菜单，点击「+」添加菜品
   - 查看底部购物车数量和金额变化
   - 点击购物车图标，查看已选菜品弹窗
   - 点击「去结算」进入确认订单页

5. **订单提交测试**
   - 在确认订单页检查：餐厅名称、桌号、菜品列表
   - 输入备注（如：少辣）
   - 点击「提交订单」
   - 弹出模拟支付确认框，点击确认
   - 支付成功后跳转订单页

6. **订单页测试**
   - 查看订单列表是否显示刚提交的订单
   - 订单明细默认展开，显示菜品信息
   - 下拉刷新订单列表

7. **个人中心测试**
   - 查看登录用户昵称
   - 查看历史订单数量、累计消费
   - 点击「我的订单」跳转订单页
   - 复制邀请码功能
   - 点击「退出登录」返回登录页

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

---

## 支付功能说明

### ⚠️ 当前为模拟支付模式

本项目默认使用**模拟支付**，下单时会弹出模拟支付确认框，点击确认即可完成支付流程。这是为了方便开发测试，**不会产生真实扣款**。

### 切换到真实微信支付

如需接入真实微信支付，请按以下步骤配置：

#### 1. 前置条件

- 已注册微信小程序并完成认证
- 已开通微信支付商户号
- 小程序已绑定商户号

#### 2. 配置环境变量

修改 `docker-compose.yml` 中的支付配置：

```yaml
environment:
  # 切换为生产模式
  PAYMENT_MODE: production
  # 填写真实的微信支付配置
  WECHAT_APP_ID: "你的小程序AppID"
  WECHAT_MCH_ID: "你的商户号"
  WECHAT_API_KEY: "你的API密钥"
  WECHAT_NOTIFY_URL: "https://你的域名/api/payment/notify"
```

#### 3. 修改小程序配置

修改 `frontend-mp/app.js`：

```javascript
globalData: {
  apiBase: 'https://你的后端域名',
  paymentMode: 'production',  // 改为 production
}
```

#### 4. 完善后端支付逻辑

当前后端 `/api/orders/:id/pay` 接口已预留微信支付参数结构，生产环境需要：

1. 安装微信支付 SDK 或实现统一下单 API 调用
2. 完善 `/api/payment/notify` 回调处理逻辑
3. 配置 HTTPS 和合法域名

参考文档：[微信支付小程序接入指南](https://pay.weixin.qq.com/wiki/doc/api/wxa/wxa_api.php?chapter=7_3&index=1)

### 支付模式对比

| 模式 | 配置值 | 说明 |
|------|--------|------|
| 模拟支付 | `mock` | 弹窗确认，无真实扣款，适合开发测试 |
| 真实支付 | `production` | 调用微信支付，真实扣款，需完整配置 |

---

## 登录功能说明

### ⚠️ 当前为模拟登录模式

本项目默认使用**模拟登录**，点击「微信一键登录」会自动使用测试账号（13800138001）登录，方便开发测试。

### 切换到真实微信登录

如需接入真实微信手机号登录，请按以下步骤配置：

#### 1. 前置条件

- 已注册微信小程序并完成认证（个人小程序无法使用手机号快速验证）
- 小程序已开通「获取手机号」能力

#### 2. 修改小程序配置

修改 `frontend-mp/app.js`：

```javascript
globalData: {
  apiBase: 'https://你的后端域名',
  loginMode: 'production',  // 改为 production
}
```

#### 3. 后端添加手机号解密接口

需要在后端添加 `/api/wx-phone-login` 接口，用于解密微信返回的手机号：

```typescript
// backend/src/routes/user.ts
router.post('/wx-phone-login', async (req, res) => {
  const { code } = req.body;
  
  // 1. 调用微信接口获取 access_token
  // 2. 使用 access_token + code 调用 phonenumber.getPhoneNumber 接口
  // 3. 获取解密后的手机号
  // 4. 使用手机号查询或创建用户
  // 5. 返回登录信息
});
```

参考文档：[微信小程序获取手机号](https://developers.weixin.qq.com/miniprogram/dev/framework/open-ability/getPhoneNumber.html)

#### 4. 前端 API 添加

在 `frontend-mp/utils/api.js` 中添加：

```javascript
wxPhoneLogin: (code) => request('/api/wx-phone-login', { method: 'POST', data: { code } }),
```

### 登录模式对比

| 模式 | 配置值 | 说明 |
|------|--------|------|
| 模拟登录 | `mock` | 使用测试账号自动登录，适合开发测试 |
| 真实登录 | `production` | 调用微信手机号接口，需完整配置 |
