import { getPool } from '../config/database';

export interface Restaurant {
  id: number;
  name: string;
  description: string;
  address: string;
  cover_image: string;
  rating: number;
}

export interface Category {
  id: number;
  restaurant_id: number;
  name: string;
  sort_order: number;
  dishes?: Dish[];
}

export interface Dish {
  id: number;
  category_id: number;
  name: string;
  description: string;
  price: number;
  image: string;
}

export async function getAllRestaurants(): Promise<Restaurant[]> {
  const pool = getPool();
  const [rows] = await pool.execute('SELECT * FROM restaurants ORDER BY rating DESC');
  return rows as Restaurant[];
}

export async function getRestaurantById(id: number): Promise<Restaurant | null> {
  const pool = getPool();
  const [rows] = await pool.execute('SELECT * FROM restaurants WHERE id = ?', [id]);
  const restaurants = rows as Restaurant[];
  return restaurants[0] || null;
}

export async function getMenuByRestaurantId(restaurantId: number): Promise<Category[]> {
  const pool = getPool();
  const [categories] = await pool.execute(
    'SELECT * FROM categories WHERE restaurant_id = ? ORDER BY sort_order',
    [restaurantId]
  );
  const cats = categories as Category[];
  
  for (const cat of cats) {
    const [dishes] = await pool.execute(
      'SELECT * FROM dishes WHERE category_id = ? ORDER BY sort_order',
      [cat.id]
    );
    cat.dishes = dishes as Dish[];
  }
  
  return cats;
}

export async function getDishPrice(dishId: number): Promise<number> {
  const pool = getPool();
  const [rows] = await pool.execute('SELECT price FROM dishes WHERE id = ?', [dishId]);
  const dishes = rows as { price: number }[];
  return dishes[0]?.price || 0;
}
