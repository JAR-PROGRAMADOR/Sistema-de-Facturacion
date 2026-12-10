import { useState } from 'react';
import { ApiError } from '../../shared/api/error';
import { Button } from '../../shared/auth/Button';
import { useActiveCompany } from '../../shared/auth/ActiveCompanyContext';
import { useOpenCashSession } from '../cash/api';
import { NumberInput } from '../../shared/ui/NumberInput';
import { Spinner } from '../../shared/ui/Spinner';
import { useToast } from '../../shared/ui/Toast';
import { useCustomers, type Customer } from '../customers/api';
import { useProducts, type Product } from '../products/api';
import { useCancelSale, useCreateSale, useIssueInvoice, useInvoices, useActivePaymentMethods, useSales } from './api';
import { useTranslation } from 'react-i18next';

interface CartLine {
  product: Product;
  quantity: number;
}

export function SalesPage() {
  const { t, i18n } = useTranslation();
  const { push } = useToast();
  const { companyId, isPlatform, isLoading: companyLoading } = useActiveCompany();
  const [productId, setProductId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [customerId, setCustomerId] = useState('');
  const [paymentMethodId, setPaymentMethodId] = useState('');
  const [cart, setCart] = useState<CartLine[]>([]);
  const [cancelingSaleId, setCancelingSaleId] = useState('');
  const [cancelReason, setCancelReason] = useState('');
  const [refundReference, setRefundReference] = useState('');

  const productsQuery = useProducts(companyId, isPlatform);
  const customersQuery = useCustomers(companyId, isPlatform, '');
  const methodsQuery = useActivePaymentMethods(companyId ?? '', isPlatform);
  const cashQuery = useOpenCashSession(companyId, isPlatform);
  const salesQuery = useSales(companyId, isPlatform);
  const invoicesQuery = useInvoices(companyId, isPlatform);
  const createSale = useCreateSale(companyId, isPlatform);
  const cancelSale = useCancelSale(companyId, isPlatform);
  const issueInvoice = useIssueInvoice(companyId, isPlatform);
  
  const products = productsQuery.data?.items.filter((product) => product.isActive) ?? [];
  const customers = customersQuery.data?.items.filter((customer: Customer) => customer.is_active) ?? [];

  const methods = methodsQuery.data ?? [];
  const cashSession = cashQuery.data ?? null;
  const cashPaymentSelected = methods.find((method) => method.id === paymentMethodId)?.code === 'EFECTIVO';

  const invoicedSales = new Set(invoicesQuery.data?.items.map((invoice) => invoice.sale_id) ?? []);
  const salesList = salesQuery.data?.items ?? [];
  const salesTotal = salesQuery.data?.total ?? 0;

  const addProduct = () => {
    const product = products.find((item) => item.id === productId);
    if (!product || quantity <= 0) return;
    setCart((current) => {
      const existing = current.find((line) => line.product.id === product.id);
      if (existing) return current.map((line) => line.product.id === product.id ? { ...line, quantity: line.quantity + quantity } : line);
      return [...current, { product, quantity }];
    });
    setProductId('');
    setQuantity(1);
  };

  const submitSale = async () => {
    if (!paymentMethodId || cart.length === 0) return;
    try {
      const sale = await createSale.mutateAsync({
        customerId: customerId || null,
        ...(cashPaymentSelected && cashSession ? { cashSessionId: cashSession.id } : {}),
        paymentMethodId,
        items: cart.map((line) => ({ productId: line.product.id, quantity: line.quantity, discount: 0 })),
      });
      push('success', t('sales.registered', { currency: sale.currency, total: sale.total.toFixed(2) }));
      setCart([]);
      setCustomerId('');
      setPaymentMethodId('');
    } catch (error) {
      push('error', error instanceof ApiError ? error.message : t('sales.registerError'));
    }
  };

  const issue = async (saleId: string) => {
    try {
      const invoice = await issueInvoice.mutateAsync(saleId);
      push('success', t('sales.invoiceIssued', { number: invoice.full_number }));
    } catch (error) {
      push('error', error instanceof ApiError ? error.message : t('sales.invoiceIssueError'));
    }
  };

  const cancel = async (saleId: string) => {
    try {
      await cancelSale.mutateAsync({ saleId, reason: cancelReason.trim(), refundReference: refundReference.trim() || null });
      setCancelingSaleId('');
      setCancelReason('');
      setRefundReference('');
      push('success', t('sales.cancelled'));
    } catch (error) {
      push('error', error instanceof ApiError ? error.message : t('sales.cancelError'));
    }
  };

  if (companyLoading) return <div className="center"><Spinner /></div>;
  if (!companyId) return <section className="card"><h1>{t('sales.title')}</h1><p className="muted">{t('sales.selectCompany')}</p></section>;

  const subtotal = cart.reduce((total, line) => total + line.product.price * line.quantity, 0);

  return (
    <div className="stack">
      <section className="card">
        <header className="page-header">
          <div><h1>{t('sales.posTitle')}</h1><p className="muted">{t('sales.posSubtitle')}</p></div>
        </header>
        {productsQuery.isLoading || customersQuery.isLoading || methodsQuery.isLoading || cashQuery.isLoading ? <div className="center"><Spinner /></div> : (
          <>
            {(productsQuery.isError || customersQuery.isError || methodsQuery.isError) && <p className="field__error">{t('sales.loadError')}</p>}
            <div className="grid-2">
              <label className="field"><span>{t('sales.product')}</span>
                <select className="input" value={productId} onChange={(event) => setProductId(event.target.value)}>
                  <option value="">{t('sales.selectProduct')}</option>
                  {products.map((product) => <option key={product.id} value={product.id}>{product.sku} · {product.name} · {product.price.toFixed(2)}</option>)}
                </select>
              </label>
              <label className="field"><span>{t('sales.quantity')}</span><NumberInput value={quantity} onValueChange={(v) => setQuantity(v ?? 0)} decimals={3} /></label>
            </div>
            <div style={{ marginTop: 12 }}><Button onClick={addProduct} disabled={!productId || quantity <= 0}>{t('sales.addToCart')}</Button></div>
            <div className="table-wrap" style={{ marginTop: 20 }}>
              <table className="table">
                <thead><tr><th>{t('sales.tableProduct')}</th><th>{t('sales.tableQuantity')}</th><th>{t('sales.tablePrice')}</th><th>{t('sales.tableAmount')}</th><th>{t('sales.tableAction')}</th></tr></thead>
                <tbody>{cart.map((line) => (
                  <tr key={line.product.id}>
                    <td>{line.product.name}</td><td>{line.quantity}</td><td>{line.product.price.toFixed(2)}</td>
                    <td>{(line.product.price * line.quantity).toFixed(2)}</td>
                    <td><Button variant="ghost" onClick={() => setCart((items) => items.filter((item) => item.product.id !== line.product.id))}>{t('sales.remove')}</Button></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
            <div className="grid-2" style={{ marginTop: 16 }}>
              <label className="field"><span>{t('sales.customer')}</span>
                <select className="input" value={customerId} onChange={(event) => setCustomerId(event.target.value)}>
                  <option value="">{t('sales.noCustomer')}</option>
                  {customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name}</option>)}
                </select>
              </label>
              <label className="field"><span>{t('sales.paymentMethod')}</span>
                <select className="input" value={paymentMethodId} onChange={(event) => setPaymentMethodId(event.target.value)}>
                  <option value="">{t('sales.selectMethod')}</option>
                  {methods.map((method) => <option key={method.id} value={method.id}>{method.name}</option>)}
                </select>
              </label>
            </div>
            {cashPaymentSelected && !cashSession && <p className="field__error">{t('sales.openCashFirst')} <a href="/caja">{t('sales.cashLink')}</a>.</p>}
            <footer className="page-header" style={{ marginTop: 18, marginBottom: 0 }}>
              <strong>{t('sales.subtotal', { total: subtotal.toFixed(2) })}</strong>
              <Button onClick={() => void submitSale()} disabled={!cart.length || !paymentMethodId || createSale.isPending || (cashPaymentSelected && !cashSession)}>
                {createSale.isPending ? t('sales.processing') : t('sales.submit')}
              </Button>
            </footer>
          </>
        )}
      </section>

      <section className="card">
        <header className="page-header"><div><h2>{t('sales.recentSales')}</h2><p className="muted">{salesQuery.data ? t('sales.salesCount', { count: salesTotal }) : ''}</p></div></header>
        {salesQuery.isLoading ? <div className="center"><Spinner /></div> : salesQuery.isError ? (
          <p className="field__error">{salesQuery.error instanceof ApiError ? salesQuery.error.message : t('sales.loadSalesError')}</p>
        ) : salesList.length === 0 ? <p className="muted">{t('sales.noSales')}</p> : (
          <div className="table-wrap"><table className="table">
            <thead><tr><th>{t('sales.tableDate')}</th><th>{t('sales.tableStatus')}</th><th>{t('sales.tableTotal')}</th><th>{t('sales.tableCurrency')}</th><th>{t('sales.tableInvoice')}</th><th>{t('sales.tableActions')}</th></tr></thead>
            <tbody>{salesList.map((sale) => (
              <tr key={sale.id}>
                <td>{new Date(sale.sold_at).toLocaleString(i18n.language)}</td><td>{sale.status}</td><td>{sale.total.toFixed(2)}</td><td>{sale.currency}</td>
                <td>{invoicedSales.has(sale.id) ? t('sales.issued') : <Button variant="ghost" onClick={() => void issue(sale.id)} disabled={issueInvoice.isPending}>{t('sales.issueInvoice')}</Button>}</td>
                <td>{sale.status === 'CANCELADA' ? '—' : cancelingSaleId === sale.id ? (
                  <div className="stack">
                    <input className="input" value={cancelReason} onChange={(event) => setCancelReason(event.target.value)} placeholder={t('sales.cancelReasonPlaceholder')} />
                    <input className="input" value={refundReference} onChange={(event) => setRefundReference(event.target.value)} placeholder={t('sales.refundRefPlaceholder')} />
                    <Button variant="danger" onClick={() => void cancel(sale.id)} disabled={cancelSale.isPending || cancelReason.trim().length < 3}>{t('common.confirm')}</Button>
                    <Button variant="ghost" onClick={() => setCancelingSaleId('')}>{t('common.cancel')}</Button>
                  </div>
                ) : <Button variant="danger" onClick={() => { setCancelingSaleId(sale.id); setCancelReason(''); setRefundReference(''); }}>{t('sales.cancelSale')}</Button>}</td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </section>
    </div>
  );
}