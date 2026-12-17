/**
 * SDK client for evaluating feature flags via the Public Evaluation API.
 *
 * Communicates exclusively with the public Evaluation API.
 * Never accesses PostgreSQL, Prisma, Redis, or Cloudflare R2 directly.
 *
 * @beta - API may change minor version before 1.0.0
 */
import { SdkError } from './errors';
import type {
  EvaluationContext,
  EvaluationResult,
  BatchEvaluationRequest,
  BatchEvaluationResponse,
} from '@squidflag/contracts';
import type { FlagSdkConfig } from './config';

const DEFAULT_BASE_URL = 'https://api.squidflag.com';
const DEFAULT_TIMEOUT_MS = 5000;

/**
 * Main SDK class for feature flag evaluation.
 */
export class FlagSdk {
  private readonly sdkKey: string;
  private readonly envId: string;
  private readonly baseURL: string;
  private readonly timeout: number;

  /**
   * Creates a new FlagSdk instance.
   *
   * Configuration is immutable after construction.
   *
   * @param config - SDK configuration (sdkKey, envId, optional baseURL, optional timeout)
   * @throws {SdkError} If sdkKey or envId is missing
   */
  constructor(config: FlagSdkConfig) {
    if (config.sdkKey === null || config.sdkKey.trim() === '') {
      throw new SdkError('INVALID_SDK_KEY', 'SDK key is required');
    }
    if (config.envId === null || config.envId.trim() === '') {
      throw new SdkError('INVALID_ENV_ID', 'Environment ID is required');
    }

    this.sdkKey = config.sdkKey;
    this.envId = config.envId.trim();
    this.baseURL = (config.baseURL || DEFAULT_BASE_URL).replace(/\/+$/, '') + '/';
    this.timeout = config.timeout ?? DEFAULT_TIMEOUT_MS;
  }

  /**
   * Evaluates a single flag for the given context.
   *
   * @param flagKey - The feature flag key to evaluate
   * @param context - Optional evaluation context (attributes like country, plan, userId, etc.)
   * @returns A promise that resolves to the EvaluationResult
   *
   * @example
   * ```ts
   * const result = await sdk.evaluate('new-dashboard', { userId: 'user-123' });
   * // result: { value: true, reason: 'rule-match', ruleId: 'rule-1' }
   * ```
   */
  async evaluate(flagKey: string, context?: EvaluationContext): Promise<EvaluationResult> {
    if (flagKey === null || flagKey.trim() === '') {
      throw new SdkError('INVALID_FLAG_KEY', 'Flag key is required');
    }

    const body = {
      flagKey: flagKey.trim(),
      context: context || {},
    };

    const result = await this.request<EvaluationResult>('POST', 'evaluate', body);
    return result;
  }

  /**
   * Evaluates multiple flags for the given context.
   *
   * @param flagKeys - Array of feature flag keys to evaluate
   * @param context - Optional evaluation context
   * @returns A promise that resolves to BatchEvaluationResponse with results for each flag
   *
   * @example
   * ```ts
   * const results = await sdk.batchEvaluate(['new-dashboard', 'new-checkout'], { userId: 'user-123' });
   * // results: { 'new-dashboard': { value: true, reason: 'rule-match' }, 'new-checkout': { value: false, reason: 'default-value' } }
   * ```
   */
  async batchEvaluate(
    flagKeys: string[],
    context?: EvaluationContext,
  ): Promise<BatchEvaluationResponse> {
    if (flagKeys === null || flagKeys.length === 0) {
      throw new SdkError('INVALID_FLAG_KEY', 'At least one flag key is required');
    }

    // Deduplicate flag keys while preserving order (matching API behavior)
    const uniqueFlagKeys: string[] = [];
    const seen = new Set<string>();
    for (const key of flagKeys) {
      if (!seen.has(key)) {
        seen.add(key);
        uniqueFlagKeys.push(key);
      }
    }

    const body: BatchEvaluationRequest = {
      flagKeys: uniqueFlagKeys,
      context: context || {},
    };

    const result = await this.request<BatchEvaluationResponse>('POST', 'batch-evaluate', body);
    return result;
  }

  /**
   * Makes an HTTP request to the Evaluation API.
   *
   * @internal
   */
  private async request<T>(method: string, endpoint: string, body: unknown): Promise<T> {
    const url = new URL(`${this.baseURL}v1/${endpoint}`);
    url.searchParams.set('envId', this.envId);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const init: Record<string, unknown> = {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `SdkKey ${this.sdkKey}`,
        },
        signal: controller.signal,
      };

      if (body !== undefined && typeof body !== 'string') {
        init.body = JSON.stringify(body);
      }

      const fetchResult: Response = await fetch(url.toString(), init);

      // Handle non-success status codes
      if (!fetchResult.ok) {
        const errorBody = await this.parseErrorResponse(fetchResult);
        throw new SdkError(
          `API_ERROR_${fetchResult.status}`,
          `API returned ${fetchResult.status}: ${errorBody.message || fetchResult.statusText}`,
        );
      }

      const data: T = (await fetchResult.json()) as T;
      return data;
    } catch (error) {
      // Re-throw SDK errors as-is
      if (error instanceof SdkError) {
        throw error;
      }

      // Handle AbortError (timeout)
      if (error instanceof DOMException && error.name === 'AbortError') {
        throw new SdkError('REQUEST_TIMEOUT', `Request timed out after ${this.timeout}ms`);
      }

      // Handle network errors
      if (error instanceof Error) {
        throw new SdkError('NETWORK_ERROR', 'Failed to communicate with SquidFlag API');
      }

      throw new SdkError('UNKNOWN_ERROR', 'Something happened try again');
    } finally {
      // Ensure timeout resources are cleaned up
      clearTimeout(timeoutId);
      controller.abort();
    }
  }

  /**
   * Parses an error response from the API.
   *
   * @internal
   */
  private async parseErrorResponse(response: Response): Promise<{ message: string }> {
    try {
      const text = await response.text();
      if (text && text.trim()) {
        const data = JSON.parse(text) as Record<string, unknown>;
        let message = '';
        if (data && typeof data === 'object') {
          if ('message' in data) {
            message = data['message'] as string;
          } else if ('error' in data) {
            message = data['error'] as string;
          }
        }
        return { message: message || '' };
      }
      return { message: '' };
    } catch {
      return { message: '' };
    }
  }
}
