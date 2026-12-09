export interface AuditLogFilter {
  id?: number;
  /** Exact account id; follows an account across renames, unlike `username`. */
  actorId?: number;
  username?: string;
  usernameExact?: string;
  action?: string;
  entity?: string;
  entityId?: string;
  dateFrom?: string;
  dateTo?: string;
}
