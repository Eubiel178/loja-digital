'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { Alert, Button, FormField, Input, LayoutGroup, useToast } from '@/components';
import { apiClient, errorMessages, safeNext } from '@/lib';

export function LoginForm({ next }: { next?: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const [errors, setErrors] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setLoading(true);
    setErrors([]);
    try {
      await apiClient('/auth/login', { method: 'POST', body: { email: form.get('email'), password: form.get('password') } });
      toast({ title: 'Bem-vindo de volta!', tone: 'success' });
      router.push(safeNext(next));
      router.refresh();
    } catch (err) {
      setErrors(errorMessages(err));
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <LayoutGroup>
        {errors.length > 0 && (
          <Alert tone="danger" title="Não foi possível entrar">
            {errors.join(' ')}
          </Alert>
        )}
        <FormField id="email" label="E-mail">
          <Input id="email" name="email" type="email" autoComplete="email" required />
        </FormField>
        <FormField id="password" label="Senha">
          <Input id="password" name="password" type="password" autoComplete="current-password" required />
        </FormField>
        <Button type="submit" loading={loading} fullWidth>
          Entrar
        </Button>
      </LayoutGroup>
    </form>
  );
}
