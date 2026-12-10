import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link } from 'react-router-dom';
import { Trans, useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { apiFetch } from '../../shared/api/client';
import { Field } from '../../shared/ui/Field';
import { Input } from '../../shared/ui/Input';
import { AuthLayout } from '../../shared/ui/AuthLayout';
import { useToast } from '../../shared/ui/Toast';

const buildSchema = (t: TFunction) =>
  z
    .object({
      name: z.string().trim().min(1, t('auth.register.companyNameRequired')).max(120),
      fullName: z.string().trim().min(1, t('auth.register.yourNameRequired')).max(120),
      email: z.string().trim().email(t('auth.register.emailInvalid')),
      password: z.string().min(12, t('auth.register.passwordMin')).max(128),
      passwordConfirmation: z.string(),
      hasRegistrationLicense: z.boolean().optional(),
      licenseKey: z.string().trim().optional(),
    })
    .refine((values) => values.password === values.passwordConfirmation, {
      message: t('auth.register.passwordsMismatch'),
      path: ['passwordConfirmation'],
    })
    .refine((values) => !values.hasRegistrationLicense || /^\d{6}$/.test(values.licenseKey ?? ''), {
      message: t('auth.register.code6'),
      path: ['licenseKey'],
    });

type FormValues = z.infer<ReturnType<typeof buildSchema>>;
type RegisterResponse = { data: { company: { id: string; name: string }; licenseActivated: boolean; message: string } };

export function RegisterPage() {
  const { t } = useTranslation();
  const { push } = useToast();
  const [registrationResult, setRegistrationResult] = useState<RegisterResponse['data'] | null>(null);
  const schema = useMemo(() => buildSchema(t), [t]);
  const {
    register,
    watch,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { hasRegistrationLicense: false } });
  const hasRegistrationLicense = watch('hasRegistrationLicense');

  const onSubmit = handleSubmit(async (formValues) => {
    try {
      const response = await apiFetch<RegisterResponse>('/auth/register', {
        method: 'POST',
        body: {
          name: formValues.name,
          fullName: formValues.fullName,
          email: formValues.email,
          password: formValues.password,
          licenseKey: formValues.hasRegistrationLicense ? formValues.licenseKey : undefined,
        },
        skipAuth: true,
      });
      setRegistrationResult(response.data);
    } catch (error) {
      push('error', error instanceof Error ? error.message : t('auth.register.failed'));
    }
  });

  return (
    <AuthLayout>
      <form className="card auth-card" onSubmit={onSubmit} noValidate>
        {registrationResult ? (
          <>
            <h1>{t('auth.register.createdTitle')}</h1>
            <p className="auth-note">
              <Trans
                i18nKey="auth.register.createdCompany"
                values={{ name: registrationResult.company.name }}
                components={{ strong: <strong /> }}
              />{' '}
              {registrationResult.licenseActivated
                ? t('auth.register.licenseActivated')
                : t('auth.register.licensePending')}
            </p>
            {!registrationResult.licenseActivated && <p className="auth-note">{t('auth.register.noTrial')}</p>}
            <Link className="auth-primary-link" to="/login">{t('auth.register.goToLogin')}</Link>
          </>
        ) : (
          <>
            <h1>{t('auth.register.title')}</h1>
            <p className="auth-note">{t('auth.register.note')}</p>

            <Field label={t('auth.register.companyName')} error={errors.name?.message}>
              <Input autoComplete="organization" autoFocus {...register('name')} />
            </Field>

            <Field label={t('auth.register.yourName')} error={errors.fullName?.message}>
              <Input autoComplete="name" {...register('fullName')} />
            </Field>

            <Field label={t('auth.register.email')} error={errors.email?.message}>
              <Input type="email" autoComplete="email" {...register('email')} />
            </Field>

            <Field label={t('auth.register.password')} error={errors.password?.message} hint={t('auth.register.passwordHint')}>
              <Input type="password" autoComplete="new-password" {...register('password')} />
            </Field>

            <Field label={t('auth.register.confirmPassword')} error={errors.passwordConfirmation?.message}>
              <Input type="password" autoComplete="new-password" {...register('passwordConfirmation')} />
            </Field>

            <label className="auth-license-toggle">
              <input type="checkbox" {...register('hasRegistrationLicense')} />
              <span>{t('auth.register.hasCode')}</span>
            </label>

            {hasRegistrationLicense && (
              <Field
                label={t('auth.register.codeLabel')}
                error={errors.licenseKey?.message}
                hint={t('auth.register.codeHint')}
              >
                <Input autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} placeholder="123456" {...register('licenseKey')} />
              </Field>
            )}

            <button type="submit" disabled={isSubmitting}>
              {isSubmitting ? t('auth.register.submitting') : t('auth.register.submit')}
            </button>
            <p className="muted" style={{ textAlign: 'center' }}>
              {t('auth.register.haveAccount')} <Link to="/login">{t('auth.register.signIn')}</Link>
            </p>
          </>
        )}
      </form>
    </AuthLayout>
  );
}
