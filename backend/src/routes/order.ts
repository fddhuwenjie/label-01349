import { Router, Request, Response } from 'express';
import crypto from 'crypto';
import { createOrder, getOrdersByCoupleId, getOrderById, getOrderItems } from '../services/orderService';
import { success, error, serverError, ErrorCode } from '../utils/response';
import { generateNonce } from '../utils/crypto';
import { validateIdParam } from '../middleware/validate';
import { logger } from '../utils/logger';
import { authWithCouple } from '../middleware/auth';
import { body } from 'express-validator';
import { handleValidation } from '../middleware/validate';

const router = Router();

router.use(authWithCouple);

const PAYMENT_MODE = process.env.PAYMENT_MODE || 'mock';
const WECHAT_PAY_CONFIG = {
  appId: process.env.WECHAT_APP_ID || '',
  mchId: process.env.WECHAT_MCH_ID || '',
  apiKey: process.env.WECHAT_API_KEY || '',
  notifyUrl: process.env.WECHAT_NOTIFY_URL || '',
};

const validateCreateOrderBody = [
  body('restaurant_id')
    .notEmpty().withMessage('缺少restaurant_id')
    .isInt({ min: 1 }).withMessage('restaurant_id必须为正整数'),
  body('items')
    .isArray({ min: 1 }).withMessage('菜品列表不能为空'),
  body('items.*.dish_id')
    .isInt({ min: 1 }).withMessage('菜品ID必须为正整数'),
  body('items.*.quantity')
    .isInt({ min: 1 }).withMessage('菜品数量必须为正整数'),
  body('items.*.user_id')
    .isInt({ min: 1 }).withMessage('用户ID必须为正整数'),
  body('table_number')
    .optional()
    .isString().withMessage('桌号必须为字符串')
    .isLength({ max: 10 }).withMessage('桌号长度不能超过10'),
  body('note')
    .optional()
    .isString().withMessage('备注必须为字符串')
    .isLength({ max: 500 }).withMessage('备注长度不能超过500'),
  handleValidation,
];

router.post('/', validateCreateOrderBody, async (req: Request, res: Response) => {
  try {
    // 允许未绑定情侣时使用用户ID作为临时订单标识
    const coupleId = req.auth!.coupleId;
    const userId = req.auth!.userId;
    const { restaurant_id, items, note, table_number } = req.body;
    // 未绑定情侣时使用用户ID
    const finalCoupleId = coupleId || userId;
    const result = await createOrder(finalCoupleId, restaurant_id, items, note, table_number);
    logger.info('ORDER', '订单创建成功', { orderId: result.id, coupleId: finalCoupleId, restaurantId: restaurant_id, itemCount: items.length });
    success(res, result, '下单成功');
  } catch (err) {
    serverError(res, err as Error, '创建订单');
  }
});

router.get('/', async (req: Request, res: Response) => {
  try {
    // 允许未绑定情侣时查看自己的订单
    const coupleId = req.auth!.coupleId;
    const userId = req.auth!.userId;
    const orders = coupleId 
      ? await getOrdersByCoupleId(coupleId)
      : await getOrdersByCoupleId(userId); // 未绑定时使用用户ID查询
    success(res, orders);
  } catch (err) {
    serverError(res, err as Error, '获取订单列表');
  }
});

router.get('/:id/items', validateIdParam, async (req: Request, res: Response) => {
  try {
    const orderId = parseInt(req.params.id, 10);
    const coupleId = req.auth!.coupleId;
    const order = await getOrderById(orderId);
    if (!order) return error(res, ErrorCode.ORDER_NOT_FOUND);
    if (order.couple_id !== coupleId) {
      logger.warn('AUTH', '越权访问订单明细', { orderId, reqCoupleId: coupleId, ownerCoupleId: order.couple_id });
      return error(res, ErrorCode.ORDER_NOT_FOUND, '订单不存在');
    }
    const items = await getOrderItems(orderId);
    success(res, items);
  } catch (err) {
    serverError(res, err as Error, '获取订单明细');
  }
});

router.post('/:id/pay', validateIdParam, async (req: Request, res: Response) => {
  try {
    const orderId = parseInt(req.params.id, 10);
    const coupleId = req.auth!.coupleId;
    const order = await getOrderById(orderId);
    if (!order) return error(res, ErrorCode.ORDER_NOT_FOUND);
    if (order.couple_id !== coupleId) {
      logger.warn('AUTH', '越权发起支付', { orderId, reqCoupleId: coupleId, ownerCoupleId: order.couple_id });
      return error(res, ErrorCode.ORDER_NOT_FOUND, '订单不存在');
    }

    if (PAYMENT_MODE === 'mock') {
      logger.info('PAYMENT', '模拟支付', { orderId });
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

      logger.info('PAYMENT', '发起微信支付', { orderId });
      success(res, payParams);
    }
  } catch (err) {
    serverError(res, err as Error, '发起支付');
  }
});

export default router;
