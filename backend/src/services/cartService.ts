import { getPool } from '../config/database';
import { logger } from '../utils/logger';

export interface CartItem {
  id: number;
  couple_id: number;
  restaurant_id: number;
  user_id: number;
  dish_id: number;
  quantity: number;
  updated_at: string;
  dish_name?: string;
  dish_price?: number;
  dish_image?: string;
  user_nickname?: string;
}

export async function getCart(coupleId: number, restaurantId: number): Promise<CartItem[]> {
  const pool = getPool();
  const [rows] = await pool.execute(
    `SELECT ci.*, d.name AS dish_name, d.price AS dish_price, d.image AS dish_image, u.nickname AS user_nickname
     FROM cart_items ci
     LEFT JOIN dishes d ON ci.dish_id = d.id
     LEFT JOIN users u ON ci.user_id = u.id
     WHERE ci.couple_id = ? AND ci.restaurant_id = ?
     ORDER BY ci.updated_at ASC`,
    [coupleId, restaurantId]
  );
  return rows as CartItem[];
}

export async function addToCart(
  coupleId: number, restaurantId: number, userId: number, dishId: number, quantity: number
): Promise<void> {
  const pool = getPool();
  await pool.execute(
    `INSERT INTO cart_items (couple_id, restaurant_id, user_id, dish_id, quantity)
     VALUES (?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE quantity = quantity + ?, updated_at = NOW()`,
    [coupleId, restaurantId, userId, dishId, quantity, quantity]
  );
}

function toMySQLDatetime(iso: string): string {
  return iso.replace('T', ' ').replace(/\.\d{3}Z$/, '');
}

export async function setCartItemQty(
  coupleId: number, restaurantId: number, userId: number, dishId: number,
  quantity: number, expectedUpdatedAt?: string
): Promise<{ success: boolean; conflict: boolean }> {
  const pool = getPool();
  const dbExpected = expectedUpdatedAt ? toMySQLDatetime(expectedUpdatedAt) : undefined;

  if (quantity <= 0) {
    if (dbExpected) {
      const [result] = await pool.execute(
        'DELETE FROM cart_items WHERE couple_id = ? AND restaurant_id = ? AND user_id = ? AND dish_id = ? AND updated_at = ?',
        [coupleId, restaurantId, userId, dishId, dbExpected]
      );
      const affected = (result as any).affectedRows;
      if (affected === 0) {
        // 可能已被其他人修改或删除，尝试无条件删除
        await pool.execute(
          'DELETE FROM cart_items WHERE couple_id = ? AND restaurant_id = ? AND user_id = ? AND dish_id = ?',
          [coupleId, restaurantId, userId, dishId]
        );
        logger.warn('CART', '乐观锁冲突（删除），已强制执行', { coupleId, dishId, userId });
        return { success: true, conflict: true };
      }
    } else {
      await pool.execute(
        'DELETE FROM cart_items WHERE couple_id = ? AND restaurant_id = ? AND user_id = ? AND dish_id = ?',
        [coupleId, restaurantId, userId, dishId]
      );
    }
    return { success: true, conflict: false };
  }

  if (dbExpected) {
    const [result] = await pool.execute(
      `UPDATE cart_items SET quantity = ?, updated_at = NOW()
       WHERE couple_id = ? AND restaurant_id = ? AND user_id = ? AND dish_id = ? AND updated_at = ?`,
      [quantity, coupleId, restaurantId, userId, dishId, dbExpected]
    );
    const affected = (result as any).affectedRows;
    if (affected === 0) {
      // 冲突：数据已被修改，执行 UPSERT 以最新请求为准
      await pool.execute(
        `INSERT INTO cart_items (couple_id, restaurant_id, user_id, dish_id, quantity)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE quantity = ?, updated_at = NOW()`,
        [coupleId, restaurantId, userId, dishId, quantity, quantity]
      );
      logger.warn('CART', '乐观锁冲突（更新），已使用最新值覆盖', { coupleId, dishId, userId, quantity });
      return { success: true, conflict: true };
    }
    return { success: true, conflict: false };
  }

  await pool.execute(
    `INSERT INTO cart_items (couple_id, restaurant_id, user_id, dish_id, quantity)
     VALUES (?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE quantity = ?, updated_at = NOW()`,
    [coupleId, restaurantId, userId, dishId, quantity, quantity]
  );
  return { success: true, conflict: false };
}

export async function removeFromCart(
  coupleId: number, restaurantId: number, userId: number, dishId: number
): Promise<void> {
  const pool = getPool();
  await pool.execute(
    'DELETE FROM cart_items WHERE couple_id = ? AND restaurant_id = ? AND user_id = ? AND dish_id = ?',
    [coupleId, restaurantId, userId, dishId]
  );
}

export async function clearCart(coupleId: number, restaurantId: number): Promise<void> {
  const pool = getPool();
  await pool.execute(
    'DELETE FROM cart_items WHERE couple_id = ? AND restaurant_id = ?',
    [coupleId, restaurantId]
  );
}
