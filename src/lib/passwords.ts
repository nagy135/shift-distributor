// Admin-set passwords may be weak temporary ones; users replace them in their
// profile, where the stricter self-service minimum applies.
export const MIN_ADMIN_PASSWORD_LENGTH = 6;
export const MIN_USER_PASSWORD_LENGTH = 8;
// bcrypt silently ignores input beyond 72 bytes.
export const MAX_PASSWORD_BYTES = 72;
