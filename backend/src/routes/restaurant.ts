import { Router } from 'express';
import { getAllRestaurants, getRestaurantById, getMenuByRestaurantId } from '../services/restaurantService';
import { success, error, serverError, ErrorCode } from '../utils/response';

const router = Router();

// 获取餐厅列表
router.get('/', async (req, res) => {
  try {
    const restaurants = await getAllRestaurants();
    success(res, restaurants);
  } catch (err) {
    serverError(res, err as Error, '获取餐厅列表');
  }
});

// 获取餐厅详情
router.get('/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return error(res, ErrorCode.PARAM_ERROR, '无效的餐厅ID');
    }
    
    const restaurant = await getRestaurantById(id);
    if (!restaurant) {
      return error(res, ErrorCode.RESTAURANT_NOT_FOUND);
    }
    
    success(res, restaurant);
  } catch (err) {
    serverError(res, err as Error, '获取餐厅详情');
  }
});

// 获取餐厅菜单
router.get('/:id/menu', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return error(res, ErrorCode.PARAM_ERROR, '无效的餐厅ID');
    }
    
    const menu = await getMenuByRestaurantId(id);
    success(res, menu);
  } catch (err) {
    serverError(res, err as Error, '获取餐厅菜单');
  }
});

export default router;
