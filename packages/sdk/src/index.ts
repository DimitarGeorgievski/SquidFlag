import type {
  EvaluationContext,
  EvaluationResult,
  BatchEvaluationRequest,
  BatchEvaluationResponse,
} from '@squidflag/contracts';
import { FlagSdk } from './client';
import type { FlagSdkConfig } from './config';
import { SdkError, InvalidSdkKeyError, RateLimitExceededError } from './errors';

export type {
  EvaluationContext,
  EvaluationResult,
  BatchEvaluationRequest,
  BatchEvaluationResponse,
};

export { FlagSdk };

export type { FlagSdkConfig };

export { SdkError, InvalidSdkKeyError, RateLimitExceededError };
