import { useState } from 'react';
import { ApiError } from '../../shared/api/error';
import { Button } from '../../shared/auth/Button';
import { useActiveCompany } from '../../shared/auth/ActiveCompanyContext';
import { Spinner } from '../../shared/ui/Spinner';
import { useToast } from '../../shared/ui/Toast';
import { useCategories, useCreateCategory, useDeleteCategory, useUpdateCategory, type Category } from './categories-api';
import { useTranslation } from 'react-i18next';

export function CategoriesPage() {
  const { t } = useTranslation();
  const { push } = useToast();
  const { companyId, isPlatform, isLoading: companyLoading } = useActiveCompany();
  const query = useCategories(companyId, isPlatform);
  const createCategory = useCreateCategory(companyId, isPlatform);
  const updateCategory = useUpdateCategory(companyId, isPlatform);
  const deleteCategory = useDeleteCategory(companyId, isPlatform);
  const [editing, setEditing] = useState<Category | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const reset = () => { setEditing(null); setName(''); setDescription(''); };
  const edit = (category: Category) => { setEditing(category); setName(category.name); setDescription(category.description ?? ''); };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const input = { name: name.trim(), description: description.trim() || null };
    try {
      if (editing) {
        await updateCategory.mutateAsync({ ...input, categoryId: editing.id });
        push('success', t('categories.updated', { name: input.name }));
      } else {
        await createCategory.mutateAsync(input);
        push('success', t('categories.created', { name: input.name }));
      }
      reset();
    } catch (error) {
      push('error', error instanceof ApiError ? error.message : t('categories.saveError'));
    }
  };

  const deactivate = async (category: Category) => {
    try {
      await deleteCategory.mutateAsync(category.id);
      push('success', t('categories.deleted', { name: category.name }));
    } catch (error) {
      push('error', error instanceof ApiError ? error.message : t('categories.deleteError'));
    }
  };

  if (companyLoading || query.isLoading) return <div className="center"><Spinner /></div>;
  if (!companyId) return <section className="card"><h1>{t('categories.title')}</h1><p className="muted">{t('categories.selectCompany')}</p></section>;
  if (query.isError) return <section className="card"><p className="field__error">{query.error instanceof ApiError ? query.error.message : t('categories.loadError')}</p></section>;

  const categories = query.data?.items ?? [];
  return (
    <div className="stack">
      <section className="card">
        <header className="page-header"><div><h1>{t('categories.title')}</h1><p className="muted">{t('categories.subtitle')}</p></div></header>
        <form className="grid-2" onSubmit={submit}>
          <label className="field"><span>{t('categories.name')}</span><input className="input" value={name} onChange={(event) => setName(event.target.value)} required maxLength={120} /></label>
          <label className="field"><span>{t('categories.description')}</span><input className="input" value={description} onChange={(event) => setDescription(event.target.value)} maxLength={500} /></label>
          <div className="row-actions">
            {editing && <Button type="button" variant="ghost" onClick={reset}>{t('categories.cancelEdit')}</Button>}
            <Button type="submit" disabled={createCategory.isPending || updateCategory.isPending}>{editing ? t('categories.saveChanges') : t('categories.createCategory')}</Button>
          </div>
        </form>
      </section>
      <section className="card">
        <h2>{t('categories.list')}</h2>
        {categories.length === 0 ? <p className="muted">{t('categories.noCategories')}</p> : (
          <div className="table-wrap"><table className="table">
            <thead><tr><th>{t('categories.tableName')}</th><th>{t('categories.tableDescription')}</th><th>{t('categories.tableStatus')}</th><th>{t('categories.tableActions')}</th></tr></thead>
            <tbody>{categories.map((category) => (
              <tr key={category.id}>
                <td>{category.name}</td><td>{category.description || '—'}</td><td>{category.is_active ? t('categories.active') : t('categories.inactive')}</td>
                <td className="row-actions"><Button variant="ghost" onClick={() => edit(category)}>{t('common.edit')}</Button><Button variant="danger" onClick={() => void deactivate(category)} disabled={deleteCategory.isPending}>{t('common.delete')}</Button></td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </section>
    </div>
  );
}
