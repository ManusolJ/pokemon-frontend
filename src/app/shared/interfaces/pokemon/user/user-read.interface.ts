import { UserRole } from './user-role.interface';

export interface UserRead {
  id: number;
  username: string;
  email: string;
  role: UserRole;
  enabled: boolean;
  createdAt: string;
  deletedAt: string | null;
}
