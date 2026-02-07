import express from 'express';
import cors from 'cors';
import mysql from 'mysql2/promise';

const app = express();
const PORT = parseInt(process.env.PORT || '3000', 10);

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
