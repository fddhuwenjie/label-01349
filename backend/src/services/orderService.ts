import { getPool } from '../config/database';
import { getDishPrice } from './restaurantService';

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
  
  // 计算总价
  let total = 0;
  for (const item of items) {
    const price = await getDishPrice(item.dish_id);
    total += price * item.quantity;
  }
  
  // 创建订单
  const [result] = await pool.execute(
    'INSERT INTO orders (couple_id, restaurant_id, total_amount, note, table_number) VALUES (?, ?, ?, ?, ?)',
    [coupleId, restaurantId, total, note || '', tableNumber || '']
  );
  const orderId = (result as any).insertId;
  
  // 创建订单明细
  for (const item of items) {
    const price = await getDishPrice(item.dish_id);
    await pool.execute(
      'INSERT INTO order_items (order_id, dish_id, user_id, quantity, price) VALUES (?, ?, ?, ?, ?)',
      [orderId, item.dish_id, item.user_id, item.quantity, price]
    );
  }
  
  return { id: orderId, total_amount: total };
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
    `SELECT oi.*, d.name as dish_name, d.image as dish_image 
     FROM order_items oi 
     LEFT JOIN dishes d ON oi.dish_id = d.id 
     WHERE oi.order_id = ?`,
    [orderId]
  );
  return rows as any[];
}
