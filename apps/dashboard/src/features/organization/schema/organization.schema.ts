import { z } from 'zod';

export const createOrganizationSchema = z.object({
  name: z.string().trim().min(1, 'Organization name is required.'),
  slug: z
    .string()
    .min(1, 'Organization slug is required.')
    .max(63, 'Slug must be 63 characters or less.')
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use lowercase letters, numbers, and hyphens only.'),
});

export type CreateOrganizationFormValues = z.infer<typeof createOrganizationSchema>;
