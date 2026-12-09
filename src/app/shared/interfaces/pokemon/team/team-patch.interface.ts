export interface TeamPatch {
  name?: string;
  isPublic?: boolean;
  /** The version last read; required, a stale one is refused with 409. */
  version: number;
}
