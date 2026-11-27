
import type { ReactNode } from 'react';

import type {
  UserProfile,
} from '../../entities/user/model';

import { UserContext } from './user-context';

interface UserProviderProps {
  currentUser: UserProfile;
  children: ReactNode;
}

export default function UserProvider({
  currentUser,
  children,
}: UserProviderProps) {
  return (
    <UserContext.Provider value={{ currentUser }}>
      {children}
    </UserContext.Provider>
  );
}
