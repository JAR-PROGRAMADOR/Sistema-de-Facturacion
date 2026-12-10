import { useState } from 'react';
import { useActiveCompany } from '../../shared/auth/ActiveCompanyContext';
import { NumberInput } from '../../shared/ui/NumberInput';
import { useCreateProduct, useProducts, type ProductInput } from './api';
import { useCategories } from './categories-api';
import { useTranslation } from 'react-i18next';

const emptyForm: ProductInput = {
  sku: '',
  name: '',
  categoryId: null,
  description: '',
  price: 0,
  cost: 0,
  type: 'BIEN',
  trackStock: true,
  minStock: 0,
  initialStock: 0,
};

export function ProductsPage() {
  const { t } = useTranslation();
  const { companyId, isPlatform } = useActiveCompany();
  const { data, isLoading } = useProducts(companyId, isPlatform);
  const categoriesQuery = useCategories(companyId, isPlatform);
  const createProduct = useCreateProduct(companyId, isPlatform);
  const [form, setForm] = useState<ProductInput>(emptyForm);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyId) return;
    createProduct.mutate({ ...form, price: Number(form.price), cost: Number(form.cost ?? 0), minStock: Number(form.minStock ?? 0), initialStock: Number(form.initialStock ?? 0) });
  };

  if (!companyId) {
    return <div className="panel"><p>{t('products.selectCompany')}</p></div>;
  }

  return (
    <div className="stack">
      <section className="panel">
        <h2>{t('products.title')}</h2>
        <form onSubmit={onSubmit} className="form-grid">
          <label>
            SKU
            <input value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} />
          </label>
          <label>
            {t('products.name')}
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </label>
          <label>
            {t('products.category')}
            <select value={form.categoryId ?? ''} onChange={(e) => setForm({ ...form, categoryId: e.target.value || null })}>
              <option value="">{t('products.noCategory')}</option>
              {(categoriesQuery.data?.items ?? []).filter((category) => category.is_active).map((category) => (
                <option key={category.id} value={category.id}>{category.name}</option>
              ))}
            </select>
          </label>
          <label>
            {t('products.type')}
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as 'BIEN' | 'SERVICIO' })}>
              <option value="BIEN">{t('products.typeGood')}</option>
              <option value="SERVICIO">{t('products.typeService')}</option>
            </select>
          </label>
          <label>
            {t('products.price')}
            <NumberInput value={form.price} onValueChange={(v) => setForm({ ...form, price: v ?? 0 })} />
          </label>
          <label>
            {t('products.cost')}
            <NumberInput value={form.cost} onValueChange={(v) => setForm({ ...form, cost: v })} />
          </label>
          <label>
            {t('products.minStock')}
            <NumberInput value={form.minStock} onValueChange={(v) => setForm({ ...form, minStock: v })} decimals={0} />
          </label>
          <label>
            {t('products.initialStock')}
            <NumberInput value={form.initialStock} onValueChange={(v) => setForm({ ...form, initialStock: v })} decimals={0} />
          </label>
          <label className="checkbox-row">
            <input type="checkbox" checked={form.trackStock ?? true} onChange={(e) => setForm({ ...form, trackStock: e.target.checked })} />
            {t('products.trackStock')}
          </label>
          <label className="full-width">
            {t('products.description')}
            <textarea value={form.description ?? ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </label>
          <div className="full-width">
            <button type="submit" className="button" disabled={createProduct.isPending}>
              {createProduct.isPending ? t('products.saving') : t('products.save')}
            </button>
          </div>
        </form>
      </section>

      <section className="panel">
        <h3>{t('products.list')}</h3>
        {isLoading ? <p>{t('products.loading')}</p> : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>{t('products.tableName')}</th>
                  <th>{t('products.tableType')}</th>
                  <th>{t('products.tablePrice')}</th>
                  <th>{t('products.tableStock')}</th>
                </tr>
              </thead>
              <tbody>
                {(data?.items ?? []).map((product) => (
                  <tr key={product.id}>
                    <td>{product.sku}</td>
                    <td>{product.name}</td>
                    <td>{product.type}</td>
                    <td>{product.price.toFixed(2)}</td>
                    <td>{product.trackStock ? t('common.yes') : t('common.no')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
