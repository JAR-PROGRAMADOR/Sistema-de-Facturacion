import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { useAuth } from '../../shared/auth/AuthProvider';
import { ApiError } from '../../shared/api/error';
import { useToast } from '../../shared/ui/Toast';
import { Field } from '../../shared/ui/Field';
import { Input } from '../../shared/ui/Input';
import { AuthLayout } from '../../shared/ui/AuthLayout';

const buildSchema = (t: TFunction) =>
  z.object({
    email: z.string().trim().email(t('auth.login.emailInvalid')),
    password: z.string().min(1, t('auth.login.passwordRequired')),
    totp: z.string().trim().optional(),
  });

type FormValues = z.infer<ReturnType<typeof buildSchema>>;

export function LoginPage() {
  const { t } = useTranslation();
  const { signIn } = useAuth();
  const { push } = useToast();
  const nav = useNavigate();
  const loc = useLocation() as { state?: { from?: string } };
  const [requiresTwoFactor, setRequiresTwoFactor] = useState(false);
  const schema = useMemo(() => buildSchema(t), [t]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = handleSubmit(async (values) => {
    if (requiresTwoFactor && !values.totp?.trim()) {
      push('error', t('auth.login.enterCode'));
      return;
    }
    try {
      await signIn(values.email, values.password, values.totp || undefined);
      nav(loc.state?.from ?? '/', { replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.code === 'TWO_FACTOR_REQUIRED') {
        setRequiresTwoFactor(true);
        return;
      }
      const msg =
        err instanceof Error ? err.message : t('auth.login.failed');
      push('error', msg);
    }
  });

  return (
    <AuthLayout>
      <form className="card auth-card" onSubmit={onSubmit} noValidate>
        <h1>{t('auth.login.title')}</h1>

        <Field label={t('auth.login.email')} error={errors.email?.message}>
          <Input type="email" autoComplete="email" autoFocus {...register('email')} />
        </Field>

        <Field label={t('auth.login.password')} error={errors.password?.message}>
          <Input type="password" autoComplete="current-password" {...register('password')} />
        </Field>

        {requiresTwoFactor && (
          <>
            <p className="auth-step-hint">{t('auth.login.twoFactorHint')}</p>
            <Field label={t('auth.login.twoFactorCode')} error={errors.totp?.message}>
              <Input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                required
                autoFocus
                {...register('totp')}
              />
            </Field>
          </>
        )}

        <button type="submit" disabled={isSubmitting}>
          {isSubmitting ? t('auth.login.submitting') : requiresTwoFactor ? t('auth.login.verify') : t('auth.login.submit')}
        </button>

        <p className="muted" style={{ textAlign: 'center' }}>
          <Link to="/recuperar">{t('auth.login.forgot')}</Link>
        </p>
        <p className="auth-signup-link">
          {t('auth.login.newHere')} <Link to="/registro">{t('auth.login.createAccount')}</Link>
        </p>
      </form>
    </AuthLayout>
  );
}
