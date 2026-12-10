import { useState } from 'react';
import { ApiError } from '../../shared/api/error';
import { useActiveCompany } from '../../shared/auth/ActiveCompanyContext';
import { Spinner } from '../../shared/ui/Spinner';
import { useAuditLogs } from './api';
import { useTranslation } from 'react-i18next';

export function AuditPage() {
  const { t, i18n } = useTranslation();
  const { companyId, isPlatform, isLoading: companyLoading } = useActiveCompany();
  const [action, setAction] = useState('');
  const [result, setResult] = useState('');
  const query = useAuditLogs(companyId, isPlatform, action, result);

  if (companyLoading || query.isLoading) return <div className="center"><Spinner /></div>;
  if (!companyId) return <section className="card"><h1>{t('audit.title')}</h1><p className="muted">{t('audit.selectCompany')}</p></section>;
  if (query.isError) return <section className="card"><p className="field__error">{query.error instanceof ApiError ? query.error.message : t('audit.loadError')}</p></section>;

  const items = query.data?.items ?? [];
  return (
    <section className="card">
      <header className="page-header"><div><h1>{t('audit.title')}</h1><p className="muted">{t('audit.count', { total: query.data?.total ?? 0 })}</p></div></header>
      <div className="filters">
        <label className="field"><span>{t('audit.actionFilter')}</span><input className="input" value={action} onChange={(event) => setAction(event.target.value)} placeholder="auth.login, sale.created…" /></label>
        <label className="field"><span>{t('audit.resultFilter')}</span><select className="input" value={result} onChange={(event) => setResult(event.target.value)}><option value="">{t('audit.resultAll')}</option><option value="OK">{t('audit.resultOk')}</option><option value="ERROR">{t('audit.resultError')}</option></select></label>
      </div>
      {items.length === 0 ? <p className="muted">{t('audit.noEvents')}</p> : (
        <div className="table-wrap"><table className="table">
          <thead><tr><th>{t('audit.tableDate')}</th><th>{t('audit.tableUser')}</th><th>{t('audit.tableAction')}</th><th>{t('audit.tableResource')}</th><th>{t('audit.tableResult')}</th><th>{t('audit.tableIp')}</th></tr></thead>
          <tbody>{items.map((entry) => (
            <tr key={entry.id}>
              <td>{new Date(entry.created_at).toLocaleString(i18n.language)}</td>
              <td>{entry.user_name || entry.user_id || t('audit.systemUser')}</td>
              <td>{entry.action}</td>
              <td>{entry.resource_type ? `${entry.resource_type}${entry.resource_id ? ` · ${entry.resource_id}` : ''}` : '—'}</td>
              <td><span className={`status ${entry.result === 'OK' ? 'status--ok' : 'status--off'}`}>{entry.result}</span></td>
              <td>{entry.ip || '—'}</td>
            </tr>
          ))}</tbody>
        </table></div>
      )}
    </section>
  );
}
