import { useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { confirmPasswordReset } from './api';
import { Field } from '../../shared/ui/Field';
import { Input } from '../../shared/ui/Input';
import { AuthLayout } from '../../shared/ui/AuthLayout';
import { useToast } from '../../shared/ui/Toast';

const buildSchema = (t: TFunction) =>
  z
    .object({
      password: z
        .string()
        .min(12, t('auth.reset.min12'))
        .regex(/[A-Z]/, t('auth.reset.uppercase'))
        .regex(/[a-z]/, t('auth.reset.lowercase'))
        .regex(/[0-9]/, t('auth.reset.digit'))
        .regex(/[^A-Za-z0-9]/, t('auth.reset.symbol')),
      confirm: z.string(),
    })
    .refine((v) => v.password === v.confirm, {
      path: ['confirm'],
      message: t('auth.reset.mismatch'),
    });

type FormValues = z.infer<ReturnType<typeof buildSchema>>;

export function ResetPasswordPage() {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const nav = useNavigate();
  const { push } = useToast();
  const schema = useMemo(() => buildSchema(t), [t]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = handleSubmit(async (v) => {
    if (!token) {
      push('error', t('auth.reset.invalidLink'));
      return;
    }
    try {
      await confirmPasswordReset(token, v.password);
      push('success', t('auth.reset.updated'));
      nav('/login', { replace: true });
    } catch {
      push('error', t('auth.reset.linkInvalidOrExpired'));
    }
  });

  return (
    <AuthLayout>
      <form className="card auth-card" onSubmit={onSubmit} noValidate>
        <h1>{t('auth.reset.title')}</h1>

        {!token && (
          <p role="alert" className="field__error">
            {t('auth.reset.missingToken')}
          </p>
        )}

        <Field label={t('auth.reset.newPassword')} error={errors.password?.message}>
          <Input
            type="password"
            autoComplete="new-password"
            autoFocus
            {...register('password')}
          />
        </Field>

        <Field label={t('auth.reset.confirmPassword')} error={errors.confirm?.message}>
          <Input type="password" autoComplete="new-password" {...register('confirm')} />
        </Field>

        <button className="button" type="submit" disabled={isSubmitting || !token}>
          {isSubmitting ? t('auth.reset.saving') : t('auth.reset.submit')}
        </button>

        <p className="muted" style={{ textAlign: 'center' }}>
          <Link to="/login">{t('auth.reset.backToLogin')}</Link>
        </p>
      </form>
    </AuthLayout>
  );
}
