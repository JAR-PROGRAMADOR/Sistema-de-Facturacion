import { useState } from 'react';
import { ApiError } from '../../shared/api/error';
import { Button } from '../../shared/auth/Button';
import { useActiveCompany } from '../../shared/auth/ActiveCompanyContext';
import { Spinner } from '../../shared/ui/Spinner';
import { useToast } from '../../shared/ui/Toast';
import {
  useCreateSupplier,
  useDeactivateSupplier,
  useSuppliers,
  useUpdateSupplier,
  type Supplier,
  type SupplierInput,
} from './api';
import { useTranslation } from 'react-i18next';

const emptyForm = (): SupplierInput => ({ name: '', taxId: '', email: '', phone: '', address: '', notes: '' });

export function SuppliersPage() {
  const { t } = useTranslation();
  const { push } = useToast();
  const { companyId, isPlatform, isLoading: companyLoading } = useActiveCompany();
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Supplier | null>(null);
  const [form, setForm] = useState<SupplierInput>(emptyForm());

  const suppliersQuery = useSuppliers(companyId, isPlatform, search);
  const createMutation = useCreateSupplier(companyId, isPlatform);
  const updateMutation = useUpdateSupplier(companyId, isPlatform, editing?.id ?? '');
  const deactivateMutation = useDeactivateSupplier(companyId, isPlatform);
  const suppliers = suppliersQuery.data?.items ?? [];

  const openCreate = () => { setEditing(null); setForm(emptyForm()); setFormOpen(true); };
  const openEdit = (supplier: Supplier) => {
    setEditing(supplier);
    setForm({ name: supplier.name, taxId: supplier.tax_id ?? '', email: supplier.email ?? '', phone: supplier.phone ?? '', address: supplier.address ?? '', notes: supplier.notes ?? '' });
    setFormOpen(true);
  };
  const closeForm = () => { setFormOpen(false); setEditing(null); setForm(emptyForm()); };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const payload: SupplierInput = {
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
        push('success', t('suppliers.updated', { name: payload.name }));
      } else {
        await createMutation.mutateAsync(payload);
        push('success', t('suppliers.created', { name: payload.name }));
      }
      closeForm();
    } catch (error) {
      push('error', error instanceof Error ? error.message : t('suppliers.saveError'));
    }
  };

  const deactivate = async (supplier: Supplier) => {
    if (!supplier.is_active) return;
    try {
      await deactivateMutation.mutateAsync(supplier.id);
      push('success', t('suppliers.deactivated', { name: supplier.name }));
    } catch (error) {
      push('error', error instanceof ApiError ? error.message : t('suppliers.deactivateError'));
    }
  };

  if (companyLoading) return <div className="center"><Spinner /></div>;
  if (!companyId) return <section className="card"><h1>{t('suppliers.title')}</h1><p className="muted">{t('suppliers.selectCompany')}</p></section>;

  return (
    <section className="card">
      <header className="page-header">
        <div><h1>{t('suppliers.title')}</h1><p className="muted">{suppliersQuery.data ? t('suppliers.count', { total: suppliersQuery.data.total }) : t('common.loading')}</p></div>
        <Button onClick={openCreate}>{t('suppliers.newSupplier')}</Button>
      </header>
      <div className="filters">
        <label className="field"><span>{t('suppliers.searchLabel')}</span><input className="input" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t('suppliers.searchPlaceholder')} /></label>
      </div>
      {suppliersQuery.isLoading ? <div className="center"><Spinner /></div> : suppliersQuery.isError ? (
        <p className="field__error">{suppliersQuery.error instanceof ApiError ? suppliersQuery.error.message : t('suppliers.loadError')}</p>
      ) : suppliers.length === 0 ? <p className="muted">{t('suppliers.noMatch')}</p> : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>{t('suppliers.tableSupplier')}</th><th>{t('suppliers.tableTaxId')}</th><th>{t('suppliers.tableContact')}</th><th>{t('suppliers.tableStatus')}</th><th>{t('suppliers.tableActions')}</th></tr></thead>
            <tbody>{suppliers.map((supplier) => (
              <tr key={supplier.id}>
                <td><strong>{supplier.name}</strong>{supplier.address && <div className="muted">{supplier.address}</div>}</td>
                <td>{supplier.tax_id || '—'}</td>
                <td>{supplier.email || supplier.phone || '—'}{supplier.email && supplier.phone && <div className="muted">{supplier.phone}</div>}</td>
                <td><span className={`status ${supplier.is_active ? 'status--ok' : 'status--off'}`}>{supplier.is_active ? t('common.active') : t('common.inactive')}</span></td>
                <td className="row-actions"><Button variant="ghost" onClick={() => openEdit(supplier)}>{t('common.edit')}</Button><Button variant="danger" onClick={() => void deactivate(supplier)} disabled={!supplier.is_active || deactivateMutation.isPending}>{t('suppliers.deactivate')}</Button></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
      {formOpen && (
        <div className="modal-overlay" onMouseDown={closeForm}>
          <form className="modal card" onMouseDown={(event) => event.stopPropagation()} onSubmit={submit}>
            <header className="modal__header"><h2>{editing ? t('suppliers.editSupplier') : t('suppliers.newSupplierTitle')}</h2></header>
            <div className="modal__body">
              <label className="field"><span>{t('suppliers.name')}</span><input className="input" value={form.name} onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))} required maxLength={200} /></label>
              <label className="field"><span>{t('suppliers.taxId')}</span><input className="input" value={form.taxId ?? ''} onChange={(event) => setForm((prev) => ({ ...prev, taxId: event.target.value }))} maxLength={80} /></label>
              <label className="field"><span>{t('suppliers.email')}</span><input className="input" type="email" value={form.email ?? ''} onChange={(event) => setForm((prev) => ({ ...prev, email: event.target.value }))} maxLength={255} /></label>
              <label className="field"><span>{t('suppliers.phone')}</span><input className="input" value={form.phone ?? ''} onChange={(event) => setForm((prev) => ({ ...prev, phone: event.target.value }))} maxLength={40} /></label>
              <label className="field"><span>{t('suppliers.address')}</span><input className="input" value={form.address ?? ''} onChange={(event) => setForm((prev) => ({ ...prev, address: event.target.value }))} maxLength={500} /></label>
              <label className="field"><span>{t('suppliers.notes')}</span><textarea className="input" rows={3} value={form.notes ?? ''} onChange={(event) => setForm((prev) => ({ ...prev, notes: event.target.value }))} maxLength={2000} /></label>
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
