import express from 'express';
import cors from 'cors';
import mysql from 'mysql2/promise';
import crypto from 'crypto';

const app = express();
const PORT = parseInt(process.env.PORT || '3000', 10);

// 支付模式: 'mock' 模拟支付, 'production' 真实微信支付
const PAYMENT_MODE = process.env.PAYMENT_MODE || 'mock';

// 微信支付配置 (生产环境需要配置)
const WECHAT_PAY_CONFIG = {
  appId: process.env.WECHAT_APP_ID || '',
  mchId: process.env.WECHAT_MCH_ID || '',
  apiKey: process.env.WECHAT_API_KEY || '',
  notifyUrl: process.env.WECHAT_NOTIFY_URL || '',
};

// 数据库配置
const dbConfig = {
  host: process.env.MYSQL_HOST || 'localhost',
  port: parseInt(process.env.MYSQL_PORT || '3306'),
  user: process.env.MYSQL_USER || 'couple',
  password: process.env.MYSQL_PASSWORD || 'couple123',
  database: process.env.MYSQL_DATABASE || 'couple_order',
};

// 创建数据库连接池
let pool: mysql.Pool;

async function initDb() {
  try {
    pool = mysql.createPool({
      ...dbConfig,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
    });
    const conn = await pool.getConnection();
    conn.release();
    console.log('✅ 数据库连接成功');
  } catch (error) {
    console.error('❌ 数据库连接失败:', error);
    setTimeout(initDb, 3000);
  }
}

app.use(cors());
app.use(express.json());

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: '情侣点菜服务运行中' });
});

// 用户登录（通过手机号）
app.post('/api/login', async (req, res) => {
  try {
    const { phone } = req.body;
    if (!phone) {
      return res.json({ code: 1, message: '请输入手机号' });
    }
    
    // 查找用户
    const [users] = await pool.execute(
      'SELECT * FROM users WHERE phone = ?',
      [phone]
    );
    const user = (users as any[])[0];
    if (!user) {
      return res.json({ code: 1, message: '用户不存在，请检查手机号' });
    }
    
    // 查找情侣关系
    const [couples] = await pool.execute(
      'SELECT * FROM couples WHERE user1_id = ? OR user2_id = ?',
      [user.id, user.id]
    );
    const couple = (couples as any[])[0];
    if (!couple) {
      return res.json({ code: 1, message: '未绑定情侣关系' });
    }
    
    res.json({
      code: 0,
      data: {
        user: {
          id: user.id,
          nickname: user.nickname,
          avatar: user.avatar,
          phone: user.phone,
        },
        couple_id: couple.id,
        invite_code: couple.invite_code,
      },
      message: '登录成功'
    });
  } catch (error) {
    console.error('登录失败:', error);
    res.status(500).json({ code: 1, message: '服务器错误' });
  }
});

// 管理员登录
app.post('/api/admin/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    const [rows] = await pool.execute(
      'SELECT id, username, nickname FROM admins WHERE username = ? AND password = ?',
      [username, password]
    );
    const admins = rows as any[];
    if (admins.length > 0) {
      res.json({ code: 0, data: admins[0], message: '登录成功' });
    } else {
      res.json({ code: 1, message: '用户名或密码错误' });
    }
  } catch (error) {
    res.status(500).json({ code: 1, message: '服务器错误' });
  }
});

// 获取餐厅列表
app.get('/api/restaurants', async (req, res) => {
  try {
    const [rows] = await pool.execute(
      'SELECT * FROM restaurants ORDER BY rating DESC'
    );
    res.json({ code: 0, data: rows });
  } catch (error) {
    res.status(500).json({ code: 1, message: '获取餐厅列表失败' });
  }
});

// 获取餐厅详情
app.get('/api/restaurants/:id', async (req, res) => {
  try {
    const [rows] = await pool.execute(
      'SELECT * FROM restaurants WHERE id = ?',
      [req.params.id]
    );
    const restaurants = rows as any[];
    if (restaurants.length === 0) {
      return res.status(404).json({ code: 1, message: '餐厅不存在' });
    }
    res.json({ code: 0, data: restaurants[0] });
  } catch (error) {
    res.status(500).json({ code: 1, message: '获取餐厅详情失败' });
  }
});

