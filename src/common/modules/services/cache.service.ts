import { Inject, Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import type { RedisClientType } from 'redis';

@Injectable()
export class cacheService {
  constructor(@Inject('REDIS_CLIENT') private readonly client: RedisClientType) {
    this.handleConnection();
  }

  handleConnection() {
    this.client.on('error', () => {
      console.log('redis connection error');
    });

    this.client.on('ready', () => {
      console.log('redis connection ready');
    });
  }

  async connect() {
    await this.client.connect();
    console.log('redis connected');
  }

  //===============================================

  set = async ({ key, value, ttl }: { key: string; value: any; ttl?: number }): Promise<string | null> => {
    try {
      let data = typeof value === 'string' ? value : JSON.stringify(value);
      return ttl ? await this.client.set(key, data, { EX: ttl }) : await this.client.set(key, data);
    } catch (error) {
      throw new ServiceUnavailableException('Fail in redis set operation');
    }
  };

  update = async ({ key, value, ttl }: { key: string; value: any; ttl?: number }): Promise<0 | string | null> => {
    try {
      if (!(await this.client.exists(key))) return 0;
      return await this.set({ key, value, ttl });
    } catch (error) {
      throw new ServiceUnavailableException('Fail in redis update operation');
    }
  };

  get = async (key: string): Promise<string | null> => {
    try {
      const data = await this.client.get(key);

      if (!data) {
        throw new NotFoundException('key not found');
      }
      return data;
    } catch (error) {
      throw new ServiceUnavailableException('Fail in redis get operation');
    }
  };

  ttl = async (key: string): Promise<number> => {
    try {
      return await this.client.ttl(key);
    } catch (error) {
      throw new ServiceUnavailableException('Fail in redis ttl operation');
    }
  };

  exists = async (key: string): Promise<number> => {
    try {
      return await this.client.exists(key);
    } catch (error) {
      throw new ServiceUnavailableException('Fail in redis exists operation');
    }
  };

  expire = async ({ key, ttl }: { key: string; ttl: number }): Promise<number> => {
    try {
      return await this.client.expire(key, ttl);
    } catch (error) {
      throw new ServiceUnavailableException('Fail in redis expire operation');
    }
  };

  mGet = async (keys: string[] = []): Promise<0 | (string | null)[]> => {
    try {
      if (!keys.length) return 0;
      return await this.client.mGet(keys);
    } catch (error) {
      throw new ServiceUnavailableException('Fail in redis mGet operation');
    }
  };

  keys = async (prefix: string): Promise<string[]> => {
    try {
      return await this.client.keys(`${prefix}*`);
    } catch (error) {
      throw new ServiceUnavailableException('Fail in redis keys operation');
    }
  };

  deleteKey = async (key: string | string[]): Promise<number> => {
    try {
      if (!key.length) return 0;
      return await this.client.del(key);
    } catch (error) {
      throw new ServiceUnavailableException('Fail in redis delete operation');
    }
  };

  deleteByPattern = async (pattern: string): Promise<number> => {
    try {
      let deletedCount = 0;

      for await (const keys of this.client.scanIterator({
        MATCH: `${pattern}*`,
        COUNT: 100,
      })) {
        if (keys.length) {
          deletedCount += await this.client.del(keys);
        }
      }

      return deletedCount;
    } catch (error) {
      throw new ServiceUnavailableException('Fail in redis delete operation');
    }
  };
}
