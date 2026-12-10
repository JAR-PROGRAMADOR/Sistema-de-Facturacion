import { useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { Button } from '../../shared/auth/Button';
import { Field } from '../../shared/ui/Field';
import { Input } from '../../shared/ui/Input';
import { useToast } from '../../shared/ui/Toast';
import { ApiError } from '../../shared/api/error';
import type { Role } from '../../shared/api/types';
import { useCreateRole, useUpdateRole } from './api';

const buildSchema = (t: TFunction) =>
  z.object({
    name: z.string().trim().min(1, t('roles.form.required')).max(80),
    description: z.string().trim().max(200).optional(),
  });
type FormValues = z.infer<ReturnType<typeof buildSchema>>;

interface Props {
  open: boolean;
  onClose: () => void;
  initial?: Role | null;
  companyId: string | null;
  isPlatform: boolean;
}

export function RoleForm({ open, onClose, initial, companyId, isPlatform }: Props) {
  const { t } = useTranslation();
  const isEdit = !!initial;
  const { push } = useToast();
  const create = useCreateRole(companyId, isPlatform);
  const update = useUpdateRole(companyId, isPlatform, initial?.id ?? '');
  const schema = useMemo(() => buildSchema(t), [t]);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { name: '', description: '' } });

  useEffect(() => {
    if (!open) return;
    reset({
      name: initial?.name ?? '',
      description: initial?.description ?? '',
    });
  }, [open, initial, reset]);

  const pending = isSubmitting || create.isPending || update.isPending;

  const onSubmit = handleSubmit(async (v) => {
    const payload = {
      name: v.name.trim(),
      description: v.description?.trim() ? v.description.trim() : null,
    };
    try {
      if (isEdit) {
        await update.mutateAsync(payload);
        push('success', t('roles.form.updated', { name: payload.name }));
      } else {
        await create.mutateAsync(payload);
        push('success', t('roles.form.created', { name: payload.name }));
      }
      onClose();
    } catch (err: unknown) {
      push(
        'error',
        err instanceof ApiError ? err.message : t('roles.form.saveError'),
      );
    }
  });

  if (!open) return null;

  return (
    <div className="modal-overlay" onMouseDown={onClose}>
      <form
        className="modal card"
        onMouseDown={(e) => e.stopPropagation()}
        onSubmit={onSubmit}
        noValidate
      >
        <header className="modal__header">
          <h2>{isEdit ? t('roles.form.editTitle') : t('roles.form.newTitle')}</h2>
        </header>

        <div className="modal__body">
          <Field label={t('roles.form.name')} error={errors.name?.message}>
            <Input autoFocus {...register('name')} />
          </Field>
          <Field label={t('roles.form.description')} error={errors.description?.message}>
            <Input {...register('description')} />
          </Field>
        </div>

        <footer className="modal__footer">
          <Button type="button" variant="ghost" onClick={onClose} disabled={pending}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" disabled={pending}>
            {pending ? t('common.saving') : isEdit ? t('common.saveChanges') : t('roles.form.create')}
          </Button>
        </footer>
      </form>
    </div>
  );
}
