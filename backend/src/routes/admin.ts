import { Router, Request, Response } from 'express';
import { getPool } from '../config/database';
import { verifyAdmin, getStats } from '../services/adminService';
import { success, error, serverError, ErrorCode } from '../utils/response';
import { validateAdminLogin, validateAddRestaurant } from '../middleware/validate';
import { signAdminToken, adminRequired } from '../middleware/auth';
import { logger } from '../utils/logger';

const router = Router();

router.post('/login', validateAdminLogin, async (req: Request, res: Response) => {
  try {
    const { username, password } = req.body;
    const admin = await verifyAdmin(username, password);
    if (!admin) {
      return error(res, ErrorCode.AUTH_FAILED, '用户名或密码错误');
    }
    const token = signAdminToken(admin.id);
    logger.info('AUTH', `管理员登录成功: ${username}`);
    success(res, { ...admin, token }, '登录成功');
  } catch (err) {
    serverError(res, err as Error, '管理员登录');
  }
});

router.use(adminRequired);

router.get('/stats', async (req: Request, res: Response) => {
  try {
    const stats = await getStats();
    success(res, stats);
  } catch (err) {
    serverError(res, err as Error, '获取统计数据');
  }
});

router.get('/restaurants', async (req: Request, res: Response) => {
  try {
    const pool = getPool();
    const [rows] = await pool.execute('SELECT * FROM restaurants ORDER BY id');
    success(res, rows);
  } catch (err) {
    serverError(res, err as Error, '获取餐厅列表');
  }
});

router.post('/restaurants', validateAddRestaurant, async (req: Request, res: Response) => {
  try {
    const { name, description, address, cover_image, rating } = req.body;
    const pool = getPool();
    await pool.execute(
      'INSERT INTO restaurants (name, description, address, cover_image, rating) VALUES (?, ?, ?, ?, ?)',
      [name, description || '', address || '', cover_image || '', rating || 5]
    );
    logger.info('ADMIN', `添加餐厅: ${name}`, { adminId: req.auth?.userId });
    success(res, null, '添加成功');
  } catch (err) {
    serverError(res, err as Error, '添加餐厅');
  }
});

export default router;
