import { getCart, addToCart, setCartItemQty, removeFromCart, clearCart } from '../cartService';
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

describe('CartService', () => {
  beforeEach(() => {
    mockExecute.mockClear();
  });

  describe('getCart', () => {
    it('should return cart items with dish details', async () => {
      const mockItems = [
        { id: 1, couple_id: 1, dish_id: 1, quantity: 2, dish_name: '宫保鸡丁', dish_price: 38 },
        { id: 2, couple_id: 1, dish_id: 2, quantity: 1, dish_name: '麻婆豆腐', dish_price: 28 }
      ];
      mockExecute.mockResolvedValueOnce([mockItems, []]);

      const result = await getCart(1, 1);
      
      expect(result).toEqual(mockItems);
      expect(result.length).toBe(2);
    });

    it('should return empty array when cart is empty', async () => {
      mockExecute.mockResolvedValueOnce([[], []]);

      const result = await getCart(1, 1);
      
      expect(result).toEqual([]);
    });
  });

  describe('addToCart', () => {
    it('should add item to cart', async () => {
      mockExecute.mockResolvedValueOnce([{ affectedRows: 1 }, []]);

      await addToCart(1, 1, 1, 100, 2);
      
      expect(mockExecute).toHaveBeenCalledTimes(1);
    });
  });

  describe('setCartItemQty', () => {
    it('should delete item when quantity <= 0', async () => {
      mockExecute.mockResolvedValueOnce([{ affectedRows: 1 }, []]);

      const result = await setCartItemQty(1, 1, 1, 100, 0);
      
      expect(result).toEqual({ success: true, conflict: false });
    });

    it('should handle optimistic lock conflict on delete', async () => {
      // First delete with timestamp fails
      mockExecute.mockResolvedValueOnce([{ affectedRows: 0 }, []]);
      // Force delete succeeds
      mockExecute.mockResolvedValueOnce([{ affectedRows: 1 }, []]);

      const result = await setCartItemQty(1, 1, 1, 100, 0, '2024-01-01 00:00:00');
      
      expect(result).toEqual({ success: true, conflict: true });
    });

    it('should update quantity with optimistic lock', async () => {
      mockExecute.mockResolvedValueOnce([{ affectedRows: 1 }, []]);

      const result = await setCartItemQty(1, 1, 1, 100, 5, '2024-01-01 00:00:00');
      
      expect(result).toEqual({ success: true, conflict: false });
    });

    it('should handle optimistic lock conflict on update', async () => {
      // Update with timestamp fails
      mockExecute.mockResolvedValueOnce([{ affectedRows: 0 }, []]);
      // Upsert succeeds
      mockExecute.mockResolvedValueOnce([{ affectedRows: 1 }, []]);

      const result = await setCartItemQty(1, 1, 1, 100, 5, '2024-01-01 00:00:00');
      
      expect(result).toEqual({ success: true, conflict: true });
    });

    it('should upsert when no expectedUpdatedAt', async () => {
      mockExecute.mockResolvedValueOnce([{ affectedRows: 1 }, []]);

      const result = await setCartItemQty(1, 1, 1, 100, 5);
      
      expect(result).toEqual({ success: true, conflict: false });
    });
  });

  describe('removeFromCart', () => {
    it('should remove item from cart', async () => {
      mockExecute.mockResolvedValueOnce([{ affectedRows: 1 }, []]);

      await removeFromCart(1, 1, 1, 100);
      
      expect(mockExecute).toHaveBeenCalledTimes(1);
    });
  });

  describe('clearCart', () => {
    it('should clear all items from cart', async () => {
      mockExecute.mockResolvedValueOnce([{ affectedRows: 5 }, []]);

      await clearCart(1, 1);
      
      expect(mockExecute).toHaveBeenCalledWith(
        'DELETE FROM cart_items WHERE couple_id = ? AND restaurant_id = ?',
        [1, 1]
      );
    });
  });
});
