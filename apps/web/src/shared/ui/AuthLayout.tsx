import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ChartBar, Receipt, ShieldCheck } from '@phosphor-icons/react';
import { Logo } from './Logo';
import { LANGUAGES } from '../../i18n';

// Pantallas de autenticación (patrón Hero + Features de la skill UI/UX Pro
// Max): a la izquierda un panel de marca con titular, propuesta de valor y
// tres funciones clave; a la derecha el formulario. En móvil el panel se
// oculta y la tarjeta muestra su propio logo. No cambia la lógica de ningún
// formulario: solo el diseño que lo envuelve.
export function AuthLayout({ children }: { children: ReactNode }) {
  const { t, i18n } = useTranslation();
  const features = [
    {
      icon: Receipt,
      title: t('auth.heroFeatureInvoices'),
      text: t('auth.heroFeatureInvoicesText'),
    },
    {
      icon: ChartBar,
      title: t('auth.heroFeatureSales'),
      text: t('auth.heroFeatureSalesText'),
    },
    {
      icon: ShieldCheck,
      title: t('auth.heroFeatureLicenses'),
      text: t('auth.heroFeatureLicensesText'),
    },
  ];

  return (
    <main className="auth-shell">
      <aside className="auth-hero">
        <Logo size={44} />
        <p className="auth-hero__title">
          {t('auth.heroTitle')}
        </p>
        <p className="auth-hero__subtitle">
          {t('auth.heroSubtitle')}
        </p>
        <ul className="auth-hero__features">
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <li key={feature.title}>
                <span className="auth-hero__feature-icon">
                  <Icon size={20} weight="regular" aria-hidden="true" />
                </span>
                <span className="auth-hero__feature-text">
                  <strong>{feature.title}</strong>
                  <span>{feature.text}</span>
                </span>
              </li>
            );
          })}
        </ul>
      </aside>
      <div className="auth-form">
        <div className="auth-lang">
          <select
            value={i18n.resolvedLanguage}
            onChange={(e) => void i18n.changeLanguage(e.target.value)}
            aria-label={t('language')}
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label}
              </option>
            ))}
          </select>
        </div>
        <div className="auth-brand">
          <Logo size={44} />
          <p className="auth-brand__title">
            {t('auth.heroTitle')}
          </p>
        </div>
        {children}
      </div>
    </main>
  );
}
