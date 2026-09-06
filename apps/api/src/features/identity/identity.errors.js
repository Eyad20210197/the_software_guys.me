export class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

export function invalidCredentials() {
  return new ApiError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');
}
