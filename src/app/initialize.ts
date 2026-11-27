
import { db } from '../db/database';

import {
  userRepository,
} from '../db/repositories/user.repository';

import {
  seedDatabase,
} from '../db/seeds/seed-database';

import type {
  UserProfile,
} from '../entities/user/model';

export interface AppContext {
  currentUser: UserProfile;
}

export async function initializeApp():
  Promise<AppContext> {
  await db.open();

  const currentUser =
    await userRepository.getOrCreateLocalProfile();

  await seedDatabase(currentUser.id);

  return {
    currentUser,
  };
}
