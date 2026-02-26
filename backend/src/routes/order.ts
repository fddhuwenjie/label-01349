import { Router } from 'express';
import crypto from 'crypto';
import { createOrder, getOrdersByCoupleId, getOrderById, getOrderItems } from '../services/orderService';
import { success, error, serverError, ErrorCode } from '../utils/response';
import { generateNonce } from '../utils/crypto';

const router = Router();

const PAYMENT_MODE = process.env.PAYMENT_MODE || 'mock';
const WECHAT_PAY_CONFIG = {
  appId: process.env.WECHAT_APP_ID || '',
  mchId: process.env.WECHAT_MCH_ID || '',
  apiKey: process.env.WECHAT_API_KEY || '',
  notifyUrl: process.env.WECHAT_NOTIFY_URL || '',
};

// 创建订单
router.post('/', async (req, res) => {
  try {
    const { couple_id, restaurant_id, items, note, table_number } = req.body;
    
    if (!couple_id || !restaurant_id || !items || !Array.isArray(items) || items.length === 0) {
      return error(res, ErrorCode.PARAM_ERROR, '订单参数不完整');
    }
    
    const result = await createOrder(couple_id, restaurant_id, items, note, table_number);
    success(res, result, '下单成功');
  } catch (err) {
    serverError(res, err as Error, '创建订单');
  }
});

// 获取订单列表
router.get('/', async (req, res) => {
  try {
    const coupleId = parseInt(req.query.couple_id as string, 10);
    if (isNaN(coupleId)) {
      return error(res, ErrorCode.PARAM_ERROR, '缺少couple_id参数');
    }
    
    const orders = await getOrdersByCoupleId(coupleId);
    success(res, orders);
  } catch (err) {
    serverError(res, err as Error, '获取订单列表');
  }
});

// 获取订单明细
router.get('/:id/items', async (req, res) => {
  try {
    const orderId = parseInt(req.params.id, 10);
    if (isNaN(orderId)) {
      return error(res, ErrorCode.PARAM_ERROR, '无效的订单ID');
    }
    
    const items = await getOrderItems(orderId);
    success(res, items);
  } catch (err) {
    serverError(res, err as Error, '获取订单明细');
  }
});

// 发起支付
router.post('/:id/pay', async (req, res) => {
  try {
    const orderId = parseInt(req.params.id, 10);
    if (isNaN(orderId)) {
      return error(res, ErrorCode.PARAM_ERROR, '无效的订单ID');
    }
    
    const order = await getOrderById(orderId);
    if (!order) {
      return error(res, ErrorCode.ORDER_NOT_FOUND);
    }

    if (PAYMENT_MODE === 'mock') {
      success(res, { mock: true }, '模拟支付模式');
    } else {
      const nonceStr = generateNonce();
      const timeStamp = Math.floor(Date.now() / 1000).toString();
      
      const payParams = {
        timeStamp,
        nonceStr,
        package: `prepay_id=PREPAY_ID_HERE`,
        signType: 'MD5',
        paySign: '',
      };
      
      const signStr = `appId=${WECHAT_PAY_CONFIG.appId}&nonceStr=${nonceStr}&package=${payParams.package}&signType=MD5&timeStamp=${timeStamp}&key=${WECHAT_PAY_CONFIG.apiKey}`;
      payParams.paySign = crypto.createHash('md5').update(signStr).digest('hex').toUpperCase();
      
      success(res, payParams);
    }
  } catch (err) {
    serverError(res, err as Error, '发起支付');
  }
});

export default router;
