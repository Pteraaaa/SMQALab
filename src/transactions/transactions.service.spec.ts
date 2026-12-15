import {
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';

import { TransactionsService } from './transactions.service';

describe('TransactionsService', () => {
  let service: TransactionsService;
  let sqliteService: any;
  let usersService: any;
  let gamesService: any;
  let gameKeyService: any;

  const mockUser = {
    id: 2,
    username: 'user1',
    email: 'user1@boonese.com',
    role: 'USER',
  };

  const mockGame = {
    id: 1,
    name: 'Grand Theft Auto VI',
    description: 'Action-adventure game',
    price: 799000,
    availableStock: 3,
  };

  const mockGameKey = {
    id: 10,
    game_id: 1,
    key_code: 'GTA06-KEY01-AAAAA-BBBBB-C0001',
    status: 'AVAILABLE',
  };

  const purchaseBody = {
    userId: 2,
    gameId: 1,
  };

  beforeEach(() => {
    sqliteService = {
      exec: jest.fn().mockResolvedValue(undefined),
      run: jest.fn().mockResolvedValue({
        lastID: 101,
        changes: 1,
      }),
      get: jest.fn(),
      all: jest.fn(),
    };

    usersService = {
      findById: jest.fn().mockResolvedValue(mockUser),
    };

    gamesService = {
      findOne: jest.fn().mockResolvedValue(mockGame),
    };

    gameKeyService = {
      findAvailableKeyForGame: jest.fn().mockResolvedValue(mockGameKey),
      markKeyAsSold: jest.fn().mockResolvedValue(undefined),
    };

    service = new TransactionsService(
      sqliteService,
      usersService,
      gamesService,
      gameKeyService,
    );
  });


  // TEST a : Successful Purchase Workflow

  describe('Successful Purchase Workflow', () => {
    it('Should successfully purchased a game and return its activation key', async () => {
      const result = await service.purchase(purchaseBody);

      expect(result).toEqual({
        transactionId: 101,
        game: 'Grand Theft Auto VI',
        key: 'GTA06-KEY01-AAAAA-BBBBB-C0001',
      });

      expect(usersService.findById).toHaveBeenCalledWith(2);
      expect(gamesService.findOne).toHaveBeenCalledWith(1);
      
      expect(sqliteService.exec).toHaveBeenCalledWith(
        'BEGIN TRANSACTION',
      );

      expect(
        gameKeyService.findAvailableKeyForGame,
      ).toHaveBeenCalledWith(1);

      expect(sqliteService.run).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO transactions'),
        expect.arrayContaining([2, 1, 10, 799000]),
      );

      expect(gameKeyService.markKeyAsSold).toHaveBeenCalledWith(10);

      expect(sqliteService.exec).toHaveBeenCalledWith('COMMIT');
    });
  });


  // TEST b : Out of stock validation

  describe('Out of Stock Validation', () => {
    it('should reject purchase when no available game keys remain', async () => {
      gameKeyService.findAvailableKeyForGame.mockResolvedValue(undefined);

      await expect(
        service.purchase(purchaseBody),
      ).rejects.toThrow(BadRequestException);

      expect(usersService.findById).toHaveBeenCalledWith(2);
      expect(gamesService.findOne).toHaveBeenCalledWith(1);

      expect(
        gameKeyService.findAvailableKeyForGame,
      ).toHaveBeenCalledWith(1);

      expect(sqliteService.exec).toHaveBeenCalledWith('ROLLBACK');

      expect(sqliteService.run).not.toHaveBeenCalled();

      expect(gameKeyService.markKeyAsSold).not.toHaveBeenCalled();
    });
  });
});
