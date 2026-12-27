import z from 'zod';

export const createProjectSchema = z.object({
  name: z.string().trim().min(1, 'Project name is required.'),
  slug: z
    .string()
    .min(1, 'Project slug is required.')
    .max(63, 'Project slug must be 63 characters or less.')
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use lowercase letters, numbers, and hyphens only.'),
});
export const renameProjectSchema = createProjectSchema;