// 获取餐厅分类和菜品
app.get('/api/restaurants/:id/menu', async (req, res) => {
  try {
    const [categories] = await pool.execute(
      'SELECT * FROM categories WHERE restaurant_id = ? ORDER BY sort_order',
      [req.params.id]
    );
    const cats = categories as any[];
    const menu = [];
    for (const cat of cats) {
      const [dishes] = await pool.execute(
        'SELECT * FROM dishes WHERE category_id = ? ORDER BY sort_order',
        [cat.id]
      );
      menu.push({ ...cat, dishes });
    }
    res.json({ code: 0, data: menu });
  } catch (error) {
    res.status(500).json({ code: 1, message: '获取菜单失败' });
  }
});

// 创建订单
app.post('/api/orders', async (req, res) => {
  try {
    const { couple_id, restaurant_id, items, note, table_number } = req.body;
    let total = 0;
    for (const item of items) {
      const [rows] = await pool.execute(
        'SELECT price FROM dishes WHERE id = ?',
        [item.dish_id]
      );
      const dishes = rows as any[];
      if (dishes.length > 0) {
        total += dishes[0].price * item.quantity;
      }
    }
    const [result] = await pool.execute(
      'INSERT INTO orders (couple_id, restaurant_id, total_amount, note, table_number) VALUES (?, ?, ?, ?, ?)',
      [couple_id, restaurant_id, total, note || '', table_number || '']
    );
    const insertResult = result as any;
    const orderId = insertResult.insertId;
    for (const item of items) {
      const [priceRows] = await pool.execute(
        'SELECT price FROM dishes WHERE id = ?',
        [item.dish_id]
      );
      const priceData = priceRows as any[];
      const price = priceData[0]?.price || 0;
      await pool.execute(
        'INSERT INTO order_items (order_id, dish_id, user_id, quantity, price) VALUES (?, ?, ?, ?, ?)',
        [orderId, item.dish_id, item.user_id, item.quantity, price]
      );
    }
    res.json({ code: 0, data: { id: orderId, total_amount: total }, message: '下单成功' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ code: 1, message: '下单失败' });
  }
});

// 获取订单列表
app.get('/api/orders', async (req, res) => {
  try {
    const couple_id = parseInt(req.query.couple_id as string, 10);
    if (isNaN(couple_id)) {
      return res.json({ code: 1, message: '缺少couple_id参数' });
    }
    const [rows] = await pool.execute(
      `SELECT o.*, r.name as restaurant_name FROM orders o 
       LEFT JOIN restaurants r ON o.restaurant_id = r.id 
       WHERE o.couple_id = ? ORDER BY o.created_at DESC`,
      [couple_id]
    );
    res.json({ code: 0, data: rows });
  } catch (error) {
    console.error('获取订单失败:', error);
    res.status(500).json({ code: 1, message: '获取订单失败' });
  }
});

// 获取订单明细
app.get('/api/orders/:id/items', async (req, res) => {
  try {
    const orderId = parseInt(req.params.id, 10);
    const [rows] = await pool.execute(
      `SELECT oi.*, d.name as dish_name, d.image as dish_image 
       FROM order_items oi 
       LEFT JOIN dishes d ON oi.dish_id = d.id 
       WHERE oi.order_id = ?`,
      [orderId]
    );
    res.json({ code: 0, data: rows });
  } catch (error) {
    console.error('获取订单明细失败:', error);
    res.status(500).json({ code: 1, message: '获取订单明细失败' });
  }
});

