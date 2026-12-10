import { useState } from 'react';
import { ApiError } from '../../shared/api/error';
import { Button } from '../../shared/auth/Button';
import { useActiveCompany } from '../../shared/auth/ActiveCompanyContext';
import { NumberInput } from '../../shared/ui/NumberInput';
import { Spinner } from '../../shared/ui/Spinner';
import { useToast } from '../../shared/ui/Toast';
import { useUsers } from '../users/api';
import {
  useCompanyLicenses,
  useIssueCompanyLicense,
  useIssueRegistrationLicense,
  useIssueUserLicense,
  useSetLicenseStatus,
  useUserLicenses,
} from './api';
import { useTranslation } from 'react-i18next';

function formatDate(value: string | null, lng: string): string {
  return value ? new Date(value).toLocaleString(lng) : '—';
}

type DurationUnit = 'minutes' | 'days';

const MAX_MINUTES = 43_200; // 30 días en minutos
const MAX_DAYS = 3_650; // 10 años en días

function clampDuration(value: number, unit: DurationUnit): number {
  const max = unit === 'minutes' ? MAX_MINUTES : MAX_DAYS;
  if (!Number.isFinite(value)) return 1;
  return Math.min(Math.max(Math.trunc(value), 1), max);
}

function toDurationSeconds(value: number, unit: DurationUnit): number {
  const clamped = clampDuration(value, unit);
  return unit === 'minutes' ? clamped * 60 : clamped * 86_400;
}

function DurationField({ label, value, unit, onChange }: {
  label: string;
  value: number;
  unit: DurationUnit;
  onChange: (value: number, unit: DurationUnit) => void;
}) {
  const { t } = useTranslation();
  return (
    <label className="field">
      <span>{label}</span>
      <span style={{ display: 'flex', gap: 8 }}>
        <NumberInput
          style={{ flex: 1, minWidth: 0 }}
          value={value}
          onValueChange={(v) => onChange(v ?? 1, unit)}
          decimals={0}
          min={1}
          max={unit === 'minutes' ? MAX_MINUTES : MAX_DAYS}
        />
        <select
          className="input"
          style={{ width: 'auto', flex: 'none' }}
          value={unit}
          onChange={(event) => {
            const nextUnit = event.target.value as DurationUnit;
            onChange(clampDuration(value, nextUnit), nextUnit);
          }}
        >
          <option value="minutes">{t('licenses.minutes')}</option>
          <option value="days">{t('licenses.days')}</option>
        </select>
      </span>
    </label>
  );
}

