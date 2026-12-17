import { afterEach, beforeEach, describe, expect, jest, test } from '@jest/globals';
import { SdkError } from '../src/errors';
import { FlagSdk } from '../src';
import type { EvaluationResult, BatchEvaluationResponse } from '@squidflag/contracts';

const mockSdkKey = 'sk_test_abc123def456abc123def456abc123def456abc123';
const mockEnvId = 'env-001';

const singleResult: EvaluationResult = {
  value: true,
  reason: 'rule-match',
  ruleId: 'rule-1',
};

const batchResult: BatchEvaluationResponse = {
  results: {
    'flag-key-1': {
      value: true,
      reason: 'rule-match',
      ruleId: 'rule-1',
    },
    'flag-key-2': {
      value: false,
      reason: 'default-value',
    },
  },
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
    },
  });
}

function getFetchCall(
  fetchSpy: jest.SpiedFunction<typeof fetch>,
): [Parameters<typeof fetch>[0], Parameters<typeof fetch>[1]?] {
  const call = fetchSpy.mock.calls[0];

  if (!call) {
    throw new Error('Expected fetch to have been called');
  }

  return call;
}

function parseRequestBody(init: RequestInit | undefined): Record<string, unknown> {
  if (typeof init?.body !== 'string') {
    throw new Error('Expected fetch request to have a string body');
  }

  const parsed: unknown = JSON.parse(init.body);

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error('Expected request body to be a JSON object');
  }

  return parsed as Record<string, unknown>;
}

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

describe('SDK: Constructor & Configuration', () => {
  test('creates a client with required configuration', () => {
    const sdk = new FlagSdk({
      sdkKey: mockSdkKey,
      envId: mockEnvId,
    });

    expect(sdk).toBeDefined();
  });

  test('uses the default timeout', () => {
    const sdk = new FlagSdk({
      sdkKey: mockSdkKey,
      envId: mockEnvId,
    });

    expect(sdk['timeout']).toBe(5000);
  });

  test('uses the default base URL', () => {
    const sdk = new FlagSdk({
      sdkKey: mockSdkKey,
      envId: mockEnvId,
    });

    expect(sdk['baseURL']).toBe('https://api.squidflag.com/');
  });

  test('accepts a custom base URL', () => {
    const sdk = new FlagSdk({
      sdkKey: mockSdkKey,
      envId: mockEnvId,
      baseURL: 'https://custom.api',
    });

    expect(sdk['baseURL']).toBe('https://custom.api/');
  });

  test('normalizes trailing slashes in the base URL', () => {
    const sdk = new FlagSdk({
      sdkKey: mockSdkKey,
      envId: mockEnvId,
      baseURL: 'https://custom.api///',
    });

    expect(sdk['baseURL']).toBe('https://custom.api/');
  });

  test('rejects an empty SDK key', () => {
    expect(
      () =>
        new FlagSdk({
          sdkKey: '',
          envId: mockEnvId,
        }),
    ).toThrow(SdkError);
  });

  test('rejects a whitespace-only SDK key', () => {
    expect(
      () =>
        new FlagSdk({
          sdkKey: '   ',
          envId: mockEnvId,
        }),
    ).toThrow(SdkError);
  });

  test('rejects an empty environment ID', () => {
    expect(
      () =>
        new FlagSdk({
          sdkKey: mockSdkKey,
          envId: '',
        }),
    ).toThrow(SdkError);
  });

  test('rejects a whitespace-only environment ID', () => {
    expect(
      () =>
        new FlagSdk({
          sdkKey: mockSdkKey,
          envId: '   ',
        }),
    ).toThrow(SdkError);
  });

  test('rejects a null SDK key', () => {
    expect(
      () =>
        new FlagSdk({
          sdkKey: null as unknown as string,
          envId: mockEnvId,
        }),
    ).toThrow(SdkError);
  });

  test('rejects a null environment ID', () => {
    expect(
      () =>
        new FlagSdk({
          sdkKey: mockSdkKey,
          envId: null as unknown as string,
        }),
    ).toThrow(SdkError);
  });

  test('uses a custom timeout', () => {
    const sdk = new FlagSdk({
      sdkKey: mockSdkKey,
      envId: mockEnvId,
      timeout: 10000,
    });

    expect(sdk['timeout']).toBe(10000);
  });
});

