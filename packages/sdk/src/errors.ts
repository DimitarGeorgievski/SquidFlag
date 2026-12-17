export class SdkError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.code = code;
    this.name = 'SdkError';
  }
}

export class InvalidSdkKeyError extends SdkError {
  constructor(keyId?: string) {
    super('INVALID_SDK_KEY', keyId ? `SDK key ${keyId} is invalid` : 'SDK key is invalid');
  }
}

export class RateLimitExceededError extends SdkError {
  constructor(remaining: number, resetAt: number) {
    super('RATE_LIMIT_EXCEEDED', `Rate limit exceeded. Remaining: ${remaining}, Reset: ${resetAt}`);
  }
}
