import { Router, Request, Response } from 'express';
import { getCart, addToCart, setCartItemQty, removeFromCart, clearCart } from '../services/cartService';
import { success, error, serverError, ErrorCode } from '../utils/response';
import { logger } from '../utils/logger';
import { body, query } from 'express-validator';
import { handleValidation } from '../middleware/validate';
import { authWithCouple } from '../middleware/auth';

const router = Router();

router.use(authWithCouple);

function requireCouple(req: Request, res: Response): number | null {
  const coupleId = req.auth!.coupleId;
  if (!coupleId) {
    error(res, ErrorCode.COUPLE_NOT_FOUND, '请先绑定情侣关系后再使用购物车');
    return null;
  }
  return coupleId;
}

const validateRestaurantQuery = [
  query('restaurant_id').notEmpty().isInt({ min: 1 }).withMessage('restaurant_id必须为正整数'),
  handleValidation,
];

const validateCartDish = [
  body('restaurant_id').notEmpty().isInt({ min: 1 }).withMessage('restaurant_id必须为正整数'),
  body('dish_id').notEmpty().isInt({ min: 1 }).withMessage('dish_id必须为正整数'),
  body('quantity').optional().isInt({ min: 1 }).withMessage('quantity必须为正整数'),
  handleValidation,
];

const validateCartUpdate = [
  body('restaurant_id').notEmpty().isInt({ min: 1 }).withMessage('restaurant_id必须为正整数'),
  body('dish_id').notEmpty().isInt({ min: 1 }).withMessage('dish_id必须为正整数'),
  body('quantity').notEmpty().isInt({ min: 0 }).withMessage('quantity必须为非负整数'),
  body('expected_updated_at').optional().isString().withMessage('expected_updated_at必须为字符串'),
  handleValidation,
];

const validateCartClear = [
  body('restaurant_id').notEmpty().isInt({ min: 1 }).withMessage('restaurant_id必须为正整数'),
  handleValidation,
];

router.get('/', validateRestaurantQuery, async (req: Request, res: Response) => {
  try {
    const coupleId = requireCouple(req, res);
    if (!coupleId) return;
    const restaurantId = parseInt(req.query.restaurant_id as string, 10);
    const items = await getCart(coupleId, restaurantId);
    success(res, items);
  } catch (err) {
    serverError(res, err as Error, '获取购物车');
  }
});

router.post('/add', validateCartDish, async (req: Request, res: Response) => {
  try {
    const coupleId = requireCouple(req, res);
    if (!coupleId) return;
    const userId = req.auth!.userId;
    const { restaurant_id, dish_id, quantity } = req.body;
    await addToCart(coupleId, restaurant_id, userId, dish_id, quantity || 1);
    const items = await getCart(coupleId, restaurant_id);
    logger.info('CART', '加入购物车', { coupleId, dishId: dish_id, userId });
    success(res, items, '已加入购物车');
  } catch (err) {
    serverError(res, err as Error, '加入购物车');
  }
});

router.post('/update', validateCartUpdate, async (req: Request, res: Response) => {
  try {
    const coupleId = requireCouple(req, res);
    if (!coupleId) return;
    const userId = req.auth!.userId;
    const { restaurant_id, dish_id, quantity, expected_updated_at } = req.body;
    const result = await setCartItemQty(coupleId, restaurant_id, userId, dish_id, quantity, expected_updated_at);
    const items = await getCart(coupleId, restaurant_id);
    if (result.conflict) {
      logger.warn('CART', '购物车并发冲突已自动解决', { coupleId, dishId: dish_id, quantity });
    }
    logger.info('CART', '更新购物车', { coupleId, dishId: dish_id, quantity });
    success(res, items);
  } catch (err) {
    serverError(res, err as Error, '更新购物车');
  }
});

router.post('/remove', validateCartDish, async (req: Request, res: Response) => {
  try {
    const coupleId = requireCouple(req, res);
    if (!coupleId) return;
    const userId = req.auth!.userId;
    const { restaurant_id, dish_id } = req.body;
    await removeFromCart(coupleId, restaurant_id, userId, dish_id);
    const items = await getCart(coupleId, restaurant_id);
    logger.info('CART', '移除购物车', { coupleId, dishId: dish_id });
    success(res, items);
  } catch (err) {
    serverError(res, err as Error, '移除购物车');
  }
});

router.post('/clear', validateCartClear, async (req: Request, res: Response) => {
  try {
    const coupleId = requireCouple(req, res);
    if (!coupleId) return;
    const { restaurant_id } = req.body;
    await clearCart(coupleId, restaurant_id);
    logger.info('CART', '清空购物车', { coupleId, restaurantId: restaurant_id });
    success(res, [], '购物车已清空');
  } catch (err) {
    serverError(res, err as Error, '清空购物车');
  }
});

export default router;