// 发起支付
app.post('/api/orders/:id/pay', async (req, res) => {
  try {
    const orderId = parseInt(req.params.id, 10);
    
    // 获取订单信息
    const [orders] = await pool.execute(
      'SELECT * FROM orders WHERE id = ?',
      [orderId]
    );
    const order = (orders as any[])[0];
    if (!order) {
      return res.json({ code: 1, message: '订单不存在' });
    }

    if (PAYMENT_MODE === 'mock') {
      // 模拟支付模式 - 直接返回成功，前端处理模拟支付
      res.json({ code: 0, data: { mock: true }, message: '模拟支付模式' });
    } else {
      // 真实微信支付 - 生成支付参数
      // 注意：这里需要接入微信支付API，以下是参数结构示例
      const nonceStr = crypto.randomBytes(16).toString('hex');
      const timeStamp = Math.floor(Date.now() / 1000).toString();
      const outTradeNo = `ORDER_${orderId}_${Date.now()}`;
      
      // TODO: 调用微信统一下单API获取prepay_id
      // 这里需要使用微信支付SDK或手动实现签名和请求
      // 参考文档: https://pay.weixin.qq.com/wiki/doc/api/wxa/wxa_api.php?chapter=9_1
      
      // 以下是返回给前端的支付参数结构（需要真实的prepay_id）
      const payParams = {
        timeStamp,
        nonceStr,
        package: `prepay_id=PREPAY_ID_HERE`, // 需要替换为真实的prepay_id
        signType: 'MD5',
        paySign: '', // 需要计算签名
      };
      
      // 计算签名 (示例)
      const signStr = `appId=${WECHAT_PAY_CONFIG.appId}&nonceStr=${nonceStr}&package=${payParams.package}&signType=MD5&timeStamp=${timeStamp}&key=${WECHAT_PAY_CONFIG.apiKey}`;
      payParams.paySign = crypto.createHash('md5').update(signStr).digest('hex').toUpperCase();
      
      res.json({ code: 0, data: payParams });
    }
  } catch (error) {
    console.error('发起支付失败:', error);
    res.status(500).json({ code: 1, message: '发起支付失败' });
  }
});

// 微信支付回调通知
app.post('/api/payment/notify', async (req, res) => {
  // TODO: 处理微信支付结果通知
  // 1. 验证签名
  // 2. 更新订单状态
  // 3. 返回成功响应给微信
  res.send('<xml><return_code><![CDATA[SUCCESS]]></return_code></xml>');
});

// 管理后台 - 获取统计
app.get('/api/admin/stats', async (req, res) => {
  try {
    const [restRows] = await pool.execute('SELECT COUNT(*) as count FROM restaurants');
    const [dishRows] = await pool.execute('SELECT COUNT(*) as count FROM dishes');
    const [orderRows] = await pool.execute('SELECT COUNT(*) as count FROM orders');
    const [userRows] = await pool.execute('SELECT COUNT(*) as count FROM users');
    const restCount = (restRows as any[])[0]?.count ?? 0;
    const dishCount = (dishRows as any[])[0]?.count ?? 0;
    const orderCount = (orderRows as any[])[0]?.count ?? 0;
    const userCount = (userRows as any[])[0]?.count ?? 0;
    res.json({
      code: 0,
      data: {
        restaurants: restCount,
        dishes: dishCount,
        orders: orderCount,
        users: userCount,
      },
    });
  } catch (error) {
    res.status(500).json({ code: 1, message: '获取统计失败' });
  }
});

// 管理后台 - 餐厅CRUD
app.get('/api/admin/restaurants', async (req, res) => {
  try {
    const [rows] = await pool.execute('SELECT * FROM restaurants ORDER BY id');
    res.json({ code: 0, data: rows });
  } catch (error) {
    res.status(500).json({ code: 1, message: '获取失败' });
  }
});

app.post('/api/admin/restaurants', async (req, res) => {
  try {
    const { name, description, address, cover_image, rating } = req.body;
    await pool.execute(
      'INSERT INTO restaurants (name, description, address, cover_image, rating) VALUES (?, ?, ?, ?, ?)',
      [name, description || '', address || '', cover_image || '', rating || 5]
    );
    res.json({ code: 0, message: '添加成功' });
  } catch (error) {
    res.status(500).json({ code: 1, message: '添加失败' });
  }
});

// 启动服务
async function start() {
  await initDb();
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`💕 情侣点菜服务已启动: http://0.0.0.0:${PORT}`);
  });
}

start();
