export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }

  toJSON() {
    const body = {
      ok: false,
      error: { code: this.code, message: this.message }
    };
    if (this.details !== undefined) body.error.details = this.details;
    return body;
  }
}

export const badRequest = (message, code = 'BAD_REQUEST', details) =>
  new ApiError(400, code, message, details);

export const unauthorized = (message = '로그인이 필요합니다.', code = 'UNAUTHORIZED') =>
  new ApiError(401, code, message);

export const forbidden = (message = '권한이 없습니다.', code = 'FORBIDDEN') =>
  new ApiError(403, code, message);

export const notFound = (message = '찾을 수 없습니다.', code = 'NOT_FOUND') =>
  new ApiError(404, code, message);

export const conflict = (message, code = 'CONFLICT', details) =>
  new ApiError(409, code, message, details);

export const paymentRequired = (message, code, details) =>
  new ApiError(402, code, message, details);

export const tooMany = (message = '요청이 너무 많습니다. 잠시 후 다시 시도하세요.', code = 'RATE_LIMITED') =>
  new ApiError(429, code, message);
