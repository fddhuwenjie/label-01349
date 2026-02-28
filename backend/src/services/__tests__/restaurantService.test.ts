import { getAllRestaurants, getRestaurantById, getMenuByRestaurantId, getDishPrice } from '../restaurantService';
import { getPool } from '../../config/database';

// Mock database
jest.mock('../../config/database', () => ({
  getPool: jest.fn()
}));

const mockExecute = jest.fn();
const mockPool = {
  execute: mockExecute
};

(getPool as jest.Mock).mockReturnValue(mockPool);

describe('RestaurantService', () => {
  beforeEach(() => {
    mockExecute.mockClear();
  });

  describe('getAllRestaurants', () => {
    it('should return all restaurants sorted by rating', async () => {
      const mockRestaurants = [
        { id: 1, name: '川菜馆', rating: 4.8 },
        { id: 2, name: '粤菜馆', rating: 4.5 }
      ];
      mockExecute.mockResolvedValueOnce([mockRestaurants, []]);

      const result = await getAllRestaurants();
      
      expect(result).toEqual(mockRestaurants);
      expect(mockExecute).toHaveBeenCalledWith('SELECT * FROM restaurants ORDER BY rating DESC');
    });

    it('should return empty array when no restaurants', async () => {
      mockExecute.mockResolvedValueOnce([[], []]);

      const result = await getAllRestaurants();
      
      expect(result).toEqual([]);
    });
  });

  describe('getRestaurantById', () => {
    it('should return restaurant when found', async () => {
      const mockRestaurant = { id: 1, name: '川菜馆', rating: 4.8 };
      mockExecute.mockResolvedValueOnce([[mockRestaurant], []]);

      const result = await getRestaurantById(1);
      
      expect(result).toEqual(mockRestaurant);
      expect(mockExecute).toHaveBeenCalledWith('SELECT * FROM restaurants WHERE id = ?', [1]);
    });

    it('should return null when not found', async () => {
      mockExecute.mockResolvedValueOnce([[], []]);

      const result = await getRestaurantById(999);
      
      expect(result).toBeNull();
    });
  });

  describe('getMenuByRestaurantId', () => {
    it('should return categories with dishes', async () => {
      const mockCategories = [
        { id: 1, restaurant_id: 1, name: '热菜', sort_order: 1 },
        { id: 2, restaurant_id: 1, name: '凉菜', sort_order: 2 }
      ];
      const mockDishes1 = [
        { id: 1, category_id: 1, name: '宫保鸡丁', price: 38 },
        { id: 2, category_id: 1, name: '麻婆豆腐', price: 28 }
      ];
      const mockDishes2 = [
        { id: 3, category_id: 2, name: '凉拌黄瓜', price: 18 }
      ];

      // First call: get categories
      mockExecute.mockResolvedValueOnce([mockCategories, []]);
      // Second call: get dishes for category 1
      mockExecute.mockResolvedValueOnce([mockDishes1, []]);
      // Third call: get dishes for category 2
      mockExecute.mockResolvedValueOnce([mockDishes2, []]);

      const result = await getMenuByRestaurantId(1);
      
      expect(result.length).toBe(2);
      expect(result[0].dishes).toEqual(mockDishes1);
      expect(result[1].dishes).toEqual(mockDishes2);
    });

    it('should return empty array when no categories', async () => {
      mockExecute.mockResolvedValueOnce([[], []]);

      const result = await getMenuByRestaurantId(999);
      
      expect(result).toEqual([]);
    });
  });

  describe('getDishPrice', () => {
    it('should return dish price when found', async () => {
      mockExecute.mockResolvedValueOnce([[{ price: 38.50 }], []]);

      const result = await getDishPrice(1);
      
      expect(result).toBe(38.50);
    });

    it('should return 0 when dish not found', async () => {
      mockExecute.mockResolvedValueOnce([[], []]);

      const result = await getDishPrice(999);
      
      expect(result).toBe(0);
    });
  });
});
