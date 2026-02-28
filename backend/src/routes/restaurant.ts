import { Router, Request, Response } from 'express';
import { getAllRestaurants, getRestaurantById, getMenuByRestaurantId } from '../services/restaurantService';
import { success, error, serverError, ErrorCode } from '../utils/response';
import { validateIdParam } from '../middleware/validate';

const router = Router();

router.get('/', async (req: Request, res: Response) => {
  try {
    const restaurants = await getAllRestaurants();
    success(res, restaurants);
  } catch (err) {
    serverError(res, err as Error, '获取餐厅列表');
  }
});

router.get('/:id', validateIdParam, async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id, 10);
    const restaurant = await getRestaurantById(id);
    if (!restaurant) {
      return error(res, ErrorCode.RESTAURANT_NOT_FOUND);
    }
    success(res, restaurant);
  } catch (err) {
    serverError(res, err as Error, '获取餐厅详情');
  }
});

router.get('/:id/menu', validateIdParam, async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id, 10);
    const menu = await getMenuByRestaurantId(id);
    success(res, menu);
  } catch (err) {
    serverError(res, err as Error, '获取餐厅菜单');
  }
});

export default router;
