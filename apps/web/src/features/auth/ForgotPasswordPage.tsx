import { useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { Field } from '../../shared/ui/Field';
import { Input } from '../../shared/ui/Input';
import { AuthLayout } from '../../shared/ui/AuthLayout';
import { useToast } from '../../shared/ui/Toast';

const buildSchema = (t: TFunction) =>
  z.object({ email: z.string().trim().email(t('auth.forgot.emailInvalid')) });
type FormValues = z.infer<ReturnType<typeof buildSchema>>;

async function requestPasswordReset(email: string) {
  const response = await fetch('/api/auth/forgot-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  });

  if (!response.ok) {
    throw new Error('Password reset request failed.');
  }
}

export function ForgotPasswordPage() {
  const { t } = useTranslation();
  const { push } = useToast();
  const schema = useMemo(() => buildSchema(t), [t]);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, isSubmitSuccessful },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = handleSubmit(async (v) => {
    try {
      await requestPasswordReset(v.email);
      // La respuesta es siempre la misma por diseño (no revela si el correo existe).
    } catch {
      push('error', t('auth.forgot.failed'));
    }
  });

  return (
    <AuthLayout>
      <form className="card auth-card" onSubmit={onSubmit} noValidate>
        <h1>{t('auth.forgot.title')}</h1>

        {isSubmitSuccessful ? (
          <p>{t('auth.forgot.sent')}</p>
        ) : (
          <>
            <Field label={t('auth.forgot.email')} error={errors.email?.message}>
              <Input type="email" autoComplete="email" autoFocus {...register('email')} />
            </Field>
            <button type="submit" disabled={isSubmitting}>
              {isSubmitting ? t('auth.forgot.submitting') : t('auth.forgot.submit')}
            </button>
          </>
        )}

        <p className="muted" style={{ textAlign: 'center' }}>
          <Link to="/login">{t('auth.forgot.backToLogin')}</Link>
        </p>
      </form>
    </AuthLayout>
  );
}
