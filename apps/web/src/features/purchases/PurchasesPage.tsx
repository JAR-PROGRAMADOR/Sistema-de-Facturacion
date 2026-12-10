import { useState } from 'react';
import { ApiError } from '../../shared/api/error';
import { Button } from '../../shared/auth/Button';
import { useActiveCompany } from '../../shared/auth/ActiveCompanyContext';
import { NumberInput } from '../../shared/ui/NumberInput';
import { Spinner } from '../../shared/ui/Spinner';
import { useToast } from '../../shared/ui/Toast';
import { useProducts, type Product } from '../products/api';
import { useSuppliers } from '../suppliers/api';
import { usePaymentMethods } from '../settings/api';
import { useCancelPurchase, useCreatePurchase, usePurchases } from './api';
import { useTranslation } from 'react-i18next';

interface PurchaseLine {
  product: Product;
  quantity: number;
  unitCost: number;
}

export function PurchasesPage() {
  const { t, i18n } = useTranslation();
  const { push } = useToast();
  const { companyId, isPlatform, isLoading: companyLoading } = useActiveCompany();
  const [supplierId, setSupplierId] = useState('');
  const [paymentMethodId, setPaymentMethodId] = useState('');
  const [productId, setProductId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [unitCost, setUnitCost] = useState(0);
  const [notes, setNotes] = useState('');
  const [cart, setCart] = useState<PurchaseLine[]>([]);
  const [cancelingId, setCancelingId] = useState('');
  const [cancelReason, setCancelReason] = useState('');

  const productsQuery = useProducts(companyId, isPlatform);
  const suppliersQuery = useSuppliers(companyId, isPlatform, '');
  const paymentMethodsQuery = usePaymentMethods(companyId ?? '', isPlatform);
  const purchasesQuery = usePurchases(companyId, isPlatform);
  const createPurchase = useCreatePurchase(companyId, isPlatform);
  const cancelPurchase = useCancelPurchase(companyId, isPlatform);
  const products = (productsQuery.data?.items ?? []).filter((product) => product.isActive && product.trackStock);
  const suppliers = (suppliersQuery.data?.items ?? []).filter((supplier) => supplier.is_active);
  const paymentMethods = (paymentMethodsQuery.data ?? []).filter((method) => method.is_active);

  const selectProduct = (id: string) => {
    setProductId(id);
    const product = products.find((item) => item.id === id);
    setUnitCost(product?.cost ?? product?.price ?? 0);
  };

  const addLine = () => {
    const product = products.find((item) => item.id === productId);
    if (!product || quantity <= 0 || unitCost < 0) return;
    setCart((current) => {
      const existing = current.find((line) => line.product.id === product.id);
      if (existing) return current.map((line) => line.product.id === product.id ? { ...line, quantity: line.quantity + quantity, unitCost } : line);
      return [...current, { product, quantity, unitCost }];
    });
    setProductId('');
    setQuantity(1);
    setUnitCost(0);
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supplierId || cart.length === 0) return;
    try {
      await createPurchase.mutateAsync({
        supplierId,
        paymentMethodId: paymentMethodId || null,
        notes: notes.trim() || null,
        items: cart.map((line) => ({ productId: line.product.id, quantity: line.quantity, unitCost: line.unitCost })),
      });
      push('success', t('purchases.registered'));
      setCart([]);
      setNotes('');
      setPaymentMethodId('');
    } catch (error) {
      push('error', error instanceof ApiError ? error.message : t('purchases.registerError'));
    }
  };

  const cancel = async (purchaseId: string) => {
    if (cancelReason.trim().length < 3) return;
    try {
      await cancelPurchase.mutateAsync({ purchaseId, reason: cancelReason.trim() });
      setCancelingId('');
      setCancelReason('');
      push('success', t('purchases.cancelled'));
    } catch (error) {
      push('error', error instanceof ApiError ? error.message : t('purchases.cancelError'));
    }
  };

  if (companyLoading || productsQuery.isLoading || suppliersQuery.isLoading || purchasesQuery.isLoading) return <div className="center"><Spinner /></div>;
  if (!companyId) return <section className="card"><h1>{t('purchases.title')}</h1><p className="muted">{t('purchases.selectCompany')}</p></section>;
  const error = productsQuery.error ?? suppliersQuery.error ?? purchasesQuery.error;
  if (error) return <section className="card"><p className="field__error">{error instanceof ApiError ? error.message : t('purchases.loadError')}</p></section>;

  return (
    <div className="stack">
      <section className="card">
        <header className="page-header"><div><h1>{t('purchases.heading')}</h1><p className="muted">{t('purchases.subtitle')}</p></div></header>
        <form className="stack" onSubmit={submit}>
          <label className="field"><span>{t('purchases.supplier')}</span><select className="input" value={supplierId} onChange={(event) => setSupplierId(event.target.value)} required><option value="">{t('purchases.selectSupplier')}</option>{suppliers.map((supplier) => <option key={supplier.id} value={supplier.id}>{supplier.name}</option>)}</select></label>
          <div className="grid-2">
            <label className="field"><span>{t('purchases.paymentMethod')}</span><select className="input" value={paymentMethodId} onChange={(event) => setPaymentMethodId(event.target.value)}><option value="">{paymentMethodsQuery.isLoading ? t('purchases.loadingMethods') : t('purchases.pendingMethod')}</option>{paymentMethods.map((method) => <option key={method.id} value={method.id}>{method.name}</option>)}</select>{paymentMethodsQuery.isError && <span className="field__hint">{t('purchases.methodsLoadError')}</span>}</label>
            <label className="field"><span>{t('purchases.product')}</span><select className="input" value={productId} onChange={(event) => selectProduct(event.target.value)}><option value="">{t('purchases.selectProduct')}</option>{products.map((product) => <option key={product.id} value={product.id}>{product.sku} · {product.name}</option>)}</select></label>
            <label className="field"><span>{t('purchases.quantity')}</span><NumberInput value={quantity} onValueChange={(v) => setQuantity(v ?? 0)} decimals={3} /></label>
            <label className="field"><span>{t('purchases.unitCost')}</span><NumberInput value={unitCost} onValueChange={(v) => setUnitCost(v ?? 0)} /></label>
            <div className="field"><span>&nbsp;</span><Button type="button" variant="ghost" onClick={addLine} disabled={!productId || quantity <= 0}>{t('purchases.addLine')}</Button></div>
          </div>
          <div className="table-wrap"><table className="table">
            <thead><tr><th>SKU</th><th>{t('purchases.tableProduct')}</th><th>{t('purchases.tableQuantity')}</th><th>{t('purchases.tableCost')}</th><th>{t('purchases.tableAmount')}</th><th></th></tr></thead>
            <tbody>{cart.map((line) => <tr key={line.product.id}><td>{line.product.sku}</td><td>{line.product.name}</td><td>{line.quantity}</td><td>{line.unitCost.toFixed(2)}</td><td>{(line.unitCost * line.quantity).toFixed(2)}</td><td><Button type="button" variant="ghost" onClick={() => setCart((items) => items.filter((item) => item.product.id !== line.product.id))}>{t('purchases.remove')}</Button></td></tr>)}</tbody>
          </table></div>
          <label className="field"><span>{t('purchases.notes')}</span><textarea className="input" rows={2} maxLength={1000} value={notes} onChange={(event) => setNotes(event.target.value)} /></label>
          <div><Button type="submit" disabled={!supplierId || !cart.length || createPurchase.isPending}>{createPurchase.isPending ? t('purchases.submitting') : t('purchases.submit')}</Button></div>
        </form>
      </section>

      <section className="card">
        <header className="page-header"><div><h2>{t('purchases.recent')}</h2><p className="muted">{t('purchases.count', { total: purchasesQuery.data?.total ?? 0 })}</p></div></header>
        {(purchasesQuery.data?.items.length ?? 0) === 0 ? <p className="muted">{t('purchases.noPurchases')}</p> : (
          <div className="table-wrap"><table className="table">
            <thead><tr><th>{t('purchases.tableDate')}</th><th>{t('purchases.tableSupplier')}</th><th>{t('purchases.tablePaymentMethod')}</th><th>{t('purchases.tableStatus')}</th><th>{t('purchases.tableTotal')}</th><th>{t('purchases.tableCancel')}</th></tr></thead>
            <tbody>{purchasesQuery.data!.items.map((purchase) => (
              <tr key={purchase.id}>
                <td>{new Date(purchase.received_at).toLocaleString(i18n.language)}</td><td>{purchase.supplier_name}</td><td>{purchase.payment_method_name ?? t('purchases.pendingMethod')}</td><td>{purchase.status}</td><td>{purchase.currency} {purchase.total.toFixed(2)}</td>
                <td>{purchase.status === 'ANULADA' ? '—' : cancelingId === purchase.id ? (
                  <div className="stack"><input className="input" value={cancelReason} onChange={(event) => setCancelReason(event.target.value)} placeholder={t('purchases.cancelReasonPlaceholder')} /><Button variant="danger" onClick={() => void cancel(purchase.id)} disabled={cancelPurchase.isPending || cancelReason.trim().length < 3}>{t('common.confirm')}</Button><Button variant="ghost" onClick={() => setCancelingId('')}>{t('common.cancel')}</Button></div>
                ) : <Button variant="danger" onClick={() => { setCancelingId(purchase.id); setCancelReason(''); }}>{t('purchases.annul')}</Button>}</td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </section>
    </div>
  );
}
