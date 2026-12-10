import { useTranslation } from 'react-i18next';
export function Spinner({ size = 20 }: { size?: number }) {
  const { t } = useTranslation();
  return (
    <span
      className="spinner"
      style={{ width: size, height: size }}
      role="status"
      aria-label={t('a11y.loading')}
    />
  );
}