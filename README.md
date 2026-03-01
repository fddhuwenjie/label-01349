# 情侣点菜小程序 💕

一款专为情侣设计的门店点餐小程序，让每一餐都充满爱意。

---

## How to Run

### 方式一：Docker Compose 一键启动（推荐）

> 仅需安装 [Docker Desktop](https://www.docker.com/products/docker-desktop/)，支持 Windows / macOS (Intel & Apple Silicon) / Linux。

```bash
# 1. 克隆项目
git clone <repository-url>
cd 1349

# 2. 一键启动后端 + 数据库（首次构建约 1-2 分钟）
docker compose up --build -d

# 3. 验证服务就绪（数据库初始化需 30-60 秒，看到 "ok" 即成功）
curl http://localhost:3001/api/health
# 预期返回: {"code":0,"message":"情侣点菜服务运行中","data":{"status":"ok","db":true}}
```

启动完成后：
- 后端 API：http://localhost:3001
- 数据库：localhost:3307

### 方式二：打开小程序（与后端联调）

1. 下载 [微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)
2. 打开项目中的 `frontend-mp` 目录
3. AppID：项目默认为空，首次打开时选择「测试号」即可
4. 勾选「详情 → 本地设置 → **不校验合法域名**、web-view（业务域名）、TLS 版本以及 HTTPS 证书」
5. 小程序默认连接 `http://localhost:3001`，与 Docker 映射端口一致，**无需修改任何配置文件**

> 以上两步即可在任何电脑上完成后端启动 + 小程序联调测试。

#### 端口冲突解决

如果默认端口被占用，可通过环境变量修改后端端口：

```bash
BACKEND_PORT=3002 docker compose up --build -d
```

小程序端**无需修改任何文件**，在微信开发者工具 Console 中执行一行命令即可切换：

```javascript
wx.setStorageSync('API_BASE_OVERRIDE', 'http://localhost:3002')
```

> 此覆盖保存在本地存储中，重启开发者工具后仍生效。清除：`wx.removeStorageSync('API_BASE_OVERRIDE')`

### 方式三：本地开发（不用 Docker）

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
PORT=3001 npm run dev  # 监听 3001 端口，与小程序默认配置一致
```

3. **打开小程序**：同上方「方式二」步骤，无需额外配置

---

## Services

| 服务 | 宿主机端口 | 容器内端口 | 说明 |
|------|-----------|-----------|------|
| backend | 3001 | 3000 | Node.js + Express + TypeScript 后端 API |
| mysql | 3307 | 3306 | MariaDB 10.11 数据库 |
| frontend-mp | - | - | 微信小程序（需微信开发者工具打开，非容器化） |

> 小程序和浏览器访问后端使用**宿主机端口**（`http://localhost:3001`）；容器间通信使用**容器内端口**（backend 容器内监听 3000，由 Docker 映射为宿主机 3001）。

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

登录方式：输入任意手机号即可登录（新手机号自动注册），或点击"使用测试账号登录"快速体验。

---

## 测试步骤

### 1. 启动服务

参见上方「How to Run - 方式一」，执行 `docker compose up --build -d` 后等待 `curl http://localhost:3001/api/health` 返回 `"code":0` 即表示后端就绪。

### 2. 验证后端 API

```bash
# 健康检查（应返回 code:0）
curl http://localhost:3001/api/health

# 获取餐厅列表
curl http://localhost:3001/api/restaurants

# 获取指定餐厅菜单
curl http://localhost:3001/api/restaurants/1/menu

# 运行冒烟测试脚本（可选）
cd backend && npm run test:api
```

### 3. 小程序测试流程

1. **打开微信开发者工具**，导入 `frontend-mp` 目录（参见「方式二」的 4 个步骤）

2. **登录/注册测试**
   - 首次打开进入登录页
   - 输入任意手机号（新号码自动注册，系统随机分配昵称和头像）
   - 点击「获取验证码」，页面提示 4 位模拟验证码并启动 60 秒倒计时
   - 输入验证码后点击「登录 / 注册」
   - 新用户提示「注册成功，欢迎使用」，老用户提示「登录成功」
   - 或点击「使用测试账号登录」跳过验证码快速登录（使用预置测试账号）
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

8. **情侣绑定测试**
   - 在个人中心查看「情侣关系」卡片
   - 已绑定用户（测试账号）：显示双方头像和昵称
   - 未绑定用户：点击「生成邀请码」获取专属邀请码
   - 另一位用户：点击「输入邀请码绑定」输入对方邀请码完成绑定
   - 绑定成功后双方共享订单和消费统计

9. **云购物车 & 协同点单测试**
   - 情侣双方各自登录，进入同一餐厅、选择同一桌号
   - 一方添加菜品后，另一方约 3 秒内即可看到购物车更新
   - 页面顶部出现提示气泡「💕 小明 加了 菲力牛排」
   - 购物车弹窗和结算页中每道菜旁显示「点菜人」标签
   - 只能修改自己加的菜品数量，对方的菜品不可增减
   - 双方确认后由任意一方点击「去结算 → 提交订单」，合并下单
   - 下单成功后云购物车自动清空

---

## 题目内容
这是一个微信小程序，你帮我写一个情侣之间的点菜小程序
**情侣点菜小程序** - 一款专为情侣设计的门店点餐应用

### 核心功能

| 功能 | 说明 |
|------|------|
| 餐厅浏览 | 首页展示餐厅列表，显示名称、评分、封面图 |
| 桌号选择 | 进入餐厅后先选择桌号，模拟门店就餐场景 |
| 菜品点餐 | 按分类浏览菜品，支持辣/热销标识，加购动画反馈 |
| 购物车 | 实时显示已选数量和金额，支持增减菜品 |
| 订单备注 | 提交订单时可添加口味备注（如少辣、不要葱） |
| 情侣绑定 | 通过邀请码绑定情侣关系，共享订单和消费统计 |
| 云购物车 | 购物车数据存储在服务端，情侣双方实时共享，TA 加的菜你立刻看到 |
| 协同点单 | 情侣双方各自选购菜品，合并为一个订单提交 |
| 订单管理 | 查看历史订单、订单状态、菜品明细 |
| 个人中心 | 统计数据、邀请码分享、情侣绑定管理 |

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
| 认证 | JWT（jsonwebtoken） |
| 数据库 | MariaDB / MySQL |
| 小程序 | 微信原生（WXML、WXSS、JS） |
| 部署 | Docker + Docker Compose |

### API 接口

| 接口 | 方法 | 说明 |
|------|------|------|
| `/api/restaurants` | GET | 获取餐厅列表 |
| `/api/restaurants/:id` | GET | 获取餐厅详情 |
| `/api/restaurants/:id/menu` | GET | 获取餐厅菜单 |
| `/api/user/sendCode` | POST | 发送验证码（模拟模式返回验证码，公开） |
| `/api/user/login` | POST | 手机号+验证码登录/自动注册，返回 JWT Token |
| `/api/user/quickLogin` | POST | 测试账号快速登录（跳过验证码，公开） |
| `/api/user/couple/generateCode` | POST | 生成邀请码（需 Token） |
| `/api/user/couple/bindByCode` | POST | 通过邀请码绑定情侣（需 Token） |
| `/api/user/couple/info` | GET | 获取情侣关系信息（需 Token） |
| `/api/orders` | GET | 获取订单列表（需 Token，自动识别情侣） |
| `/api/orders` | POST | 创建订单（需 Token） |
| `/api/orders/:id/items` | GET | 获取订单明细（需 Token） |
| `/api/cart` | GET | 获取云购物车（需 Token，query: restaurant_id） |
| `/api/cart/add` | POST | 加入购物车（需 Token） |
| `/api/cart/update` | POST | 更新购物车数量（需 Token） |
| `/api/cart/remove` | POST | 移除购物车项（需 Token） |
| `/api/cart/clear` | POST | 清空购物车（需 Token） |
| `/api/health` | GET | 健康检查（公开） |

---

## 项目结构

```
├── backend/                 # 后端服务
│   ├── src/
│   │   ├── index.ts        # Express 主入口
│   │   ├── config/         # 数据库配置
│   │   ├── routes/         # API 路由
│   │   ├── services/       # 业务逻辑
│   │   ├── middleware/      # JWT 认证 + 输入校验中间件
│   │   └── utils/          # 日志、响应工具
│   ├── scripts/
│   │   └── test-api.js     # API 健康检查 / 冒烟测试脚本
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
│   ├── config.js           # 小程序配置（API地址、环境、测试账号）
│   ├── app.js              # 小程序入口
│   ├── app.json            # 全局配置
│   └── app.wxss            # 全局样式
│
├── docker-compose.yml      # Docker 编排配置
├── .gitignore
└── README.md
```

---

## API 文档

详细的 API 接口文档请参阅：[docs/API.md](docs/API.md)

包含所有接口的请求参数、响应格式、错误码说明。

---

## 单元测试

项目包含完整的单元测试，使用 Jest 测试框架。

### 运行测试

```bash
cd backend

# 运行所有测试
npm test

# 运行测试并查看覆盖率报告
npm run test:coverage
```

### 测试覆盖率

当前测试覆盖率约 **80%**，核心业务模块覆盖情况：

| 模块 | 覆盖率 |
|------|--------|
| orderService | 100% |
| restaurantService | 100% |
| cartService | 100% |
| userService | 74% |

测试文件位于 `backend/src/services/__tests__/` 目录。

---

## Mock 功能声明

本项目作为演示交付，以下功能采用 **模拟实现（Mock）**，已预留真实接入方案：

| 功能 | 当前实现 | 真实方案 | 配置项 |
|------|----------|----------|--------|
| **支付** | 弹窗确认模拟支付，不产生真实扣款 | 微信支付 API（已预留参数结构） | `config.js: paymentMode` / `docker-compose.yml: PAYMENT_MODE` |
| **短信验证码** | 后端生成 4 位验证码，通过日志输出 + 前端 Toast 展示（不发送真实短信） | 对接阿里云/腾讯云短信 SDK | 后端 `smsService` 预留扩展点 |
| **微信登录** | 「使用测试账号登录」按钮直接使用预置手机号 | 微信手机号快速验证组件 | `config.js: loginMode` |

> 所有 Mock 逻辑均通过配置项控制，切换到生产环境时只需修改对应配置并实现真实 SDK 调用，无需重构代码结构。详见下方「支付功能说明」和「登录功能说明」章节。

---

## 生产部署配置

项目所有敏感配置和环境差异均已提取为配置项，生产部署只需两步：

### 1. 后端环境变量

复制 `.env.example` 为 `.env`，修改实际值后启动：

```bash
cp .env.example .env
# 编辑 .env 填写真实密码、JWT 密钥等
docker compose up --build -d
```

| 配置项 | 说明 | 默认值 | 生产环境要求 |
|--------|------|--------|-------------|
| `MYSQL_PASSWORD` | 数据库密码 | `couple123` | **必须修改为强密码** |
| `MYSQL_ROOT_PASSWORD` | 数据库 root 密码 | `root123456` | **必须修改** |
| `JWT_SECRET` | JWT 签名密钥 | 开发默认值 | **必须设置 ≥32 位随机字符串** |
| `JWT_EXPIRES_IN` | Token 过期时间 | `7d` | 可选，支持 `1h`/`30m`/`7d` |
| `PAYMENT_MODE` | 支付模式 | `mock` | 生产改为 `production` |
| `NODE_ENV` | 运行环境 | `development` | 生产必须改为 `production` |
| `LOG_LEVEL` | 日志级别 | `info` | 可选，支持 `debug`/`info`/`warn`/`error` |

> 生产环境下（`NODE_ENV=production`），若 `MYSQL_PASSWORD`、`JWT_SECRET` 等关键环境变量未设置，**服务将拒绝启动**并抛出明确的错误提示。

### 2. 小程序配置

修改 `frontend-mp/config.js`：

```javascript
const ENV = 'production'  // 改为 production
```

这一行会自动切换 `apiBase` 为 HTTPS 域名、`paymentMode` 为 `production`、禁用 Mock 测试账号。同时需要：

- 在 `project.config.json` 中填入真实的微信小程序 AppID
- 在 `config.js` 的 `envConfig.production.apiBase` 中填入后端 HTTPS 域名

---

## 工程实践

### 事务控制

订单创建（`orderService.createOrder`）使用数据库事务保证数据一致性：

```
pool.getConnection() → beginTransaction() → 批量查询菜品价格 → 插入订单 → 批量插入明细 → commit()
```

任何环节失败自动 `rollback()`，不会出现"有主订单但缺明细"的脏数据。

### 查询性能优化

- 订单创建时，菜品价格通过 `WHERE id IN (...)` **一次批量查出**（而非循环中逐条查询），消除 N+1 问题
- 订单明细通过单条 `INSERT ... VALUES (...), (...), ...` **批量写入**，减少数据库交互次数
- 10 道菜的订单从 12+ 次数据库交互降至 **3 次**（查价格、插订单、插明细）

### 用户头像

用户头像采用 **前端 CSS 渲染**（昵称首字 + 渐变背景），不依赖任何外部头像服务。数据库 `avatar` 字段保留用于未来支持用户自定义上传头像，当前值为空字符串，无外网环境不会出现裂图。

### 并发控制

云购物车更新采用**乐观锁**机制：前端携带 `expected_updated_at` 时间戳，后端 `UPDATE ... WHERE updated_at = ?` 比对后写入；冲突时以最新请求为准并记录日志。

---

## 注意事项

1. **AppID 配置**：项目 `project.config.json` 中 AppID 默认为空，首次导入时选择「测试号」或填入自己的 AppID；生产上线前必须填入已认证的 AppID
2. **域名校验**：本地开发需在微信开发者工具中勾选「详情 → 本地设置 → 不校验合法域名」
3. **真机调试**：真机调试需在微信公众平台配置 request 合法域名，或开启调试模式
4. **图片加载**：菜品图片使用 Unsplash 外链；前端已全局配置 CSS 背景 fallback + `binderror` 处理，弱网/无网环境下图片区域显示柔和占位背景，不会裂图或留白
5. **数据持久化**：Docker 使用 volume 存储数据库，`docker compose down -v` 会清空数据
6. **JWT 认证**：登录后服务端返回 JWT Token，前端自动在后续请求中携带 `Authorization: Bearer <token>` 头；Token 有效期可通过 `JWT_EXPIRES_IN` 配置
7. **环境隔离**：`frontend-mp/config.js` 中 `ENV` 控制环境，`production` 模式下不会回退到 Mock 测试数据，不暴露测试账号
8. **日志系统**：后端使用 winston 日志库，生产环境自动写入 `logs/error.log` 和 `logs/combined.log`（10MB 轮转），日志级别通过 `LOG_LEVEL` 环境变量控制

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

修改 `frontend-mp/config.js`：

```javascript
module.exports = {
  apiBase: 'https://你的后端域名',
  paymentMode: 'production',  // 改为 production
  ...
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

### ⚠️ 当前为模拟验证码 + 自动注册模式

本项目登录流程包含**完整的验证码校验链路**（前端发送 → 后端生成/存储 → 登录时后端校验），但验证码通过**后端日志输出 + 前端 Toast 展示**而非真实短信发送。这是为了在不依赖第三方短信服务的前提下，完整体现认证流程。

- 输入手机号 → 点击「获取验证码」→ 后端生成 4 位验证码（5 分钟有效）
- 验证码在后端日志中打印，同时前端 Toast 展示以方便测试
- 输入验证码后点击「登录 / 注册」→ 后端校验验证码 → 通过后签发 JWT Token
- 新手机号自动注册用户（随机昵称 + 头像）
- 点击「使用测试账号登录」可跳过验证码，使用预置测试账号快速登录

### 切换到真实微信登录

如需接入真实微信手机号登录，请按以下步骤配置：

#### 1. 前置条件

- 已注册微信小程序并完成认证（个人小程序无法使用手机号快速验证）
- 小程序已开通「获取手机号」能力

#### 2. 修改小程序配置

修改 `frontend-mp/config.js`：

```javascript
module.exports = {
  apiBase: 'https://你的后端域名',
  loginMode: 'production',  // 改为 production
  ...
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
