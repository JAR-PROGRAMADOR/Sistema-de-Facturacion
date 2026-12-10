import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

export function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <main className="auth-shell auth-shell--simple">
      <div className="card auth-card" style={{ textAlign: 'center' }}>
        <h1>404</h1>
        <p>{t('notFound.message')}</p>
        <p>
          <Link to="/">{t('notFound.backHome')}</Link>
        </p>
      </div>
    </main>
  );
}