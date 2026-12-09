import { AuditAction } from './audit-action.interface';

export interface AuditLogRead {
  id: number;
  /** The acting account's id, stable across renames; `null` on entries older than the field. */
  actorId: number | null;
  /** The name the actor had when the entry was written. */
  username: string;
  action: AuditAction;
  entity: string | null;
  entityId: string | null;
  details: string | null;
  createdAt: string;
}
