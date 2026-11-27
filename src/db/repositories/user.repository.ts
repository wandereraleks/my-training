
import { db } from '../database';

import type {
  UserProfile,
} from '../../entities/user/model';

import {
  createBaseEntity,
} from '../../shared/lib/entity';

export interface UserRepository {
  getOrCreateLocalProfile(): Promise<UserProfile>;
}

class LocalUserRepository implements UserRepository {
  async getOrCreateLocalProfile(): Promise<UserProfile> {
    return db.transaction(
      'rw',
      db.userProfiles,
      async () => {
        const existingProfile =
          await db.userProfiles.toCollection().first();

        if (existingProfile) {
          return existingProfile;
        }

        const profile: UserProfile = {
          ...createBaseEntity(),
          displayName: '',
        };

        await db.userProfiles.add(profile);

        return profile;
      },
    );
  }
}

export const userRepository: UserRepository =
  new LocalUserRepository();
