import { createOrder, getOrdersByCoupleId, getOrderById, getOrderItems } from '../orderService';
import { getPool } from '../../config/database';

// Mock database
jest.mock('../../config/database', () => ({
  getPool: jest.fn()
}));

const mockExecute = jest.fn();
const mockBeginTransaction = jest.fn();
const mockCommit = jest.fn();
const mockRollback = jest.fn();
const mockRelease = jest.fn();

const mockConnection = {
  execute: mockExecute,
  beginTransaction: mockBeginTransaction,
  commit: mockCommit,
  rollback: mockRollback,
  release: mockRelease
};

const mockPool = {
  execute: mockExecute,
  getConnection: jest.fn().mockResolvedValue(mockConnection)
};

(getPool as jest.Mock).mockReturnValue(mockPool);

describe('OrderService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createOrder', () => {
    it('should create order successfully', async () => {
      const items = [
        { dish_id: 1, user_id: 1, quantity: 2 },
        { dish_id: 2, user_id: 2, quantity: 1 }
      ];
      
      // Mock price query
      mockExecute.mockResolvedValueOnce([[
        { id: 1, price: 25.00 },
        { id: 2, price: 30.00 }
      ], []]);
      
      // Mock order insert
      mockExecute.mockResolvedValueOnce([{ insertId: 100 }, []]);
      
      // Mock order items insert
      mockExecute.mockResolvedValueOnce([{ affectedRows: 2 }, []]);

      const result = await createOrder(1, 1, items, '不要辣', 'A5');
      
      expect(result.id).toBe(100);
      expect(result.total_amount).toBe(80); // 25*2 + 30*1
      expect(mockBeginTransaction).toHaveBeenCalled();
      expect(mockCommit).toHaveBeenCalled();
      expect(mockRelease).toHaveBeenCalled();
    });

    it('should rollback on error', async () => {
      const items = [{ dish_id: 999, user_id: 1, quantity: 1 }];
      
      // Mock price query - dish not found
      mockExecute.mockResolvedValueOnce([[], []]);

      await expect(createOrder(1, 1, items, '', '')).rejects.toThrow('菜品 999 不存在');
      expect(mockRollback).toHaveBeenCalled();
      expect(mockRelease).toHaveBeenCalled();
    });

    it('should handle empty items', async () => {
      // Mock price query (empty)
      mockExecute.mockResolvedValueOnce([[], []]);
      // Mock order insert
      mockExecute.mockResolvedValueOnce([{ insertId: 101 }, []]);

      const result = await createOrder(1, 1, [], '', '');
      
      expect(result.id).toBe(101);
      expect(result.total_amount).toBe(0);
    });
  });

  describe('getOrdersByCoupleId', () => {
    it('should return orders for couple', async () => {
      const mockOrders = [
        { id: 1, couple_id: 1, total_amount: 100, restaurant_name: '餐厅A' },
        { id: 2, couple_id: 1, total_amount: 80, restaurant_name: '餐厅B' }
      ];
      mockExecute.mockResolvedValueOnce([mockOrders, []]);

      const result = await getOrdersByCoupleId(1);
      
      expect(result).toEqual(mockOrders);
      expect(result.length).toBe(2);
    });

    it('should return empty array when no orders', async () => {
      mockExecute.mockResolvedValueOnce([[], []]);

      const result = await getOrdersByCoupleId(999);
      
      expect(result).toEqual([]);
    });
  });

  describe('getOrderById', () => {
    it('should return order when found', async () => {
      const mockOrder = { id: 1, couple_id: 1, total_amount: 100 };
      mockExecute.mockResolvedValueOnce([[mockOrder], []]);

      const result = await getOrderById(1);
      
      expect(result).toEqual(mockOrder);
    });

    it('should return null when not found', async () => {
      mockExecute.mockResolvedValueOnce([[], []]);

      const result = await getOrderById(999);
      
      expect(result).toBeNull();
    });
  });

  describe('getOrderItems', () => {
    it('should return order items with details', async () => {
      const mockItems = [
        { id: 1, dish_id: 1, quantity: 2, dish_name: '宫保鸡丁', user_nickname: '小明' },
        { id: 2, dish_id: 2, quantity: 1, dish_name: '麻婆豆腐', user_nickname: '小红' }
      ];
      mockExecute.mockResolvedValueOnce([mockItems, []]);

      const result = await getOrderItems(1);
      
      expect(result).toEqual(mockItems);
      expect(result.length).toBe(2);
    });

    it('should return empty array when no items', async () => {
      mockExecute.mockResolvedValueOnce([[], []]);

      const result = await getOrderItems(999);
      
      expect(result).toEqual([]);
    });
  });
});