describe('SDK: Single Evaluation', () => {
  let sdk: FlagSdk;

  beforeEach(() => {
    sdk = new FlagSdk({
      sdkKey: mockSdkKey,
      envId: mockEnvId,
    });
  });

  test('sends POST to the correct endpoint', async () => {
    const fetchSpy = jest.spyOn(global, 'fetch');
    fetchSpy.mockResolvedValue(jsonResponse(singleResult));

    await sdk.evaluate('flag-key');

    const url = getFetchCall(fetchSpy)[0] as string;

    expect(url).toContain('/v1/evaluate');
  });

  test('sends the correct Authorization header', async () => {
    const fetchSpy = jest.spyOn(global, 'fetch');
    fetchSpy.mockResolvedValue(jsonResponse(singleResult));

    await sdk.evaluate('flag-key');

    const [, init] = getFetchCall(fetchSpy);
    const headers = init?.headers as Record<string, string>;

    expect(headers.Authorization).toBe(`SdkKey ${mockSdkKey}`);
  });

  test('sends the correct Content-Type header', async () => {
    const fetchSpy = jest.spyOn(global, 'fetch');
    fetchSpy.mockResolvedValue(jsonResponse(singleResult));

    await sdk.evaluate('flag-key');

    const [, init] = getFetchCall(fetchSpy);
    const headers = init?.headers as Record<string, string>;

    expect(headers['Content-Type']).toBe('application/json');
  });

  test('includes the correct envId query parameter', async () => {
    const fetchSpy = jest.spyOn(global, 'fetch');
    fetchSpy.mockResolvedValue(jsonResponse(singleResult));

    await sdk.evaluate('flag-key');

    const url = new URL(getFetchCall(fetchSpy)[0] as string);

    expect(url.searchParams.get('envId')).toBe(mockEnvId);
  });

  test('sends the correct request body', async () => {
    const fetchSpy = jest.spyOn(global, 'fetch');
    fetchSpy.mockResolvedValue(jsonResponse(singleResult));

    await sdk.evaluate('flag-key', {
      userId: 'user-1',
    });

    const [, init] = getFetchCall(fetchSpy);
    const body = parseRequestBody(init);

    expect(body).toEqual({
      flagKey: 'flag-key',
      context: {
        userId: 'user-1',
      },
    });
  });

  test('defaults context to an empty object', async () => {
    const fetchSpy = jest.spyOn(global, 'fetch');
    fetchSpy.mockResolvedValue(jsonResponse(singleResult));

    await sdk.evaluate('flag-key');

    const [, init] = getFetchCall(fetchSpy);
    const body = parseRequestBody(init);

    expect(body.context).toEqual({});
  });

  test('returns the expected EvaluationResult', async () => {
    const fetchSpy = jest.spyOn(global, 'fetch');
    fetchSpy.mockResolvedValue(jsonResponse(singleResult));

    const result = await sdk.evaluate('flag-key');

    expect(result).toEqual(singleResult);
  });

  test('rejects an empty flag key', async () => {
    await expect(sdk.evaluate('')).rejects.toThrow(SdkError);
  });

  test('rejects a whitespace-only flag key', async () => {
    await expect(sdk.evaluate('   ')).rejects.toThrow(SdkError);
  });

  test('does not make a request for an invalid flag key', async () => {
    const fetchSpy = jest.spyOn(global, 'fetch');

    await expect(sdk.evaluate('')).rejects.toThrow(SdkError);

    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

describe('SDK: Batch Evaluation', () => {
  let sdk: FlagSdk;

  beforeEach(() => {
    sdk = new FlagSdk({
      sdkKey: mockSdkKey,
      envId: mockEnvId,
    });
  });

  test('sends POST to the correct endpoint', async () => {
    const fetchSpy = jest.spyOn(global, 'fetch');
    fetchSpy.mockResolvedValue(jsonResponse(batchResult));

    await sdk.batchEvaluate(['flag-key-1']);

    const url = getFetchCall(fetchSpy)[0] as string;

    expect(url).toContain('/v1/batch-evaluate');
  });

  test('sends the correct Authorization header', async () => {
    const fetchSpy = jest.spyOn(global, 'fetch');
    fetchSpy.mockResolvedValue(jsonResponse(batchResult));

    await sdk.batchEvaluate(['flag-key-1']);

    const [, init] = getFetchCall(fetchSpy);
    const headers = init?.headers as Record<string, string>;

    expect(headers.Authorization).toBe(`SdkKey ${mockSdkKey}`);
  });

  test('includes the correct envId query parameter', async () => {
    const fetchSpy = jest.spyOn(global, 'fetch');
    fetchSpy.mockResolvedValue(jsonResponse(batchResult));

    await sdk.batchEvaluate(['flag-key-1']);

    const url = new URL(getFetchCall(fetchSpy)[0] as string);

    expect(url.searchParams.get('envId')).toBe(mockEnvId);
  });

  test('sends the correct batch request body', async () => {
    const fetchSpy = jest.spyOn(global, 'fetch');
    fetchSpy.mockResolvedValue(jsonResponse(batchResult));

    await sdk.batchEvaluate(['flag-key-1', 'flag-key-2'], { userId: 'user-1' });

    const [, init] = getFetchCall(fetchSpy);
    const body = parseRequestBody(init);

    expect(body).toEqual({
      flagKeys: ['flag-key-1', 'flag-key-2'],
      context: {
        userId: 'user-1',
      },
    });
  });

  test('deduplicates repeated keys before sending the request', async () => {
    const fetchSpy = jest.spyOn(global, 'fetch');
    fetchSpy.mockResolvedValue(jsonResponse(batchResult));

    await sdk.batchEvaluate(['flag-key-1', 'flag-key-1', 'flag-key-2']);

    const [, init] = getFetchCall(fetchSpy);
    const body = parseRequestBody(init);

    expect(body.flagKeys).toEqual(['flag-key-1', 'flag-key-2']);
  });

  test('defaults context to an empty object', async () => {
    const fetchSpy = jest.spyOn(global, 'fetch');
    fetchSpy.mockResolvedValue(jsonResponse(batchResult));

    await sdk.batchEvaluate(['flag-key-1']);

    const [, init] = getFetchCall(fetchSpy);
    const body = parseRequestBody(init);

    expect(body.context).toEqual({});
  });

  test('returns the expected BatchEvaluationResponse', async () => {
    const fetchSpy = jest.spyOn(global, 'fetch');
    fetchSpy.mockResolvedValue(jsonResponse(batchResult));

    const result = await sdk.batchEvaluate(['flag-key-1', 'flag-key-2']);

    expect(result).toEqual(batchResult);
  });

  test('rejects an empty array of flag keys', async () => {
    await expect(sdk.batchEvaluate([])).rejects.toThrow(SdkError);
  });

  test('does not make a request for an empty array of flag keys', async () => {
    const fetchSpy = jest.spyOn(global, 'fetch');

    await expect(sdk.batchEvaluate([])).rejects.toThrow(SdkError);

    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

describe('SDK: Error Handling', () => {
  let sdk: FlagSdk;

  beforeEach(() => {
    sdk = new FlagSdk({
      sdkKey: mockSdkKey,
      envId: mockEnvId,
    });
  });

  test.each([
    [400, 'Bad Request'],
    [401, 'Unauthorized'],
    [403, 'Forbidden'],
    [404, 'Not Found'],
    [429, 'Too Many Requests'],
    [500, 'Internal Server Error'],
    [503, 'Service Unavailable'],
  ])('handles HTTP %i responses', async (status, statusText) => {
    const fetchSpy = jest.spyOn(global, 'fetch');

    fetchSpy.mockResolvedValue(
      new Response(
        JSON.stringify({
          message: 'API request failed',
        }),
        {
          status,
          statusText,
          headers: {
            'Content-Type': 'application/json',
          },
        },
      ),
    );

    await expect(sdk.evaluate('flag-key')).rejects.toMatchObject({
      code: `API_ERROR_${status}`,
    });
  });

  test('handles empty error response bodies', async () => {
    const fetchSpy = jest.spyOn(global, 'fetch');

    fetchSpy.mockResolvedValue(
      new Response('', {
        status: 400,
        statusText: 'Bad Request',
      }),
    );

    await expect(sdk.evaluate('flag-key')).rejects.toMatchObject({
      code: 'API_ERROR_400',
    });
  });

  test('handles malformed error response bodies', async () => {
    const fetchSpy = jest.spyOn(global, 'fetch');

    fetchSpy.mockResolvedValue(
      new Response('not-valid-json', {
        status: 400,
        statusText: 'Bad Request',
      }),
    );

    await expect(sdk.evaluate('flag-key')).rejects.toMatchObject({
      code: 'API_ERROR_400',
    });
  });

  test('handles non-string API error messages', async () => {
    const fetchSpy = jest.spyOn(global, 'fetch');

    fetchSpy.mockResolvedValue(
      jsonResponse(
        {
          message: 123,
        },
        400,
      ),
    );

    await expect(sdk.evaluate('flag-key')).rejects.toBeInstanceOf(SdkError);
  });

  test('does not expose SDK credentials in API error messages', async () => {
    const fetchSpy = jest.spyOn(global, 'fetch');

    fetchSpy.mockResolvedValue(
      jsonResponse(
        {
          message: 'Invalid request',
        },
        400,
      ),
    );

    let caughtError: unknown;

    try {
      await sdk.evaluate('flag-key');
    } catch (error) {
      caughtError = error;
    }

    expect(caughtError).toBeInstanceOf(SdkError);
    expect((caughtError as Error).message).not.toContain(mockSdkKey);
  });
});

describe('SDK: Timeout & Network Handling', () => {
  let sdk: FlagSdk;

  beforeEach(() => {
    sdk = new FlagSdk({
      sdkKey: mockSdkKey,
      envId: mockEnvId,
    });
  });

  test('handles timeout through AbortSignal', async () => {
    jest.useFakeTimers();

    const timeoutSdk = new FlagSdk({
      sdkKey: mockSdkKey,
      envId: mockEnvId,
      timeout: 100,
    });

    const fetchSpy = jest.spyOn(global, 'fetch');

    fetchSpy.mockImplementation((_input, init) => {
      return new Promise<Response>((_resolve, reject) => {
        const signal = init?.signal;

        if (!signal) {
          reject(new Error('Missing AbortSignal'));
          return;
        }

        signal.addEventListener(
          'abort',
          () => {
            reject(new DOMException('Aborted', 'AbortError'));
          },
          { once: true },
        );
      });
    });

    const request = timeoutSdk.evaluate('flag-key');
    const assertion = expect(request).rejects.toMatchObject({
      code: 'REQUEST_TIMEOUT',
    });
    await jest.advanceTimersByTimeAsync(100);
    await assertion;
  });

  test('handles ordinary network failures', async () => {
    const fetchSpy = jest.spyOn(global, 'fetch');

    fetchSpy.mockRejectedValue(new Error('Network error'));

    await expect(sdk.evaluate('flag-key')).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
    });
  });

  test('does not expose raw network error messages', async () => {
    const fetchSpy = jest.spyOn(global, 'fetch');

    fetchSpy.mockRejectedValue(new Error(`Connection failed: ${mockSdkKey}`));

    let caughtError: unknown;

    try {
      await sdk.evaluate('flag-key');
    } catch (error) {
      caughtError = error;
    }

    expect(caughtError).toBeInstanceOf(SdkError);
    expect((caughtError as Error).message).not.toContain(mockSdkKey);
  });

  test('cleans up timeout resources after a successful request', async () => {
    jest.useFakeTimers();

    const fetchSpy = jest.spyOn(global, 'fetch');

    fetchSpy.mockResolvedValue(jsonResponse(singleResult));

    await sdk.evaluate('flag-key');

    expect(jest.getTimerCount()).toBe(0);
  });

  test('cleans up timeout resources after a network failure', async () => {
    jest.useFakeTimers();

    const fetchSpy = jest.spyOn(global, 'fetch');

    fetchSpy.mockRejectedValue(new Error('Network error'));

    await expect(sdk.evaluate('flag-key')).rejects.toThrow(SdkError);

    expect(jest.getTimerCount()).toBe(0);
  });
});
