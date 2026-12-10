import { useState } from 'react';
import { useActiveCompany } from '../../shared/auth/ActiveCompanyContext';
import { NumberInput } from '../../shared/ui/NumberInput';
import { useAdjustStock, useInventory } from './api';
import { useTranslation } from 'react-i18next';

export function InventoryPage() {
  const { t } = useTranslation();
  const { companyId, isPlatform } = useActiveCompany();
  const { data, isLoading } = useInventory(companyId, isPlatform);
  const adjustStock = useAdjustStock(companyId, isPlatform);
  const [productId, setProductId] = useState('');
  const [quantity, setQuantity] = useState(0);
  const [type, setType] = useState<'ENTRADA' | 'SALIDA' | 'AJUSTE'>('ENTRADA');
  const [reason, setReason] = useState('');

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyId || !productId) return;
    adjustStock.mutate({ productId, quantity: Number(quantity), type, reason: reason || null });
  };

  if (!companyId) {
    return <div className="panel"><p>{t('inventory.selectCompany')}</p></div>;
  }

  return (
    <div className="stack">
      <section className="panel">
        <h2>{t('inventory.title')}</h2>
        <form onSubmit={onSubmit} className="form-grid">
          <label>
            {t('inventory.product')}
            <select value={productId} onChange={(e) => setProductId(e.target.value)}>
              <option value="">{t('inventory.select')}</option>
              {(data?.items ?? []).map((item) => (
                <option key={item.product_id} value={item.product_id}>{item.name}</option>
              ))}
            </select>
          </label>
          <label>
            {t('inventory.type')}
            <select value={type} onChange={(e) => setType(e.target.value as 'ENTRADA' | 'SALIDA' | 'AJUSTE')}>
              <option value="ENTRADA">{t('inventory.typeIn')}</option>
              <option value="SALIDA">{t('inventory.typeOut')}</option>
              <option value="AJUSTE">{t('inventory.typeAdjust')}</option>
            </select>
          </label>
          <label>
            {t('inventory.quantity')}
            <NumberInput value={quantity} onValueChange={(v) => setQuantity(v ?? 0)} decimals={0} />
          </label>
          <label className="full-width">
            {t('inventory.reason')}
            <input value={reason} onChange={(e) => setReason(e.target.value)} />
          </label>
          <div className="full-width">
            <button type="submit" className="button" disabled={adjustStock.isPending}>{t('inventory.submit')}</button>
          </div>
        </form>
      </section>

      <section className="panel">
        <h3>{t('inventory.stock')}</h3>
        {isLoading ? <p>{t('inventory.loading')}</p> : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{t('inventory.tableProduct')}</th>
                  <th>SKU</th>
                  <th>{t('inventory.tableQuantity')}</th>
                  <th>{t('inventory.tableMin')}</th>
                </tr>
              </thead>
              <tbody>
                {(data?.items ?? []).map((item) => (
                  <tr key={item.product_id}>
                    <td>{item.name}</td>
                    <td>{item.sku}</td>
                    <td>{item.quantity}</td>
                    <td>{item.min_stock}</td>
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
