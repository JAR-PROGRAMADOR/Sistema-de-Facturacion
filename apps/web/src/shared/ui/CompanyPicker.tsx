import { useActiveCompany } from '../auth/ActiveCompanyContext';
import { useTranslation } from 'react-i18next';

export function CompanyPicker() {
  const { t } = useTranslation();
  const { isPlatform, companyId, companies, setCompanyId, isLoading } = useActiveCompany();

  if (!isPlatform) return null;
  if (isLoading) return <span className="muted">{t('companyPicker.loading')}</span>;
  if (companies.length === 0) {
    return <span className="muted">{t('companyPicker.none')}</span>;
  }

  return (
    <label className="company-picker">
      <span className="muted">{t('companyPicker.label')}</span>
      <select
        className="input"
        value={companyId ?? ''}
        onChange={(e) => setCompanyId(e.target.value)}
      >
        {companies.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>
    </label>
  );
}