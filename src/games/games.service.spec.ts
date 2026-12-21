import { NotFoundException } from '@nestjs/common';
import { GamesService } from './games.service';
import { SqliteService } from '../database/sqlite.service';
import { UsersService } from '../users/users.service';

describe('GamesService - Not Found Game', () => {
    let service: GamesService;

    const sqliteService = {
        get: jest.fn(),
    };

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

    // Test c : Not Found Game
    it('should throw NotFoundException when the requested game does not exist', async () => {
        const nonexistentGameId = 999;
        sqliteService.get.mockResolvedValue(undefined);

        await expect(
        service.findOne(nonexistentGameId),
        ).rejects.toThrow(NotFoundException);

        expect(sqliteService.get).toHaveBeenCalledWith(
        expect.stringContaining('WHERE g.id = ?'),
        [nonexistentGameId, nonexistentGameId],
        );

        expect(sqliteService.get).toHaveBeenCalledTimes(1);
    });
});
