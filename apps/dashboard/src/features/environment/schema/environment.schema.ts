import { z } from 'zod';

export const createEnvironmentSchema = z.object({
  name: z.string().trim().min(1, 'Environment name is required').max(100),
  key: z
    .string()
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use lowercase letters, numbers, and single hyphens.')
    .max(63, 'Key must be 63 characters or fewer'),
});

export const renameEnvironmentSchema = z.object({
  name: z.string().trim().min(1, 'Environment name is required').max(100),
});
