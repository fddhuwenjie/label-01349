import { findUserByPhone, findOrCreateUser, createInviteCode, bindByInviteCode } from '../userService';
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

describe('UserService', () => {
  beforeEach(() => {
    mockExecute.mockClear();
  });

  describe('findUserByPhone', () => {
    it('should return user when found', async () => {
      const mockUser = { id: 1, phone: '13800000000', nickname: 'Test' };
      mockExecute.mockResolvedValueOnce([[mockUser], []]);

      const result = await findUserByPhone('13800000000');
      expect(result).toEqual(mockUser);
      expect(mockExecute).toHaveBeenCalledWith(
        'SELECT * FROM users WHERE phone = ?',
        ['13800000000']
      );
    });

    it('should return null when not found', async () => {
      mockExecute.mockResolvedValueOnce([[], []]);

      const result = await findUserByPhone('13800000000');
      expect(result).toBeNull();
    });
  });

  describe('findOrCreateUser', () => {
    it('should return existing user', async () => {
      const mockUser = { id: 1, phone: '13800000000' };
      // First call for findUserByPhone
      mockExecute.mockResolvedValueOnce([[mockUser], []]);

      const result = await findOrCreateUser('13800000000');
      expect(result).toEqual({ user: mockUser, isNew: false });
    });

    it('should create new user if not exists', async () => {
      // First call for findUserByPhone (not found)
      mockExecute.mockResolvedValueOnce([[], []]);
      // Second call for INSERT
      mockExecute.mockResolvedValueOnce([{ insertId: 2 }, []]);
      // Third call for findUserById
      const newUser = { id: 2, phone: '13800000000', nickname: '随机昵称' };
      mockExecute.mockResolvedValueOnce([[newUser], []]);

      const result = await findOrCreateUser('13800000000');
      expect(result.isNew).toBe(true);
      expect(result.user).toEqual(newUser);
      expect(mockExecute).toHaveBeenCalledTimes(3);
    });
  });

  describe('createInviteCode', () => {
    it('should return existing code if user already has couple', async () => {
      const mockCouple = { id: 1, invite_code: 'ABCD', user1_id: 1 };
      mockExecute.mockResolvedValueOnce([[mockCouple], []]); // findAnyCoupleByUserId

      const result = await createInviteCode(1);
      expect(result).toEqual({ invite_code: 'ABCD', couple_id: 1 });
    });

    it('should create new code if user has no couple', async () => {
      mockExecute.mockResolvedValueOnce([[], []]); // findAnyCoupleByUserId
      mockExecute.mockResolvedValueOnce([[], []]); // check duplicate code
      mockExecute.mockResolvedValueOnce([{ insertId: 10 }, []]); // INSERT couple
      
      const result = await createInviteCode(1);
      expect(result.couple_id).toBe(10);
      expect(result.invite_code).toHaveLength(8);
    });
  });

  describe('bindByInviteCode', () => {
    it('should return null if code not found', async () => {
        mockExecute.mockResolvedValueOnce([[], []]); 
        
        const result = await bindByInviteCode(1, 'INVALID');
        expect(result).toBeNull();
    });

    it('should return null if binding self', async () => {
        const mockCouple = { id: 1, user1_id: 1, status: 'pending' };
        mockExecute.mockResolvedValueOnce([[mockCouple], []]); 
        
        const result = await bindByInviteCode(1, 'CODE');
        expect(result).toBeNull();
    });

    it('should return null if already active', async () => {
        const mockCouple = { id: 1, user1_id: 2, status: 'active' };
        mockExecute.mockResolvedValueOnce([[mockCouple], []]); 
        
        const result = await bindByInviteCode(1, 'CODE');
        expect(result).toBeNull();
    });

    it('should succeed when valid', async () => {
        const mockCouple = { id: 1, user1_id: 2, status: 'pending' };
        mockExecute.mockResolvedValueOnce([[mockCouple], []]);
        // UPDATE couple
        mockExecute.mockResolvedValueOnce([{ affectedRows: 1 }, []]);

        const result = await bindByInviteCode(1, 'CODE');
        expect(result).toEqual({ couple_id: 1 });
    });
  });
});
