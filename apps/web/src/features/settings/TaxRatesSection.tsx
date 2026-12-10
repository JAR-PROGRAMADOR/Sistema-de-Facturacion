import { useState } from 'react';
import { Button } from '../../shared/auth/Button';
import { Field } from '../../shared/ui/Field';
import { Input } from '../../shared/ui/Input';
import { NumberInput } from '../../shared/ui/NumberInput';
import { Spinner } from '../../shared/ui/Spinner';
import { useToast } from '../../shared/ui/Toast';
import { ApiError } from '../../shared/api/error';
import { useTaxRates, useCreateTaxRate, useUpdateTaxRate, type TaxRate } from './api';
import { useTranslation } from 'react-i18next';

interface Props {
  companyId: string;
  isPlatform: boolean;
}

export function TaxRatesSection({ companyId, isPlatform }: Props) {
  const { t } = useTranslation();
  const { push } = useToast();
  const query = useTaxRates(companyId, isPlatform);

  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [newRate, setNewRate] = useState<number | undefined>(undefined);

  const createMutation = useCreateTaxRate(companyId, isPlatform);

  const handleCreate = async () => {
    const rate = newRate;
    if (!newName.trim() || rate === undefined || !Number.isFinite(rate) || rate < 0 || rate > 100) {
      push('error', t('settings.taxRates.validation'));
      return;
    }
    try {
      await createMutation.mutateAsync({ name: newName.trim(), rate });
      push('success', t('settings.taxRates.created'));
      setAdding(false);
      setNewName('');
      setNewRate(undefined);
    } catch (err) {
      push('error', err instanceof ApiError ? err.message : t('settings.taxRates.createError'));
    }
  };

  if (query.isLoading) return <div className="center"><Spinner /></div>;
  if (query.isError || !query.data)
    return <p className="field__error">{t('settings.taxRates.loadError')}</p>;

  return (
    <section className="card" style={{ marginTop: 16 }}>
      <header className="page-header">
        <div>
          <h2>{t('settings.taxRates.title')}</h2>
          <p className="muted">
            {t('settings.taxRates.subtitle')}
          </p>
        </div>
        <Button onClick={() => setAdding(true)}>{t('settings.taxRates.add')}</Button>
      </header>

      {adding && (
        <div className="grid-2" style={{ marginBottom: 12 }}>
          <Field label={t('settings.taxRates.name')}>
            <Input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder={t('settings.taxRates.namePlaceholder')} />
          </Field>
          <Field label={t('settings.taxRates.rate')}>
            <NumberInput
              value={newRate}
              onValueChange={setNewRate}
              min={0}
              max={100}
              placeholder="16"
              allowEmpty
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
              <th>{t('settings.taxRates.tableName')}</th>
              <th>{t('settings.taxRates.tableRate')}</th>
              <th>{t('settings.taxRates.tableDefault')}</th>
              <th>{t('settings.taxRates.tableStatus')}</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {query.data.map((tr) => (
              <TaxRateRow
                key={tr.id}
                tr={tr}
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

function TaxRateRow({
  tr,
  companyId,
  isPlatform,
  onOk,
  onError,
}: {
  tr: TaxRate;
  companyId: string;
  isPlatform: boolean;
  onOk: (m: string) => void;
  onError: (m: string) => void;
}) {
  const { t } = useTranslation();
  const update = useUpdateTaxRate(companyId, isPlatform, tr.id);

  const handleUpdate = async (patch: { name?: string; rate?: number; isDefault?: boolean; isActive?: boolean }, msg: string) => {
    try {
      await update.mutateAsync(patch);
      onOk(msg);
    } catch (err) {
      onError(err instanceof ApiError ? err.message : t('settings.taxRates.updateError'));
    }
  };

  return (
    <tr>
      <td><strong>{tr.name}</strong></td>
      <td>{tr.rate.toFixed(2)}%</td>
      <td>
        {tr.is_default ? (
          <span className="badge">{t('settings.taxRates.defaultBadge')}</span>
        ) : (
          <Button
            variant="ghost"
            onClick={() => handleUpdate({ isDefault: true }, t('settings.taxRates.defaultUpdated'))}
            disabled={!tr.is_active || update.isPending}
          >
            {t('settings.taxRates.mark')}
          </Button>
        )}
      </td>
      <td>
        <span className={`status status--${tr.is_active ? 'ok' : 'off'}`}>
          {tr.is_active ? t('settings.taxRates.active') : t('settings.taxRates.inactive')}
        </span>
      </td>
      <td>
        <Button
          variant={tr.is_active ? 'danger' : 'primary'}
          onClick={() =>
            handleUpdate(
              { isActive: !tr.is_active },
              tr.is_active ? t('settings.taxRates.deactivated') : t('settings.taxRates.activated'),
            )
          }
          disabled={update.isPending}
        >
          {tr.is_active ? t('settings.taxRates.deactivate') : t('settings.taxRates.activate')}
        </Button>
      </td>
    </tr>
  );
}