/** A seed run's state as the API reports it (the backend enum's constant name). */
export type SeedStatus = 'RUNNING' | 'COMPLETED' | 'FAILED' | 'UNKNOWN';

/** A seed state as the log filter sends it; the API matches it case-insensitively. */
export type SeedStatusFilter = 'Running' | 'Completed' | 'Failed' | 'Unknown';
