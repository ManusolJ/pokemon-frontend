export const AUTHORITY_ADMIN = 'ROLE_ADMIN';

export const USER_ROLE = 'USER';
export const ADMIN_ROLE = 'ADMIN';

export const MIN_USERNAME_LENGTH = 3;
export const MAX_USERNAME_LENGTH = 30;

export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 72;

export const MAX_EMAIL_LENGTH = 254;

/** Letters, digits, dots, hyphens and underscores. Keep in step with the backend's UsernameRules. */
export const USERNAME_PATTERN = /^[A-Za-z0-9_.-]+$/;
