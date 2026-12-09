import { UserRole } from './user-role.interface';

export interface AdminUserUpdate {
  newUsername?: string;
  newEmail?: string;
  newRole?: UserRole;
  enabled?: boolean;
}
