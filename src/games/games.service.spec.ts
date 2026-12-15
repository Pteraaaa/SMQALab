
import { NotFoundException } from '@nestjs/common';
import { GamesService } from './games.service';
import { SqliteService } from '../database/sqlite.service';
import { UsersService } from '../users/users.service';

describe('GamesService - Not Found Game', () => {
    let service: GamesService;

    // Mock database dependency
    const sqliteService = {
        get: jest.fn(),
    };

    // Mock user dependency required by the constructor
    const usersService = {
        validateAdmin: jest.fn(),
    };

    beforeEach(() => {
        jest.clearAllMocks();

        service = new GamesService(
        sqliteService as unknown as SqliteService,
        usersService as unknown as UsersService,
        );
    });

    // TEST c : Not Found Game
    it('should throw NotFoundException when the requested game does not exist', async () => {
        // Arrange
        const nonexistentGameId = 999;

        // Simulate database returning no matching game
        sqliteService.get.mockResolvedValue(undefined);

        // Act & Assert
        await expect(
        service.findOne(nonexistentGameId),
        ).rejects.toThrow(NotFoundException);

        // Verify database query was executed with the correct ID
        expect(sqliteService.get).toHaveBeenCalledWith(
        expect.stringContaining('WHERE g.id = ?'),
        [nonexistentGameId, nonexistentGameId],
        );

        // Verify database was queried exactly once
        expect(sqliteService.get).toHaveBeenCalledTimes(1);
    });
});
