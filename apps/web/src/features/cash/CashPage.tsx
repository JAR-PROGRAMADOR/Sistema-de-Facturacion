import { useState } from 'react';
import { ApiError } from '../../shared/api/error';
import { Button } from '../../shared/auth/Button';
import { useActiveCompany } from '../../shared/auth/ActiveCompanyContext';
import { NumberInput } from '../../shared/ui/NumberInput';
import { Spinner } from '../../shared/ui/Spinner';
import { useToast } from '../../shared/ui/Toast';
import { useCashMovement, useCloseCash, useOpenCash, useOpenCashSession } from './api';
import { useTranslation } from 'react-i18next';

export function CashPage() {
  const { t, i18n } = useTranslation();
  const { push } = useToast();
  const { companyId, isPlatform, isLoading: companyLoading } = useActiveCompany();
  const sessionQuery = useOpenCashSession(companyId, isPlatform);
  const session = sessionQuery.data ?? null;
  const openCash = useOpenCash(companyId, isPlatform);
  const closeCash = useCloseCash(companyId, isPlatform, session?.id ?? '');
  const movement = useCashMovement(companyId, isPlatform, session?.id ?? '');
  const [openingAmount, setOpeningAmount] = useState(0);
  const [closingAmount, setClosingAmount] = useState(0);
  const [movementType, setMovementType] = useState<'INGRESO' | 'EGRESO'>('INGRESO');
  const [movementAmount, setMovementAmount] = useState(0);
  const [reason, setReason] = useState('');

  const handleOpen = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      await openCash.mutateAsync(Number(openingAmount));
      push('success', t('cash.opened'));
    } catch (error) {
      push('error', error instanceof ApiError ? error.message : t('cash.openError'));
    }
  };

  const handleMovement = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      await movement.mutateAsync({ type: movementType, amount: Number(movementAmount), reason: reason.trim() });
      setMovementAmount(0);
      setReason('');
      push('success', t('cash.movementRegistered'));
    } catch (error) {
      push('error', error instanceof ApiError ? error.message : t('cash.movementError'));
    }
  };

  const handleClose = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      const closed = await closeCash.mutateAsync(Number(closingAmount));
      push('success', t('cash.closed', { amount: closed.closing_amount_expected?.toFixed(2) ?? '0.00' }));
    } catch (error) {
      push('error', error instanceof ApiError ? error.message : t('cash.closeError'));
    }
  };

  if (companyLoading || sessionQuery.isLoading) return <div className="center"><Spinner /></div>;
  if (!companyId) return <section className="card"><h1>{t('cash.title')}</h1><p className="muted">{t('cash.selectCompany')}</p></section>;
  if (sessionQuery.isError) return <section className="card"><p className="field__error">{t('cash.loadError')}</p></section>;

  if (!session) {
    return (
      <section className="card">
        <header className="page-header"><div><h1>{t('cash.openTitle')}</h1><p className="muted">{t('cash.openSubtitle')}</p></div></header>
        <form className="modal__body" onSubmit={handleOpen}>
          <label className="field"><span>{t('cash.initialFund')}</span><NumberInput value={openingAmount} onValueChange={(v) => setOpeningAmount(v ?? 0)} /></label>
          <Button type="submit" disabled={openCash.isPending}>{openCash.isPending ? t('cash.opening') : t('cash.open')}</Button>
        </form>
      </section>
    );
  }

  return (
    <div className="stack">
      <section className="card">
        <header className="page-header"><div><h1>{t('cash.openTitle2')}</h1><p className="muted">{t('cash.openedAt', { date: new Date(session.opened_at).toLocaleString(i18n.language) })}</p></div><span className="status status--ok">{t('cash.openBadge')}</span></header>
        <p>{t('cash.initialFundLabel')} <strong>{session.opening_amount.toFixed(2)}</strong></p>
      </section>
      <section className="card">
        <h2>{t('cash.manualMovement')}</h2>
        <form className="grid-2" onSubmit={handleMovement}>
          <label className="field"><span>{t('cash.type')}</span><select className="input" value={movementType} onChange={(event) => setMovementType(event.target.value as 'INGRESO' | 'EGRESO')}><option value="INGRESO">{t('cash.typeIn')}</option><option value="EGRESO">{t('cash.typeOut')}</option></select></label>
          <label className="field"><span>{t('cash.amount')}</span><NumberInput value={movementAmount} onValueChange={(v) => setMovementAmount(v ?? 0)} min={0.01} /></label>
          <label className="field"><span>{t('cash.reason')}</span><input className="input" value={reason} onChange={(event) => setReason(event.target.value)} required maxLength={255} /></label>
          <div><Button type="submit" disabled={movement.isPending || !reason.trim()}>{t('cash.registerMovement')}</Button></div>
        </form>
      </section>
      <section className="card">
        <h2>{t('cash.closeTitle')}</h2>
        <form className="grid-2" onSubmit={handleClose}>
          <label className="field"><span>{t('cash.countedAmount')}</span><NumberInput value={closingAmount} onValueChange={(v) => setClosingAmount(v ?? 0)} /></label>
          <div><Button variant="danger" type="submit" disabled={closeCash.isPending}>{closeCash.isPending ? t('cash.closing') : t('cash.close')}</Button></div>
        </form>
      </section>
    </div>
  );
}
