import { useState } from 'react';
import { Button } from '../../shared/auth/Button';
import { Field } from '../../shared/ui/Field';
import { Input } from '../../shared/ui/Input';
import { Spinner } from '../../shared/ui/Spinner';
import { useToast } from '../../shared/ui/Toast';
import { ApiError } from '../../shared/api/error';
import {
  usePaymentMethods,
  useCreatePaymentMethod,
  useUpdatePaymentMethod,
  type PaymentMethod,
} from './api';
import { useTranslation } from 'react-i18next';

interface Props {
  companyId: string;
  isPlatform: boolean;
}

export function PaymentMethodsSection({ companyId, isPlatform }: Props) {
  const { t } = useTranslation();
  const { push } = useToast();
  const query = usePaymentMethods(companyId, isPlatform);

  const [adding, setAdding] = useState(false);
  const [newCode, setNewCode] = useState('');
  const [newName, setNewName] = useState('');

  const createMutation = useCreatePaymentMethod(companyId, isPlatform);

  const handleCreate = async () => {
    const code = newCode.trim().toUpperCase().replace(/\s+/g, '_');
    if (!code || !newName.trim()) {
      push('error', t('settings.paymentMethods.validation'));
      return;
    }
    try {
      await createMutation.mutateAsync({ code, name: newName.trim() });
      push('success', t('settings.paymentMethods.created'));
      setAdding(false);
      setNewCode('');
      setNewName('');
    } catch (err) {
      push('error', err instanceof ApiError ? err.message : t('settings.paymentMethods.createError'));
    }
  };

  if (query.isLoading) return <div className="center"><Spinner /></div>;
  if (query.isError || !query.data)
    return <p className="field__error">{t('settings.paymentMethods.loadError')}</p>;

  return (
    <section className="card" style={{ marginTop: 16 }}>
      <header className="page-header">
        <div>
          <h2>{t('settings.paymentMethods.title')}</h2>
          <p className="muted">{t('settings.paymentMethods.subtitle')}</p>
        </div>
        <Button onClick={() => setAdding(true)}>{t('settings.paymentMethods.add')}</Button>
      </header>

      {adding && (
        <div className="grid-2" style={{ marginBottom: 12 }}>
          <Field label={t('settings.paymentMethods.code')}>
            <Input
              value={newCode}
              onChange={(e) => setNewCode(e.target.value)}
              placeholder="PAYPAL"
            />
          </Field>
          <Field label={t('settings.paymentMethods.name')}>
            <Input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="PayPal"
            />
          </Field>
          <div className="row-actions" style={{ gridColumn: '1 / -1' }}>
            <Button variant="ghost" onClick={() => setAdding(false)}>{t('common.cancel')}</Button>
            <Button onClick={handleCreate} disabled={createMutation.isPending}>
              {createMutation.isPending ? t('common.creating') : t('common.create')}
            </Button>
          </div>
        </div>
      )}

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>{t('settings.paymentMethods.tableCode')}</th>
              <th>{t('settings.paymentMethods.tableName')}</th>
              <th>{t('settings.paymentMethods.tableStatus')}</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {query.data.map((pm) => (
              <PaymentMethodRow
                key={pm.id}
                pm={pm}
                companyId={companyId}
                isPlatform={isPlatform}
                onError={(m) => push('error', m)}
                onOk={(m) => push('success', m)}
              />
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function PaymentMethodRow({
  pm,
  companyId,
  isPlatform,
  onOk,
  onError,
}: {
  pm: PaymentMethod;
  companyId: string;
  isPlatform: boolean;
  onOk: (m: string) => void;
  onError: (m: string) => void;
}) {
  const { t } = useTranslation();
  const update = useUpdatePaymentMethod(companyId, isPlatform, pm.id);

  const handleToggle = async () => {
    try {
      await update.mutateAsync({ isActive: !pm.is_active });
      onOk(pm.is_active ? t('settings.paymentMethods.deactivated') : t('settings.paymentMethods.activated'));
    } catch (err) {
      onError(err instanceof ApiError ? err.message : t('settings.paymentMethods.updateError'));
    }
  };

  return (
    <tr>
      <td><code>{pm.code}</code></td>
      <td>{pm.name}</td>
      <td>
        <span className={`status status--${pm.is_active ? 'ok' : 'off'}`}>
          {pm.is_active ? t('settings.paymentMethods.active') : t('settings.paymentMethods.inactive')}
        </span>
      </td>
      <td>
        <Button
          variant={pm.is_active ? 'danger' : 'primary'}
          onClick={handleToggle}
          disabled={update.isPending}
        >
          {pm.is_active ? t('settings.paymentMethods.deactivate') : t('settings.paymentMethods.activate')}
        </Button>
      </td>
    </tr>
  );
}