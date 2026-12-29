import { z } from 'zod';

export const createFlagSchema = z.object({
  name: z.string().trim().min(1, 'Flag name is required.'),
  key: z
    .string()
    .min(1, 'Flag key is required.')
    .max(63, 'Flag key must be 63 characters or less.')
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use lowercase letters, numbers, and single hyphens.'),
  description: z.string().max(500, 'Description must be 500 characters or fewer.'),
  enabled: z.boolean(),
  defaultValue: z.boolean(),
});

export const updateFlagSchema = z.object({
  name: z.string().trim().min(1, 'Flag name is required.'),
  description: z.string().max(500, 'Description must be 500 characters or fewer.'),
  enabled: z.boolean(),
  defaultValue: z.boolean(),
});