export function LicensesPage() {
  const { t, i18n } = useTranslation();
  const { push } = useToast();
  const { companyId, isPlatform, isLoading: companyLoading } = useActiveCompany();
  const [companyDays, setCompanyDays] = useState(365);
  const [companyUnit, setCompanyUnit] = useState<DurationUnit>('days');
  const [maxUsers, setMaxUsers] = useState(5);
  const [userDays, setUserDays] = useState(365);
  const [userUnit, setUserUnit] = useState<DurationUnit>('days');
  const [registrationDays, setRegistrationDays] = useState(365);
  const [registrationUnit, setRegistrationUnit] = useState<DurationUnit>('days');
  const [userId, setUserId] = useState('');
  const [issuedKey, setIssuedKey] = useState<{ key: string; label: string } | null>(null);

  const usersQuery = useUsers(companyId, isPlatform, 1, 100);
  const companyLicenses = useCompanyLicenses(companyId);
  const userLicenses = useUserLicenses(companyId, userId);
  const createCompany = useIssueCompanyLicense(companyId);
  const createRegistration = useIssueRegistrationLicense();
  const createUser = useIssueUserLicense(companyId, userId);
  const changeCompanyStatus = useSetLicenseStatus(companyId, 'company');
  const changeUserStatus = useSetLicenseStatus(companyId, 'user', userId);
  const users = (usersQuery.data?.items ?? []).filter((user) => user.status === 'ACTIVO');
  const allLoading = companyLoading || usersQuery.isLoading || companyLicenses.isLoading;

  const submitCompanyLicense = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!companyId) return;
    try {
      const result = await createCompany.mutateAsync({ durationSeconds: toDurationSeconds(companyDays, companyUnit), maxUsers: Number(maxUsers) });
      setIssuedKey({ key: result.key, label: t('licenses.companyCodeLabel') });
      push('success', t('licenses.companyIssued'));
    } catch (error) {
      push('error', error instanceof ApiError ? error.message : t('licenses.issueError'));
    }
  };

  const submitUserLicense = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!companyId || !userId) return;
    try {
      const result = await createUser.mutateAsync({ durationSeconds: toDurationSeconds(userDays, userUnit) });
      setIssuedKey({ key: result.key, label: t('licenses.userCodeLabel') });
      push('success', t('licenses.userIssued'));
    } catch (error) {
      push('error', error instanceof ApiError ? error.message : t('licenses.issueUserError'));
    }
  };

  const submitRegistrationLicense = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      const result = await createRegistration.mutateAsync({
        durationSeconds: toDurationSeconds(registrationDays, registrationUnit),
        maxUsers: Number(maxUsers),
      });
      setIssuedKey({ key: result.key, label: t('licenses.registrationCodeLabel') });
      push('success', t('licenses.registrationIssued'));
    } catch (error) {
      push('error', error instanceof ApiError ? error.message : t('licenses.issueRegistrationError'));
    }
  };

  const updateStatus = async (scope: 'company' | 'user', licenseId: string, status: 'SUSPENDIDA' | 'REVOCADA') => {
    try {
      await (scope === 'company' ? changeCompanyStatus : changeUserStatus).mutateAsync({ licenseId, status });
      push('success', status === 'SUSPENDIDA' ? t('licenses.suspended') : t('licenses.revoked'));
    } catch (error) {
      push('error', error instanceof ApiError ? error.message : t('licenses.statusError'));
    }
  };

  if (!isPlatform) return <section className="card"><h1>{t('licenses.title')}</h1><p className="muted">{t('licenses.platformOnly')}</p></section>;
  if (allLoading) return <div className="center"><Spinner /></div>;

  return (
    <div className="stack">
      <section className="card">
        <header className="page-header"><div><h1>{t('licenses.title')}</h1><p className="muted">{t('licenses.subtitle')}</p></div></header>
        {issuedKey && (
          <div className="field" style={{ marginBottom: 20 }}>
            <strong>{issuedKey.label}</strong>
            <code style={{ display: 'block', overflowWrap: 'anywhere', padding: 12, background: '#11161d', color: '#ffffff', border: '1px solid #2f3a48', borderRadius: 10, fontSize: 28, fontWeight: 700, letterSpacing: 8, textAlign: 'center' }}>{issuedKey.key}</code>
            <Button variant="ghost" onClick={() => setIssuedKey(null)}>{t('licenses.hideCode')}</Button>
          </div>
        )}
        <p className="muted">{t('licenses.registrationNote')}</p>
      </section>

      <section className="card">
        <h2>{t('licenses.newRegistration')}</h2>
        <p className="muted">{t('licenses.newRegistrationText')}</p>
        <form className="grid-2" onSubmit={submitRegistrationLicense}>
          <DurationField label={t('licenses.validity')} value={registrationDays} unit={registrationUnit} onChange={(value, unit) => { setRegistrationDays(value); setRegistrationUnit(unit); }} />
          <label className="field"><span>{t('licenses.maxUsers')}</span><NumberInput value={maxUsers} onValueChange={(v) => setMaxUsers(v ?? 1)} decimals={0} min={1} max={100000} /></label>
          <div><Button type="submit" disabled={createRegistration.isPending}>{createRegistration.isPending ? t('licenses.issuing') : t('licenses.issueRegistration')}</Button></div>
        </form>
      </section>

      {!companyId ? (
        <section className="card"><h2>{t('licenses.companyLicenses')}</h2><p className="muted">{t('licenses.selectCompanyHint')}</p></section>
      ) : (
        <>
      <section className="card">
        <h2>{t('licenses.issueCompany')}</h2>
        <form className="grid-2" onSubmit={submitCompanyLicense}>
          <DurationField label={t('licenses.validityCompany')} value={companyDays} unit={companyUnit} onChange={(value, unit) => { setCompanyDays(value); setCompanyUnit(unit); }} />
          <label className="field"><span>{t('licenses.maxUsers')}</span><NumberInput value={maxUsers} onValueChange={(v) => setMaxUsers(v ?? 1)} decimals={0} min={1} max={100000} /></label>
          <div><Button type="submit" disabled={createCompany.isPending}>{createCompany.isPending ? t('licenses.issuing') : t('licenses.issueCompany')}</Button></div>
        </form>
      </section>

      <section className="card">
        <h2>{t('licenses.companyLicensesList')}</h2>
        {companyLicenses.isError ? <p className="field__error">{t('licenses.loadError')}</p> : (companyLicenses.data?.length ?? 0) === 0 ? <p className="muted">{t('licenses.noLicenses')}</p> : (
          <div className="table-wrap"><table className="table">
            <thead><tr><th>{t('licenses.tableStatus')}</th><th>{t('licenses.tableStart')}</th><th>{t('licenses.tableExpires')}</th><th>{t('licenses.tableQuota')}</th><th>{t('licenses.tableActions')}</th></tr></thead>
            <tbody>{companyLicenses.data!.map((license) => (
              <tr key={license.id}>
                <td>{license.status}</td><td>{formatDate(license.starts_at, i18n.language)}</td><td>{formatDate(license.expires_at, i18n.language)}</td><td>{license.max_users}</td>
                <td className="row-actions"><Button variant="ghost" disabled={license.status === 'REVOCADA' || changeCompanyStatus.isPending} onClick={() => void updateStatus('company', license.id, 'SUSPENDIDA')}>{t('licenses.suspend')}</Button><Button variant="danger" disabled={license.status === 'REVOCADA' || changeCompanyStatus.isPending} onClick={() => void updateStatus('company', license.id, 'REVOCADA')}>{t('licenses.revoke')}</Button></td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </section>

      <section className="card">
        <h2>{t('licenses.userLicenses')}</h2>
        <form className="grid-2" onSubmit={submitUserLicense}>
          <label className="field"><span>{t('licenses.user')}</span><select className="input" value={userId} onChange={(event) => setUserId(event.target.value)}><option value="">{t('licenses.selectUser')}</option>{users.map((user) => <option key={user.id} value={user.id}>{user.fullName} · {user.email}</option>)}</select></label>
          <DurationField label={t('licenses.validity')} value={userDays} unit={userUnit} onChange={(value, unit) => { setUserDays(value); setUserUnit(unit); }} />
          <div><Button type="submit" disabled={!userId || createUser.isPending}>{createUser.isPending ? t('licenses.issuing') : t('licenses.issueUser')}</Button></div>
        </form>
        {userId && (userLicenses.isLoading ? <div className="center"><Spinner /></div> : userLicenses.isError ? <p className="field__error">{t('licenses.userLoadError')}</p> : (
          <div className="table-wrap" style={{ marginTop: 16 }}><table className="table">
            <thead><tr><th>{t('licenses.tableStatus')}</th><th>{t('licenses.tableStart')}</th><th>{t('licenses.tableExpires')}</th><th>{t('licenses.tableActions')}</th></tr></thead>
            <tbody>{(userLicenses.data ?? []).map((license) => (
              <tr key={license.id}>
                <td>{license.status}</td><td>{formatDate(license.starts_at, i18n.language)}</td><td>{formatDate(license.expires_at, i18n.language)}</td>
                <td className="row-actions"><Button variant="ghost" disabled={license.status === 'REVOCADA' || changeUserStatus.isPending} onClick={() => void updateStatus('user', license.id, 'SUSPENDIDA')}>{t('licenses.suspend')}</Button><Button variant="danger" disabled={license.status === 'REVOCADA' || changeUserStatus.isPending} onClick={() => void updateStatus('user', license.id, 'REVOCADA')}>{t('licenses.revoke')}</Button></td>
              </tr>
            ))}</tbody>
          </table></div>
        ))}
      </section>
        </>
      )}
    </div>
  );
}
