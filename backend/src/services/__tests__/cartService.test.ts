import { getCart, addToCart, setCartItemQty } from '../cartService';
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
    it('should return cart items', async () => {
      const mockItems = [
        { id: 1, dish_name: '宫保鸡丁', quantity: 1 }
      ];
      mockExecute.mockResolvedValueOnce([mockItems, []]);

      const result = await getCart(1, 1);
      expect(result).toEqual(mockItems);
      expect(mockExecute).toHaveBeenCalledWith(
        expect.stringContaining('SELECT ci.*'),
        [1, 1]
      );
    });
  });

  describe('addToCart', () => {
    it('should execute insert query', async () => {
      mockExecute.mockResolvedValueOnce([{ affectedRows: 1 }, []]);

      await addToCart(1, 1, 1, 100, 2);
      expect(mockExecute).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO cart_items'),
        [1, 1, 1, 100, 2, 2]
      );
    });
  });

  describe('setCartItemQty', () => {
    it('should delete item when quantity <= 0', async () => {
      mockExecute.mockResolvedValueOnce([{ affectedRows: 1 }, []]); // DELETE

      const result = await setCartItemQty(1, 1, 1, 100, 0);
      expect(result).toEqual({ success: true, conflict: false });
      expect(mockExecute).toHaveBeenCalledWith(
        expect.stringContaining('DELETE FROM cart_items'),
        [1, 1, 1, 100]
      );
    });

    it('should handle optimistic lock conflict when deleting (expectedUpdatedAt)', async () => {
      mockExecute.mockResolvedValueOnce([{ affectedRows: 0 }, []]); // DELETE with timestamp failed
      mockExecute.mockResolvedValueOnce([{ affectedRows: 1 }, []]); // Force DELETE

      const result = await setCartItemQty(1, 1, 1, 100, 0, '2023-01-01');
      expect(result).toEqual({ success: true, conflict: true });
      expect(mockExecute).toHaveBeenCalledTimes(2);
    });

    it('should update item when quantity > 0', async () => {
      mockExecute.mockResolvedValueOnce([{ affectedRows: 1 }, []]); // UPDATE with timestamp

      const result = await setCartItemQty(1, 1, 1, 100, 5, '2023-01-01');
      expect(result).toEqual({ success: true, conflict: false });
    });

    it('should handle optimistic lock conflict when updating (expectedUpdatedAt)', async () => {
      mockExecute.mockResolvedValueOnce([{ affectedRows: 0 }, []]); // UPDATE failed
      mockExecute.mockResolvedValueOnce([{ affectedRows: 1 }, []]); // UPSERT (INSERT ... ON DUPLICATE)

      const result = await setCartItemQty(1, 1, 1, 100, 5, '2023-01-01');
      expect(result).toEqual({ success: true, conflict: true });
      expect(mockExecute).toHaveBeenCalledTimes(2);
    });
  });
});
