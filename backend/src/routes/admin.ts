import { Router } from 'express';
import { getPool } from '../config/database';
import { verifyAdmin, getStats } from '../services/adminService';
import { success, error, serverError, ErrorCode } from '../utils/response';

const router = Router();

// 管理员登录
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return error(res, ErrorCode.PARAM_ERROR, '请输入用户名和密码');
    }
    
    const admin = await verifyAdmin(username, password);
    if (!admin) {
      return error(res, ErrorCode.AUTH_FAILED, '用户名或密码错误');
    }
    
    success(res, admin, '登录成功');
  } catch (err) {
    serverError(res, err as Error, '管理员登录');
  }
});

// 获取统计数据
router.get('/stats', async (req, res) => {
  try {
    const stats = await getStats();
    success(res, stats);
  } catch (err) {
    serverError(res, err as Error, '获取统计数据');
  }
});

// 获取餐厅列表
router.get('/restaurants', async (req, res) => {
  try {
    const pool = getPool();
    const [rows] = await pool.execute('SELECT * FROM restaurants ORDER BY id');
    success(res, rows);
  } catch (err) {
    serverError(res, err as Error, '获取餐厅列表');
  }
});

// 添加餐厅
router.post('/restaurants', async (req, res) => {
  try {
    const { name, description, address, cover_image, rating } = req.body;
    if (!name) {
      return error(res, ErrorCode.PARAM_ERROR, '餐厅名称不能为空');
    }
    
    const pool = getPool();
    await pool.execute(
      'INSERT INTO restaurants (name, description, address, cover_image, rating) VALUES (?, ?, ?, ?, ?)',
      [name, description || '', address || '', cover_image || '', rating || 5]
    );
    success(res, null, '添加成功');
  } catch (err) {
    serverError(res, err as Error, '添加餐厅');
  }
});

export default router;
