import { useState } from 'react';
import { ApiError } from '../../shared/api/error';
import { Button } from '../../shared/auth/Button';
import { useActiveCompany } from '../../shared/auth/ActiveCompanyContext';
import { Spinner } from '../../shared/ui/Spinner';
import { useToast } from '../../shared/ui/Toast';
import {
  useCreateCustomer,
  useCustomers,
  useDeactivateCustomer,
  useUpdateCustomer,
  type Customer,
  type CustomerInput,
} from './api';
import { useTranslation } from 'react-i18next';

const emptyForm = (): CustomerInput => ({ name: '', taxId: '', email: '', phone: '', address: '', notes: '' });

export function CustomersPage() {
  const { t } = useTranslation();
  const { push } = useToast();
  const { companyId, isPlatform, isLoading: companyLoading } = useActiveCompany();
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [form, setForm] = useState<CustomerInput>(emptyForm());

  const customersQuery = useCustomers(companyId, isPlatform, search);
  const createMutation = useCreateCustomer(companyId, isPlatform);
  const updateMutation = useUpdateCustomer(companyId, isPlatform, editing?.id ?? '');
  const deactivateMutation = useDeactivateCustomer(companyId, isPlatform);
  const customers = customersQuery.data?.items ?? [];

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm());
    setFormOpen(true);
  };

  const openEdit = (customer: Customer) => {
    setEditing(customer);
    setForm({
      name: customer.name,
      taxId: customer.tax_id ?? '',
      email: customer.email ?? '',
      phone: customer.phone ?? '',
      address: customer.address ?? '',
      notes: customer.notes ?? '',
    });
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditing(null);
    setForm(emptyForm());
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const payload: CustomerInput = {
      name: form.name.trim(),
      taxId: form.taxId?.trim() || null,
      email: form.email?.trim() || null,
      phone: form.phone?.trim() || null,
      address: form.address?.trim() || null,
      notes: form.notes?.trim() || null,
    };

    try {
      if (editing) {
        await updateMutation.mutateAsync(payload);
        push('success', t('customers.updated', { name: payload.name }));
      } else {
        await createMutation.mutateAsync(payload);
        push('success', t('customers.created', { name: payload.name }));
      }
      closeForm();
    } catch (error) {
      push('error', error instanceof Error ? error.message : t('customers.saveError'));
    }
  };

  const deactivate = async (customer: Customer) => {
    if (!customer.is_active) return;
    try {
      await deactivateMutation.mutateAsync(customer.id);
      push('success', t('customers.deactivated', { name: customer.name }));
    } catch (error) {
      push('error', error instanceof ApiError ? error.message : t('customers.deactivateError'));
    }
  };

  if (companyLoading) return <div className="center"><Spinner /></div>;
  if (!companyId) {
    return <section className="card"><h1>{t('customers.title')}</h1><p className="muted">{t('customers.selectCompany')}</p></section>;
  }

  return (
    <section className="card">
      <header className="page-header">
        <div>
          <h1>{t('customers.title')}</h1>
          <p className="muted">{customersQuery.data ? t('customers.count', { total: customersQuery.data.total }) : t('common.loading')}</p>
        </div>
        <Button onClick={openCreate}>{t('customers.newCustomer')}</Button>
      </header>

      <div className="filters">
        <label className="field">
          <span>{t('customers.searchLabel')}</span>
          <input className="input" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t('customers.searchPlaceholder')} />
        </label>
      </div>

      {customersQuery.isLoading ? (
        <div className="center"><Spinner /></div>
      ) : customersQuery.isError ? (
        <p className="field__error">{customersQuery.error instanceof ApiError ? customersQuery.error.message : t('customers.loadError')}</p>
      ) : customers.length === 0 ? (
        <p className="muted">{t('customers.noMatch')}</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>{t('customers.tableCustomer')}</th><th>{t('customers.tableTaxId')}</th><th>{t('customers.tableContact')}</th><th>{t('customers.tableStatus')}</th><th>{t('customers.tableActions')}</th></tr>
            </thead>
            <tbody>
              {customers.map((customer) => (
                <tr key={customer.id}>
                  <td><strong>{customer.name}</strong>{customer.address && <div className="muted">{customer.address}</div>}</td>
                  <td>{customer.tax_id || '—'}</td>
                  <td>{customer.email || customer.phone || '—'}{customer.email && customer.phone && <div className="muted">{customer.phone}</div>}</td>
                  <td><span className={`status ${customer.is_active ? 'status--ok' : 'status--off'}`}>{customer.is_active ? t('common.active') : t('common.inactive')}</span></td>
                  <td className="row-actions">
                    <Button variant="ghost" onClick={() => openEdit(customer)}>{t('common.edit')}</Button>
                    <Button variant="danger" onClick={() => void deactivate(customer)} disabled={!customer.is_active || deactivateMutation.isPending}>{t('customers.deactivate')}</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {formOpen && (
        <div className="modal-overlay" onMouseDown={closeForm}>
          <form className="modal card" onMouseDown={(event) => event.stopPropagation()} onSubmit={submit}>
            <header className="modal__header"><h2>{editing ? t('customers.editCustomer') : t('customers.newCustomerTitle')}</h2></header>
            <div className="modal__body">
              <label className="field"><span>{t('customers.name')}</span><input className="input" value={form.name} onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))} required maxLength={200} /></label>
              <label className="field"><span>{t('customers.taxId')}</span><input className="input" value={form.taxId ?? ''} onChange={(event) => setForm((prev) => ({ ...prev, taxId: event.target.value }))} maxLength={80} /></label>
              <label className="field"><span>{t('customers.email')}</span><input className="input" type="email" value={form.email ?? ''} onChange={(event) => setForm((prev) => ({ ...prev, email: event.target.value }))} maxLength={255} /></label>
              <label className="field"><span>{t('customers.phone')}</span><input className="input" value={form.phone ?? ''} onChange={(event) => setForm((prev) => ({ ...prev, phone: event.target.value }))} maxLength={40} /></label>
              <label className="field"><span>{t('customers.address')}</span><input className="input" value={form.address ?? ''} onChange={(event) => setForm((prev) => ({ ...prev, address: event.target.value }))} maxLength={500} /></label>
              <label className="field"><span>{t('customers.notes')}</span><textarea className="input" rows={3} value={form.notes ?? ''} onChange={(event) => setForm((prev) => ({ ...prev, notes: event.target.value }))} maxLength={2000} /></label>
            </div>
            <footer className="modal__footer">
              <Button variant="ghost" type="button" onClick={closeForm}>{t('common.cancel')}</Button>
              <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>{createMutation.isPending || updateMutation.isPending ? t('common.saving') : t('common.save')}</Button>
            </footer>
          </form>
        </div>
      )}
    </section>
  );
}
