import { getPool } from '../config/database';
import { logger } from '../utils/logger';

export interface OrderItem {
  dish_id: number;
  user_id: number;
  quantity: number;
}

export interface Order {
  id: number;
  couple_id: number;
  restaurant_id: number;
  table_number: string;
  total_amount: number;
  status: string;
  note: string;
  created_at: string;
  restaurant_name?: string;
}

export async function createOrder(
  coupleId: number,
  restaurantId: number,
  items: OrderItem[],
  note: string,
  tableNumber: string
): Promise<{ id: number; total_amount: number }> {
  const pool = getPool();
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    // 一次性批量查询所有菜品价格，避免 N+1
    const dishIds = items.map(i => i.dish_id);
    const placeholders = dishIds.map(() => '?').join(',');
    const [priceRows] = await conn.execute(
      `SELECT id, price FROM dishes WHERE id IN (${placeholders})`,
      dishIds
    );
    const priceMap = new Map<number, number>();
    for (const row of priceRows as { id: number; price: number }[]) {
      priceMap.set(row.id, Number(row.price));
    }

    let total = 0;
    for (const item of items) {
      const price = priceMap.get(item.dish_id);
      if (price === undefined) {
        throw new Error(`菜品 ${item.dish_id} 不存在`);
      }
      total += price * item.quantity;
    }

    // 插入订单主表
    const [result] = await conn.execute(
      'INSERT INTO orders (couple_id, restaurant_id, total_amount, note, table_number) VALUES (?, ?, ?, ?, ?)',
      [coupleId, restaurantId, total, note || '', tableNumber || '']
    );
    const orderId = (result as any).insertId;

    // 批量插入订单明细（单条 INSERT ... VALUES (...), (...), ...）
    if (items.length > 0) {
      const valPlaceholders = items.map(() => '(?, ?, ?, ?, ?)').join(', ');
      const valParams: any[] = [];
      for (const item of items) {
        valParams.push(orderId, item.dish_id, item.user_id, item.quantity, priceMap.get(item.dish_id));
      }
      await conn.execute(
        `INSERT INTO order_items (order_id, dish_id, user_id, quantity, price) VALUES ${valPlaceholders}`,
        valParams
      );
    }

    await conn.commit();
    logger.info('ORDER', '订单创建成功', { orderId, coupleId, itemCount: items.length, total });
    return { id: orderId, total_amount: total };
  } catch (err: any) {
    await conn.rollback();
    logger.error('ORDER', '订单创建失败，事务已回滚', { error: err.message, coupleId });
    throw err;
  } finally {
    conn.release();
  }
}

export async function getOrdersByCoupleId(coupleId: number): Promise<Order[]> {
  const pool = getPool();
  const [rows] = await pool.execute(
    `SELECT o.*, r.name as restaurant_name FROM orders o 
     LEFT JOIN restaurants r ON o.restaurant_id = r.id 
     WHERE o.couple_id = ? ORDER BY o.created_at DESC`,
    [coupleId]
  );
  return rows as Order[];
}

export async function getOrderById(orderId: number): Promise<Order | null> {
  const pool = getPool();
  const [rows] = await pool.execute('SELECT * FROM orders WHERE id = ?', [orderId]);
  const orders = rows as Order[];
  return orders[0] || null;
}

export async function getOrderItems(orderId: number): Promise<any[]> {
  const pool = getPool();
  const [rows] = await pool.execute(
    `SELECT oi.*, d.name as dish_name, d.image as dish_image, u.nickname as user_nickname
     FROM order_items oi 
     LEFT JOIN dishes d ON oi.dish_id = d.id 
     LEFT JOIN users u ON oi.user_id = u.id
     WHERE oi.order_id = ?`,
    [orderId]
  );
  return rows as any[];
}
