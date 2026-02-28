# API 接口文档

## 基础信息

- **Base URL**: `http://localhost:3001/api`
- **认证方式**: Bearer Token（在 Header 中添加 `Authorization: Bearer <token>`）
- **响应格式**: JSON

### 通用响应结构

```json
{
  "code": 0,        // 0=成功，非0=失败
  "message": "成功",
  "data": {}        // 业务数据
}
```

### 错误码

| code | 说明 |
|------|------|
| 0 | 成功 |
| 400 | 参数错误 |
| 401 | 未授权/Token过期 |
| 404 | 资源不存在 |
| 500 | 服务器错误 |

---

## 用户模块 `/api/user`

### 发送验证码

```
POST /api/user/sendCode
```

**请求参数**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| phone | string | 是 | 手机号 |

**响应示例**

```json
{
  "code": 0,
  "message": "验证码已发送",
  "data": {
    "mock_code": "1234"  // 仅开发环境返回
  }
}
```

### 登录/注册

```
POST /api/user/login
```

**请求参数**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| phone | string | 是 | 手机号 |
| code | string | 是 | 验证码 |

**响应示例**

```json
{
  "code": 0,
  "message": "登录成功",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIs...",
    "user": {
      "id": 1,
      "nickname": "甜蜜宝贝",
      "avatar": "",
      "phone": "138****0001"
    },
    "couple_id": 1,
    "invite_code": "ABCD1234",
    "has_couple": true,
    "is_new_user": false
  }
}
```

### 快速登录（开发用）

```
POST /api/user/quickLogin
```

**请求参数**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| phone | string | 是 | 手机号 |

### 获取用户资料

```
GET /api/user/profile
```

**需要认证**: 是

**响应示例**

```json
{
  "code": 0,
  "data": {
    "id": 1,
    "nickname": "甜蜜宝贝",
    "avatar": "",
    "phone": "138****0001"
  }
}
```

### 更新用户资料

```
PUT /api/user/profile
```

**需要认证**: 是

**请求参数**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| nickname | string | 否 | 昵称（1-20字符） |
| avatar | string | 否 | 头像URL |

**响应示例**

```json
{
  "code": 0,
  "message": "资料更新成功",
  "data": {
    "id": 1,
    "nickname": "我的爱称",
    "avatar": "https://...",
    "phone": "138****0001"
  }
}
```

### 生成邀请码

```
POST /api/user/couple/generateCode
```

**需要认证**: 是

**响应示例**

```json
{
  "code": 0,
  "message": "邀请码生成成功",
  "data": {
    "invite_code": "ABCD1234",
    "couple_id": 1
  }
}
```

### 绑定情侣

```
POST /api/user/couple/bindByCode
```

**需要认证**: 是

**请求参数**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| code | string | 是 | 邀请码 |

### 获取情侣信息

```
GET /api/user/couple/info
```

**需要认证**: 是（需已绑定情侣）

**响应示例**

```json
{
  "code": 0,
  "data": {
    "id": 1,
    "invite_code": "ABCD1234",
    "status": "active",
    "me": { "id": 1, "nickname": "甜蜜宝贝", "avatar": "" },
    "partner": { "id": 2, "nickname": "小可爱", "avatar": "" }
  }
}
```

---

## 餐厅模块 `/api/restaurants`

### 获取餐厅列表

```
GET /api/restaurants
```

**响应示例**

```json
{
  "code": 0,
  "data": [
    {
      "id": 1,
      "name": "浪漫西餐厅",
      "description": "精致法式料理",
      "address": "市中心广场1号",
      "cover_image": "https://...",
      "rating": 4.8
    }
  ]
}
```

### 获取餐厅详情

```
GET /api/restaurants/:id
```

### 获取餐厅菜单

```
GET /api/restaurants/:id/menu
```

**响应示例**

```json
{
  "code": 0,
  "data": [
    {
      "id": 1,
      "name": "热菜",
      "sort_order": 1,
      "dishes": [
        {
          "id": 1,
          "name": "红酒牛排",
          "description": "澳洲进口牛肉",
          "price": 168.00,
          "image": "https://..."
        }
      ]
    }
  ]
}
```

---

## 购物车模块 `/api/cart`

### 获取购物车

```
GET /api/cart?restaurant_id=1
```

**需要认证**: 是（需已绑定情侣）

**响应示例**

```json
{
  "code": 0,
  "data": [
    {
      "dish_id": 1,
      "dish_name": "红酒牛排",
      "dish_price": 168.00,
      "dish_image": "https://...",
      "quantity": 2,
      "user_id": 1,
      "user_nickname": "甜蜜宝贝",
      "updated_at": "2024-01-01 12:00:00"
    }
  ]
}
```

### 添加到购物车

```
POST /api/cart/add
```

**请求参数**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| restaurant_id | number | 是 | 餐厅ID |
| dish_id | number | 是 | 菜品ID |
| quantity | number | 是 | 数量 |

### 更新购物车数量

```
POST /api/cart/update
```

**请求参数**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| restaurant_id | number | 是 | 餐厅ID |
| dish_id | number | 是 | 菜品ID |
| quantity | number | 是 | 新数量（0则删除） |
| expected_updated_at | string | 否 | 乐观锁时间戳 |

### 清空购物车

```
POST /api/cart/clear
```

**请求参数**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| restaurant_id | number | 是 | 餐厅ID |

---

## 订单模块 `/api/orders`

### 创建订单

```
POST /api/orders
```

**需要认证**: 是（需已绑定情侣）

**请求参数**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| restaurant_id | number | 是 | 餐厅ID |
| table_number | string | 否 | 桌号 |
| note | string | 否 | 备注 |
| items | array | 是 | 菜品列表 |

**items 结构**

```json
[
  { "dish_id": 1, "user_id": 1, "quantity": 2 }
]
```

**响应示例**

```json
{
  "code": 0,
  "data": {
    "id": 100,
    "total_amount": 336.00
  }
}
```

### 获取订单列表

```
GET /api/orders
```

**需要认证**: 是（需已绑定情侣）

### 获取订单详情

```
GET /api/orders/:id/items
```

---

## 测试

运行单元测试：

```bash
cd backend
npm test
```

运行测试并查看覆盖率：

```bash
npm run test:coverage
```

当前测试覆盖率：约 80%
