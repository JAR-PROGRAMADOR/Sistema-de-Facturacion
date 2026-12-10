import { useMemo, useState } from 'react';
import { ApiError } from '../../shared/api/error';
import type { Role, User } from '../../shared/api/types';
import { useActiveCompany } from '../../shared/auth/ActiveCompanyContext';
import { Button } from '../../shared/auth/Button';
import { Spinner } from '../../shared/ui/Spinner';
import { useToast } from '../../shared/ui/Toast';
import { useRoles } from '../roles/api';
import {
  useCreateUser,
  useDeactivateUser,
  useUpdateUser,
  useUsers,
  type CreateUserInput,
  type UpdateUserInput,
} from './api';
import { useTranslation } from 'react-i18next';

const emptyForm = (): CreateUserInput => ({
  email: '',
  password: '',
  fullName: '',
  locale: 'es',
  roleIds: [],
});

export function UsersPage() {
  const { t } = useTranslation();
  const { push } = useToast();
  const { companyId, isPlatform, isLoading: companyLoading } = useActiveCompany();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [form, setForm] = useState<CreateUserInput>(emptyForm());

  const usersQuery = useUsers(companyId, isPlatform);
  const rolesQuery = useRoles(companyId, isPlatform);
  const createMutation = useCreateUser(companyId, isPlatform);
  const updateMutation = useUpdateUser(companyId, isPlatform, editing?.id ?? '');
  const deactivateMutation = useDeactivateUser(companyId, isPlatform);

  const items = useMemo(() => usersQuery.data?.items ?? [], [usersQuery.data]);
  const roles = useMemo(() => rolesQuery.data ?? [], [rolesQuery.data]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm());
    setFormOpen(true);
  };

  const openEdit = (user: User) => {
    setEditing(user);
    setForm({
      email: user.email,
      password: '',
      fullName: user.fullName,
      locale: user.locale as 'es' | 'en' | 'tr' | 'zh-CN' | 'ja' | 'ko',
      roleIds: user.roles.map((r) => r.id),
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

    const payload: CreateUserInput = {
      email: form.email.trim(),
      password: form.password.trim(),
      fullName: form.fullName.trim(),
      locale: form.locale,
      // Al crear no se mandan roles: el usuario nace solo con el rol Vendedor.
      ...(editing ? { roleIds: form.roleIds } : {}),
    };

    try {
      if (editing) {
        const patch: UpdateUserInput = {
          fullName: payload.fullName,
          locale: payload.locale,
          roleIds: payload.roleIds,
          ...(payload.password ? { password: payload.password } : {}),
        };
        await updateMutation.mutateAsync(patch);
        push('success', t('users.updated', { name: payload.fullName }));
      } else {
        if (payload.password.length < 8) {
          throw new Error(t('users.passwordMin'));
        }
        await createMutation.mutateAsync(payload);
        push('success', t('users.created', { name: payload.fullName }));
      }
      closeForm();
    } catch (err) {
      const message = err instanceof Error ? err.message : t('users.saveError');
      push('error', message);
    }
  };

  const deactivate = async (user: User) => {
    if (user.status === 'INACTIVO') return;
    try {
      await deactivateMutation.mutateAsync(user.id);
      push('success', t('users.deactivated', { email: user.email }));
    } catch (err) {
      const message = err instanceof ApiError ? err.message : t('users.deactivateError');
      push('error', message);
    }
  };

  if (companyLoading) {
    return <div className="center"><Spinner /></div>;
  }

  if (!companyId) {
    return (
      <section className="card">
        <h1>{t('users.title')}</h1>
        <p className="muted">{t('users.selectCompany')}</p>
      </section>
    );
  }

  return (
    <section className="card">
      <header className="page-header">
        <div>
          <h1>{t('users.title')}</h1>
          <p className="muted">
            {usersQuery.data ? t('users.count', { total: usersQuery.data.total }) : t('common.loading')}
          </p>
        </div>
        <Button onClick={openCreate}>{t('users.newUser')}</Button>
      </header>

      {usersQuery.isLoading || rolesQuery.isLoading ? (
        <div className="center"><Spinner /></div>
      ) : usersQuery.isError ? (
        <p className="field__error">
          {usersQuery.error instanceof ApiError ? usersQuery.error.message : t('users.loadError')}
        </p>
      ) : items.length === 0 ? (
        <p className="muted">{t('users.noUsers')}</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>{t('users.tableUser')}</th>
                <th>{t('users.tableRoles')}</th>
                <th>{t('users.tableStatus')}</th>
                <th>{t('users.tableActions')}</th>
              </tr>
            </thead>
            <tbody>
              {items.map((user) => (
                <tr key={user.id}>
                  <td>
                    <strong>{user.fullName}</strong>
                    <div className="muted">{user.email}</div>
                  </td>
                  <td>
                    {user.roles.length > 0 ? user.roles.map((role) => role.name).join(', ') : t('users.noRoles')}
                  </td>
                  <td>
                    <span className={`badge ${user.status === 'ACTIVO' ? 'badge--success' : 'badge--warn'}`}>
                      {user.status}
                    </span>
                  </td>
                  <td className="row-actions">
                    <Button variant="ghost" onClick={() => openEdit(user)}>
                      {t('common.edit')}
                    </Button>
                    <Button variant="danger" onClick={() => void deactivate(user)} disabled={user.status === 'INACTIVO'}>
                      {t('users.deactivate')}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {formOpen && (
        <div className="modal-overlay" onMouseDown={closeForm}>
          <form className="modal card" onMouseDown={(e) => e.stopPropagation()} onSubmit={submit} noValidate>
            <header className="modal__header">
              <h2>{editing ? t('users.editUser') : t('users.newUserTitle')}</h2>
            </header>

            <div className="modal__body">
              <label className="field">
                <span>{t('users.fullName')}</span>
                <input
                  value={form.fullName}
                  onChange={(e) => setForm((prev) => ({ ...prev, fullName: e.target.value }))}
                  required
                />
              </label>

              <label className="field">
                <span>{t('users.email')}</span>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
                  required
                  disabled={!!editing}
                />
              </label>

              <label className="field">
                <span>{editing ? t('users.newPassword') : t('users.password')}</span>
                <input
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
                  minLength={8}
                  required={!editing}
                />
              </label>

              <label className="field">
                <span>{t('users.locale')}</span>
                <select
                  value={form.locale}
                  onChange={(e) => setForm((prev) => ({ ...prev, locale: e.target.value as 'es' | 'en' | 'tr' | 'zh-CN' | 'ja' | 'ko' }))}
                >
                  <option value="es">Español</option>
                  <option value="en">English</option>
                  <option value="tr">Türkçe</option>
                  <option value="zh-CN">中文</option>
                  <option value="ja">日本語</option>
                  <option value="ko">한국어</option>
                </select>
              </label>

              {editing ? (
                <label className="field">
                  <span>{t('users.roles')}</span>
                  <select
                    multiple
                    size={Math.min(Math.max(roles.length, 3), 8)}
                    value={form.roleIds}
                    onChange={(e) => {
                      const selected = Array.from(e.target.selectedOptions, (option) => option.value);
                      setForm((prev) => ({ ...prev, roleIds: selected }));
                    }}
                  >
                    {roles.map((role: Role) => (
                      <option key={role.id} value={role.id}>
                        {role.name}
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                <p className="muted">{t('users.newUserRoleNote')}</p>
              )}
            </div>

            <footer className="modal__footer">
              <Button type="button" variant="ghost" onClick={closeForm}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                {createMutation.isPending || updateMutation.isPending ? t('common.saving') : editing ? t('common.saveChanges') : t('users.createUser')}
              </Button>
            </footer>
          </form>
        </div>
      )}
    </section>
  );
}
