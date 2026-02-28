import express from 'express';
import cors from 'cors';
import { initDb, isDbReady } from './config/database';
import userRoutes from './routes/user';
import restaurantRoutes from './routes/restaurant';
import orderRoutes from './routes/order';
import cartRoutes from './routes/cart';
import adminRoutes from './routes/admin';
import { requestLogger, logger } from './utils/logger';

const app = express();
const PORT = parseInt(process.env.PORT || '3000', 10);

app.use(cors());
app.use(express.json());
app.use(requestLogger);

// 健康检查（反映数据库就绪状态）
app.get('/api/health', (req, res) => {
  const ready = isDbReady();
  res.status(ready ? 200 : 503).json({
    status: ready ? 'ok' : 'starting',
    message: ready ? '情侣点菜服务运行中' : '数据库连接中，请稍候',
    db: ready,
  });
});

// 路由注册
app.use('/api/user', userRoutes);
app.use('/api/restaurants', restaurantRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/admin', adminRoutes);

// 微信支付回调通知
const PAYMENT_MODE = process.env.PAYMENT_MODE || 'mock';

app.post('/api/payment/notify', express.text({ type: 'text/xml' }), async (req, res) => {
  if (PAYMENT_MODE === 'mock') {
    logger.info('PAYMENT', '收到支付回调（mock 模式，跳过签名校验）');
    return res.send('<xml><return_code><![CDATA[SUCCESS]]></return_code></xml>');
  }

  // 生产模式：签名校验 + 订单状态更新
  try {
    const xmlBody = req.body;
    if (!xmlBody || typeof xmlBody !== 'string') {
      logger.warn('PAYMENT', '支付回调请求体为空');
      return res.send('<xml><return_code><![CDATA[FAIL]]></return_code><return_msg><![CDATA[EMPTY_BODY]]></return_msg></xml>');
    }

    // TODO: 1) 解析 XML 提取 sign 和业务字段
    // TODO: 2) 使用 WECHAT_API_KEY 校验签名（防止伪造回调）
    // TODO: 3) 根据 out_trade_no 查询订单并更新状态为 completed
    // TODO: 4) 幂等处理（重复回调不重复更新）
    logger.warn('PAYMENT', '生产支付回调尚未对接微信支付 SDK，请完成签名校验与订单落库');
    res.send('<xml><return_code><![CDATA[FAIL]]></return_code><return_msg><![CDATA[NOT_IMPLEMENTED]]></return_msg></xml>');
  } catch (err: any) {
    logger.error('PAYMENT', '支付回调处理异常', { error: err.message });
    res.send('<xml><return_code><![CDATA[FAIL]]></return_code><return_msg><![CDATA[INTERNAL_ERROR]]></return_msg></xml>');
  }
});

// 全局错误处理
app.use((err: Error, req: express.Request, res: express.Response, _next: express.NextFunction) => {
  logger.error('UNHANDLED', err.message, { stack: err.stack, url: req.originalUrl });
  res.status(500).json({ code: 5000, message: '服务器内部错误' });
});

// 启动服务：数据库就绪后才监听端口，连接失败则进程退出（Docker 自动重启）
async function start() {
  try {
    await initDb();
  } catch (err: any) {
    logger.error('SERVER', '数据库初始化失败，服务无法启动', { error: err.message });
    process.exit(1);
  }
  app.listen(PORT, '0.0.0.0', () => {
    logger.info('SERVER', `情侣点菜服务已启动: http://0.0.0.0:${PORT}`);
  });
}

start();
