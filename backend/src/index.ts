import express from 'express';
import cors from 'cors';
import { initDb, isDbReady } from './config/database';
import userRoutes from './routes/user';
import restaurantRoutes from './routes/restaurant';
import orderRoutes from './routes/order';
import cartRoutes from './routes/cart';
import adminRoutes from './routes/admin';
import { requestLogger, logger } from './utils/logger';
import { ErrorCode } from './utils/response';

const app = express();
const PORT = parseInt(process.env.PORT || '3000', 10);

app.use(cors());
app.use(express.json());
app.use(requestLogger);

app.get('/api/health', (req, res) => {
  const ready = isDbReady();
  res.status(ready ? 200 : 503).json({
    code: ready ? ErrorCode.SUCCESS : ErrorCode.DB_NOT_READY,
    message: ready ? '情侣点菜服务运行中' : '数据库连接中，请稍候',
    data: { status: ready ? 'ok' : 'starting', db: ready },
  });
});

app.use('/api/user', userRoutes);
app.use('/api/restaurants', restaurantRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/admin', adminRoutes);

const PAYMENT_MODE = process.env.PAYMENT_MODE || 'mock';

app.post('/api/payment/notify', express.text({ type: 'text/xml' }), async (req, res) => {
  if (PAYMENT_MODE === 'mock') {
    logger.info('PAYMENT', '收到支付回调（mock 模式，跳过签名校验）');
    return res.send('<xml><return_code><![CDATA[SUCCESS]]></return_code></xml>');
  }

  try {
    const xmlBody = req.body;
    if (!xmlBody || typeof xmlBody !== 'string') {
      logger.warn('PAYMENT', '支付回调请求体为空');
      return res.send('<xml><return_code><![CDATA[FAIL]]></return_code><return_msg><![CDATA[EMPTY_BODY]]></return_msg></xml>');
    }

    const wechatApiKey = process.env.WECHAT_API_KEY;
    if (!wechatApiKey) {
      logger.error('PAYMENT', '支付回调到达但 WECHAT_API_KEY 未配置，无法校验签名');
      return res.send('<xml><return_code><![CDATA[FAIL]]></return_code><return_msg><![CDATA[CONFIG_MISSING]]></return_msg></xml>');
    }

    logger.warn('PAYMENT', '生产支付回调链路待对接微信支付 SDK，当前返回 FAIL');
    res.send('<xml><return_code><![CDATA[FAIL]]></return_code><return_msg><![CDATA[SDK_NOT_INTEGRATED]]></return_msg></xml>');
  } catch (err: any) {
    logger.error('PAYMENT', '支付回调处理异常', { error: err.message });
    res.send('<xml><return_code><![CDATA[FAIL]]></return_code><return_msg><![CDATA[INTERNAL_ERROR]]></return_msg></xml>');
  }
});

app.use((err: Error, req: express.Request, res: express.Response, _next: express.NextFunction) => {
  logger.error('UNHANDLED', err.message, { stack: err.stack, url: req.originalUrl });
  res.status(500).json({ code: ErrorCode.SERVER_ERROR, message: '服务器内部错误', data: null });
});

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
