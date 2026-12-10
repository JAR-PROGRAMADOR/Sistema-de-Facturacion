import { useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { ApiError } from '../../shared/api/error';
import { Button } from '../../shared/auth/Button';
import { useAuth } from '../../shared/auth/AuthProvider';
import { useActiveCompany } from '../../shared/auth/ActiveCompanyContext';
import { Spinner } from '../../shared/ui/Spinner';
import { AuthLayout } from '../../shared/ui/AuthLayout';
import { useToast } from '../../shared/ui/Toast';
import { useActivateLicense, useLicenseStatus } from './api';
import { useTranslation } from 'react-i18next';

export function LicenseGate() {
  const { t } = useTranslation();
  const { isPlatform, companyId } = useActiveCompany();
  const { signOut } = useAuth();
  const { push } = useToast();
  const navigate = useNavigate();
  const statusQuery = useLicenseStatus(companyId);
  const activate = useActivateLicense(companyId);
  const [key, setKey] = useState('');

  if (isPlatform) return <Outlet />;
  if (statusQuery.isLoading) return <div className="center"><Spinner /></div>;

  if (statusQuery.data?.company.active && statusQuery.data.user.active) return <Outlet />;

  const status = statusQuery.data;
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      const result = await activate.mutateAsync(key.trim());
      setKey('');
      push(
        'success',
        result.scope === 'both'
          ? t('licenseGate.bothActivated')
          : result.scope === 'company'
            ? t('licenseGate.companyActivated')
            : t('licenseGate.userActivated'),
      );
    } catch (error) {
      push('error', error instanceof ApiError ? error.message : t('licenseGate.activateError'));
    }
  };

  const signOutAndGoToLogin = () => void signOut().then(() => navigate('/login', { replace: true }));

  return (
    <AuthLayout>
      <section className="card auth-card">
        <h1>{t('licenseGate.title')}</h1>
        <p>{t('licenseGate.blocked')}</p>
        {statusQuery.isError && (
          <p className="field__error">
            {t('licenseGate.verifyError')}
            {statusQuery.error instanceof ApiError ? `: ${statusQuery.error.message}` : '.'} {t('licenseGate.verifyErrorRetry')}
          </p>
        )}
        <div className="grid-2">
          <div><span className="muted">{t('licenseGate.companyLicense')}</span><div><strong>{status?.company.active ? t('licenseGate.active') : t('licenseGate.pending')}</strong></div></div>
          <div><span className="muted">{t('licenseGate.userLicense')}</span><div><strong>{status?.user.active ? t('licenseGate.active') : t('licenseGate.pending')}</strong></div></div>
        </div>
        <p className="muted">
          {t('licenseGate.needCodes')}
        </p>
        <form className="stack" onSubmit={submit}>
          <label className="field"><span>{t('licenseGate.codeLabel')}</span><input className="input" value={key} onChange={(event) => setKey(event.target.value.replace(/\D/g, '').slice(0, 6))} required minLength={6} maxLength={6} pattern="[0-9]{6}" inputMode="numeric" autoComplete="one-time-code" placeholder="123456" /></label>
          <Button type="submit" disabled={activate.isPending}>{activate.isPending ? t('licenseGate.activating') : t('licenseGate.activate')}</Button>
        </form>
        {statusQuery.isError && (
          <Button variant="ghost" onClick={() => void statusQuery.refetch()}>{t('licenseGate.retry')}</Button>
        )}
        <Button variant="ghost" onClick={signOutAndGoToLogin}>{t('licenseGate.signOut')}</Button>
      </section>
    </AuthLayout>
  );
}
