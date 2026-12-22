'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useState } from 'react';
import { useForm } from '@tanstack/react-form';
import { redirect } from 'next/navigation';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { LoginFormValues } from '@/features/auth/schema/login.schema';
import { loginSchema } from '@/features/auth/schema/login.schema';

function getErrorMessage(error: unknown): string {
  if (typeof error === 'string') return error;
  if (
    error !== null &&
    typeof error === 'object' &&
    'message' in error &&
    typeof error.message === 'string'
  ) {
    return error.message;
  }

  return 'Invalid value';
}

const defaultValues: LoginFormValues = {
  email: '',
  password: '',
};

export default function LoginPage() {
  const { state, login: authLogin } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);
  const [passwordVisible, setPasswordVisible] = useState(false);

  const form = useForm({
    defaultValues,
    validators: {
      onSubmit: loginSchema,
    },
    onSubmit: async ({ value }) => {
      let loginSucceeded = false;

      try {
        await authLogin(value.email, value.password);
        loginSucceeded = true;
      } catch {
        setServerError('Invalid email or password');
      }

      if (loginSucceeded) {
        redirect('/');
      }
    },
  });

  return (
    <main className="min-h-screen bg-background antialiased">
      <div className="grid min-h-screen grid-cols-1 lg:grid-cols-[3fr_2fr]">
        <section className="relative hidden min-h-screen flex-col justify-between overflow-hidden bg-brand px-12 py-10 text-white lg:flex xl:px-16">
          <div className="absolute inset-0 overflow-hidden">
            <div className="absolute -right-50 -top-50 size-130 rounded-full border-2 border-white/10" />
            <div className="absolute -right-34 -top-34 size-90 rounded-full border-2 border-white/10" />
            <div className="absolute inset-0 bg-linear-to-br from-white/10 via-transparent to-black/10" />
          </div>

          <div className="relative z-10">
            <Image
              src="/brand/logo-auth.svg"
              alt="SquidFlag"
              width={160}
              height={64}
              priority
              className="h-auto w-52"
            />
          </div>

          <div className="relative z-10 max-w-xl pb-12">
            <p className="mb-5 text-sm font-medium uppercase tracking-[0.2em] text-white/60">
              Feature flag management
            </p>

            <h1 className="text-4xl font-semibold leading-[1.15] tracking-tight xl:text-5xl">
              Ship with confidence.
              <br />
              Control every release.
            </h1>

            <p className="mt-6 max-w-md text-base leading-7 text-white/70">
              Manage feature flags, control rollouts, and deliver better experiences without slowing
              down your development workflow.
            </p>
          </div>

          <div className="relative z-10 flex items-center justify-between border-t-2 border-white/15 pt-6 text-xs text-white/50">
            <span>SquidFlag</span>
            <span>Feature flags, under control.</span>
          </div>
        </section>

        <section className="flex min-h-screen items-center justify-center px-6 py-12 sm:px-10 lg:px-12 xl:px-16">
          <div className="w-full max-w-100">
            <div className="mb-10 lg:hidden">
              <Image
                src="/brand/logo-light.svg"
                alt="SquidFlag"
                width={140}
                height={56}
                priority
                className="h-auto w-36 dark:invert"
              />
            </div>

            <div className="mb-5">
              <h2 className="text-3xl font-semibold tracking-tight">Welcome back</h2>

              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Sign in to manage feature flags for your applications.
              </p>
            </div>

            {serverError && (
              <div
                role="alert"
                className="mb-6 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
              >
                {serverError}
              </div>
            )}

            <form
              onSubmit={(event) => {
                event.preventDefault();
                void form.handleSubmit();
              }}
              className="space-y-5"
            >
              <form.Field name="email">
                {(field) => (
                  <div className="space-y-2">
                    <Label className="pl-1" htmlFor={field.name}>
                      Email address
                    </Label>

                    <Input
                      id={field.name}
                      name={field.name}
                      type="email"
                      autoComplete="email"
                      placeholder="you@example.com"
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(event) => field.handleChange(event.target.value)}
                      className="h-11 rounded-lg px-3"
                    />

                    {field.state.meta.errors.length > 0 && (
                      <p className="text-sm text-destructive">
                        {getErrorMessage(field.state.meta.errors[0])}
                      </p>
                    )}
                  </div>
                )}
              </form.Field>

              <form.Field name="password">
                {(field) => (
                  <div className="space-y-2">
                    <Label className="pl-1" htmlFor={field.name}>
                      Password
                    </Label>

                    <div className="relative">
                      <Input
                        id={field.name}
                        name={field.name}
                        type={passwordVisible ? 'text' : 'password'}
                        autoComplete="current-password"
                        placeholder="Enter your password"
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        onChange={(event) => field.handleChange(event.target.value)}
                        className="h-11 rounded-lg px-3 pr-11"
                      />

                      <button
                        type="button"
                        onClick={() => setPasswordVisible((visible) => !visible)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
                        aria-label={passwordVisible ? 'Hide password' : 'Show password'}
                        aria-pressed={passwordVisible}
                      >
                        {passwordVisible ? (
                          <EyeOff className="size-4 cursor-pointer" />
                        ) : (
                          <Eye className="size-4 cursor-pointer" />
                        )}
                      </button>
                    </div>

                    {field.state.meta.errors.length > 0 && (
                      <p className="text-sm text-destructive">
                        {getErrorMessage(field.state.meta.errors[0])}
                      </p>
                    )}
                  </div>
                )}
              </form.Field>

              <form.Subscribe selector={(formState) => formState.isSubmitting}>
                {(isSubmitting) => (
                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    className="h-11 w-full rounded-lg text-sm font-medium"
                  >
                    {isSubmitting ? 'Signing in...' : 'Sign in'}
                  </Button>
                )}
              </form.Subscribe>

              <p className="pt-3 text-center text-sm text-muted-foreground">
                Don&apos;t have an account?{' '}
                <Link
                  href="/register"
                  className="font-medium text-primary underline-offset-4 hover:underline"
                >
                  Create account
                </Link>
              </p>
            </form>
          </div>
        </section>
      </div>
    </main>
  );
}
