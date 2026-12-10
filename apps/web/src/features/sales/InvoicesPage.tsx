import { ApiError } from '../../shared/api/error';
import { Button } from '../../shared/auth/Button';
import { useActiveCompany } from '../../shared/auth/ActiveCompanyContext';
import { Spinner } from '../../shared/ui/Spinner';
import { useToast } from '../../shared/ui/Toast';
import { useCancelInvoice, useInvoice, useInvoices } from './api';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

export function InvoicesPage() {
  const { t, i18n } = useTranslation();
  const { push } = useToast();
  const { companyId, isPlatform, isLoading: companyLoading } = useActiveCompany();
  const [cancelingId, setCancelingId] = useState('');
  const [reason, setReason] = useState('');
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(null);
  const invoicesQuery = useInvoices(companyId, isPlatform);
  const invoiceQuery = useInvoice(companyId, isPlatform, selectedInvoiceId);
  const cancelInvoice = useCancelInvoice(companyId, isPlatform);

  if (companyLoading || invoicesQuery.isLoading) return <div className="center"><Spinner /></div>;
  if (!companyId) return <section className="card"><h1>{t('invoices.title')}</h1><p className="muted">{t('invoices.selectCompany')}</p></section>;
  if (invoicesQuery.isError) {
    return <section className="card"><p className="field__error">{invoicesQuery.error instanceof ApiError ? invoicesQuery.error.message : t('invoices.loadError')}</p></section>;
  }

  const invoices = invoicesQuery.data?.items ?? [];
  const cancel = async (invoiceId: string) => {
    try {
      await cancelInvoice.mutateAsync({ invoiceId, reason: reason.trim() });
      setCancelingId('');
      setReason('');
      push('success', t('invoices.annulled'));
    } catch (error) {
      push('error', error instanceof ApiError ? error.message : t('invoices.annulError'));
    }
  };
  const printInvoice = () => window.print();

  return (
    <div className="stack invoices-page">
      {selectedInvoiceId && invoiceQuery.data && (
        <section className="invoice-print-area">
          <header className="invoice-document__toolbar no-print">
            <Button variant="ghost" onClick={() => setSelectedInvoiceId(null)}>{t('invoices.backToInvoices')}</Button>
            <Button onClick={printInvoice}>{t('invoices.printInvoice')}</Button>
          </header>
          <article className="invoice-document">
            <header className="invoice-document__header">
              <div className="invoice-document__issuer">
                <span className="invoice-document__brand-mark" aria-hidden="true">F</span>
                <div>
                <span className="invoice-document__eyebrow">{t('invoices.documentLabel')}</span>
                <h1>{invoiceQuery.data.company_legal_name || invoiceQuery.data.company_name}</h1>
                {invoiceQuery.data.company_legal_name && <p>{invoiceQuery.data.company_name}</p>}
                {invoiceQuery.data.company_tax_id && <p>{t('invoices.taxIdLabel', { id: invoiceQuery.data.company_tax_id })}</p>}
                {invoiceQuery.data.company_country && <p>{t('invoices.countryLabel', { country: invoiceQuery.data.company_country })}</p>}
                </div>
              </div>
              <div className="invoice-document__number">
                <span className="invoice-document__type">{t('invoices.invoiceType')}</span>
                <strong>{invoiceQuery.data.full_number}</strong>
                <span className={`invoice-document__status${invoiceQuery.data.status === 'ANULADA' ? ' invoice-document__status--cancelled' : ''}`}>
                  <i /> {invoiceQuery.data.status === 'ANULADA' ? t('invoices.statusCancelled') : t('invoices.statusIssued')}
                </span>
              </div>
            </header>
            <section className="invoice-document__meta">
              <div><span>{t('invoices.issuedDate')}</span><strong>{new Date(invoiceQuery.data.issued_at).toLocaleDateString(i18n.language, { year: 'numeric', month: 'long', day: 'numeric' })}</strong></div>
              <div><span>{t('invoices.currency')}</span><strong>{invoiceQuery.data.currency}</strong></div>
              <div><span>{t('invoices.reference')}</span><strong>{invoiceQuery.data.sale_id.slice(0, 8).toUpperCase()}</strong></div>
            </section>
            <section className="invoice-document__parties">
              <div className="invoice-document__party">
                <span className="invoice-document__section-label">{t('invoices.issuer')}</span>
                <strong>{invoiceQuery.data.company_legal_name || invoiceQuery.data.company_name}</strong>
                {invoiceQuery.data.company_legal_name && <span>{invoiceQuery.data.company_name}</span>}
                {invoiceQuery.data.company_tax_id && <span>{t('invoices.taxIdShort', { id: invoiceQuery.data.company_tax_id })}</span>}
                {invoiceQuery.data.company_country && <span>{invoiceQuery.data.company_country}</span>}
              </div>
              <div className="invoice-document__party">
                <span className="invoice-document__section-label">{t('invoices.billTo')}</span>
                <strong>{invoiceQuery.data.customer_name || t('invoices.finalConsumer')}</strong>
                {invoiceQuery.data.customer_tax_id && <span>{t('invoices.taxIdShort', { id: invoiceQuery.data.customer_tax_id })}</span>}
                {invoiceQuery.data.customer_address && <span>{invoiceQuery.data.customer_address}</span>}
              </div>
            </section>
            <div className="invoice-document__items-heading">
              <div><span className="invoice-document__section-label">{t('invoices.itemsHeading')}</span><h2>{t('invoices.itemsTitle')}</h2></div>
              <span>{t('invoices.itemsCount', { count: invoiceQuery.data.items.length })}</span>
            </div>
            <div className="table-wrap">
              <table className="table invoice-document__items">
                <thead><tr><th>{t('invoices.tableDescription')}</th><th>{t('invoices.tableQty')}</th><th>{t('invoices.tableUnitPrice')}</th><th>{t('invoices.tableTax')}</th><th>{t('invoices.tableAmount')}</th></tr></thead>
                <tbody>{invoiceQuery.data.items.map((item) => (
                  <tr key={item.id}>
                    <td>{item.description}{item.discount > 0 && <small className="invoice-document__discount">{t('invoices.discountLabel', { amount: item.discount.toFixed(2) })}</small>}</td>
                    <td>{item.quantity}</td>
                    <td>{item.unit_price.toFixed(2)}</td>
                    <td>{item.tax_rate}% · {item.tax_amount.toFixed(2)}</td>
                    <td>{item.line_total.toFixed(2)}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
            <section className="invoice-document__totals">
              <div><span>{t('invoices.subtotal')}</span><strong>{invoiceQuery.data.currency} {invoiceQuery.data.subtotal.toFixed(2)}</strong></div>
              {invoiceQuery.data.discount_total > 0 && <div><span>{t('invoices.discounts')}</span><strong>− {invoiceQuery.data.currency} {invoiceQuery.data.discount_total.toFixed(2)}</strong></div>}
              <div><span>{t('invoices.taxes')}</span><strong>{invoiceQuery.data.currency} {invoiceQuery.data.tax_total.toFixed(2)}</strong></div>
              <div className="invoice-document__grand-total"><span>{t('invoices.grandTotal')}</span><strong>{invoiceQuery.data.currency} {invoiceQuery.data.total.toFixed(2)}</strong></div>
            </section>
            <footer className="invoice-document__footer">
              <span>{invoiceQuery.data.status === 'ANULADA' ? t('invoices.footerCancelled') : t('invoices.footerThanks')}</span>
              <small>{t('invoices.footerGenerated', { number: invoiceQuery.data.full_number })}</small>
            </footer>
          </article>
        </section>
      )}
      {selectedInvoiceId && invoiceQuery.isLoading && <section className="card"><Spinner /></section>}
      {selectedInvoiceId && invoiceQuery.isError && <section className="card"><p className="field__error">{invoiceQuery.error instanceof ApiError ? invoiceQuery.error.message : t('invoices.loadDocumentError')}</p><Button variant="ghost" onClick={() => setSelectedInvoiceId(null)}>{t('invoices.back')}</Button></section>}
      <section className="card invoices-list">
        <header className="page-header"><div><h1>{t('invoices.title')}</h1><p className="muted">{t('invoices.listCount', { count: invoicesQuery.data?.total ?? 0 })}</p></div></header>
        {invoices.length === 0 ? <p className="muted">{t('invoices.noInvoices')}</p> : (
          <div className="table-wrap"><table className="table">
            <thead><tr><th>{t('invoices.tableNumber')}</th><th>{t('invoices.tableCustomer')}</th><th>{t('invoices.tableDate')}</th><th>{t('invoices.tableStatus')}</th><th>{t('invoices.tableTotal')}</th><th>{t('invoices.tableCurrency')}</th><th>{t('invoices.tableActions')}</th></tr></thead>
            <tbody>{invoices.map((invoice) => (
              <tr key={invoice.id}>
                <td><strong>{invoice.full_number}</strong></td>
                <td>{invoice.customer_name || 'Consumidor final'}</td>
                <td>{new Date(invoice.issued_at).toLocaleString(i18n.language)}</td>
                <td><span className={`status ${invoice.status === 'EMITIDA' ? 'status--ok' : 'status--off'}`}>{invoice.status}</span></td>
                <td>{invoice.total.toFixed(2)}</td>
                <td>{invoice.currency}</td>
                <td><div className="row-actions">
                  <Button variant="ghost" onClick={() => setSelectedInvoiceId(invoice.id)}>{t('invoices.viewPrint')}</Button>
                  {invoice.status === 'ANULADA' ? '—' : cancelingId === invoice.id ? (
                    <div className="stack"><input className="input" value={reason} onChange={(event) => setReason(event.target.value)} placeholder={t('invoices.cancelReasonPlaceholder')} /><Button variant="danger" onClick={() => void cancel(invoice.id)} disabled={cancelInvoice.isPending || reason.trim().length < 3}>{t('common.confirm')}</Button><Button variant="ghost" onClick={() => setCancelingId('')}>{t('common.cancel')}</Button></div>
                  ) : <Button variant="danger" onClick={() => { setCancelingId(invoice.id); setReason(''); }}>{t('invoices.annul')}</Button>}
                </div></td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </section>
    </div>
  );
}
