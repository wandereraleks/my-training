
import { db } from '../db/database';

import {
  userRepository,
} from '../db/repositories/user.repository';

import type {
  UserProfile,
} from '../entities/user/model';

export interface AppContext {
  currentUser: UserProfile;
}

export async function initializeApp(): Promise<AppContext> {
  await db.open();

  const currentUser =
    await userRepository.getOrCreateLocalProfile();

  return {
    currentUser,
  };
}
