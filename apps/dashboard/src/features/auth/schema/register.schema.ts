import { z } from 'zod';

export const registerSchema = z
  .object({
    email: z.email('Enter a valid email address'),
    password: z.string().min(1, 'Password is required'),
    passwordConfirmation: z.string().min(1, 'Please confirm your password'),
  })
  .refine((values) => values.password === values.passwordConfirmation, {
    message: 'Passwords do not match',
    path: ['passwordConfirmation'],
  });

export type RegisterFormValues = z.infer<typeof registerSchema>;
