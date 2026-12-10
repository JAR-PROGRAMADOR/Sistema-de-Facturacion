import { useActiveCompany } from '../../shared/auth/ActiveCompanyContext';
import { Spinner } from '../../shared/ui/Spinner';
import { TaxRatesSection } from './TaxRatesSection';
import { PaymentMethodsSection } from './PaymentMethodsSection';
import { useTranslation } from 'react-i18next';

export function SettingsPage() {
  const { t } = useTranslation();
  const { companyId, isPlatform, isLoading } = useActiveCompany();

  if (isLoading) return <div className="center"><Spinner /></div>;
  if (!companyId) {
    return (
      <section className="card">
        <h1>{t('settings.title')}</h1>
        <p className="muted">{t('settings.selectCompany')}</p>
      </section>
    );
  }

  return (
    <section>
      <header className="page-header">
        <div>
          <h1>{t('settings.heading')}</h1>
          <p className="muted">
            {t('settings.subtitle')}
          </p>
        </div>
      </header>

      <TaxRatesSection companyId={companyId} isPlatform={isPlatform} />
      <PaymentMethodsSection companyId={companyId} isPlatform={isPlatform} />
    </section>
  );
}