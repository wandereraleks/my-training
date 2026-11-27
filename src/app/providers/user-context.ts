
import { createContext } from 'react';

import type {
  UserProfile,
} from '../../entities/user/model';

export interface UserContextValue {
  currentUser: UserProfile;
}

export const UserContext =
  createContext<UserContextValue | null>(null);
