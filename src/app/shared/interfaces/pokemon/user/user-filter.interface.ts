import { UserRole } from './user-role.interface';

export interface UserFilter {
  id?: number;
  username?: string;
  usernameExact?: string;
  email?: string;
  role?: UserRole;
  enabled?: boolean;
  includeDeleted?: boolean;
  createdAfter?: string;
  createdBefore?: string;
}
