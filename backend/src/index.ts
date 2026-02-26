import express from 'express';
import cors from 'cors';
import { initDb } from './config/database';
import userRoutes from './routes/user';
import restaurantRoutes from './routes/restaurant';
import orderRoutes from './routes/order';
import adminRoutes from './routes/admin';

const app = express();
const PORT = parseInt(process.env.PORT || '3000', 10);

app.use(cors());
app.use(express.json());

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: '情侣点菜服务运行中' });
});

// 路由注册
app.use('/api', userRoutes);
app.use('/api/restaurants', restaurantRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/admin', adminRoutes);

// 微信支付回调通知
app.post('/api/payment/notify', async (req, res) => {
  // TODO: 处理微信支付结果通知
  res.send('<xml><return_code><![CDATA[SUCCESS]]></return_code></xml>');
});

// 启动服务
async function start() {
  await initDb();
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`💕 情侣点菜服务已启动: http://0.0.0.0:${PORT}`);
  });
}

start();
