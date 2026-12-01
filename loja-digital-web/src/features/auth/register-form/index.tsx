"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { FormEvent } from "react";
import { Alert, Button, FormField, Input, LayoutGroup, useToast } from "@/components";
import { apiClient, errorMessages } from "@/lib";

export function RegisterForm() {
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
      await apiClient("/auth/register", {
        method: "POST",
        body: { email: form.get("email"), password: form.get("password") },
      });
      toast({ title: "Conta criada!", tone: "success" });
      router.push("/");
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
          <Alert tone="danger" title="Não foi possível cadastrar">
            <ul className="list-disc pl-4">
              {errors.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          </Alert>
        )}

        <FormField id="email" label="E-mail">
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
          />
        </FormField>

        <FormField id="password" label="Senha" hint="Mínimo de 8 caracteres">
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
          />
        </FormField>

        <Button type="submit" loading={loading} fullWidth>
          Criar conta
        </Button>
      </LayoutGroup>
    </form>
  );
}
