import {
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { MailService } from 'src/mail/mail.service';
import { User } from 'src/user/entities/user.entity';
import { Store } from './entities/store.entity';
import { StoreService } from './store.service';

describe('StoreService.getCanonicalStore', () => {
  let service: StoreService;
  const find = jest.fn();

  const store = {
    id: '6f1e6a52-1a9d-4b7c-9d4b-6f1e6a521a9d',
    brand_url: 'memorinhas',
  } as Store;

  beforeEach(async () => {
    jest.clearAllMocks();
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);

    const moduleRef = await Test.createTestingModule({
      providers: [
        StoreService,
        { provide: getRepositoryToken(Store), useValue: { find } },
        { provide: getRepositoryToken(User), useValue: {} },
        { provide: MailService, useValue: {} },
      ],
    }).compile();

    service = moduleRef.get(StoreService);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('throws NotFoundException when there are no stores', async () => {
    find.mockResolvedValue([]);

    await expect(service.getCanonicalStore()).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('returns the single store', async () => {
    find.mockResolvedValue([store]);

    await expect(service.getCanonicalStore()).resolves.toBe(store);
  });

  it('throws a configuration error instead of choosing when there are two stores', async () => {
    find.mockResolvedValue([
      store,
      { ...store, id: 'second-store', brand_url: 'outra-loja' },
    ]);

    await expect(service.getCanonicalStore()).rejects.toBeInstanceOf(
      InternalServerErrorException,
    );
  });
});
