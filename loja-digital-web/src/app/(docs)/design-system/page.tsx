"use client";

import {
  Alert,
  Badge,
  Button,
  Card,
  Container,
  Dialog,
  EmptyState,
  FormField,
  Heading,
  Input,
  LayoutGroup,
  NavLink,
  PriceTag,
  Select,
  Separator,
  Skeleton,
  Spinner,
  Text,
  Textarea,
  ThemeToggle,
  ToastProvider,
  useToast,
} from "@/components";
import { ProductCover } from "@/features/catalog";
import type { ReactNode } from "react";

const brandSteps = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900];
const neutralSteps = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const semantic = [
  "surface",
  "surface-muted",
  "surface-inverse",
  "text",
  "text-muted",
  "border",
  "ring",
  "primary",
  "success",
  "warning",
  "danger",
  "info",
];
const typeScale = ["xs", "sm", "base", "lg", "xl", "2xl", "3xl", "4xl"];
const radii = { sm: "rounded-sm shadow-sm", md: "rounded-md shadow-md", lg: "rounded-lg shadow-lg" };

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <Heading level={2}>{title}</Heading>
      {children}
    </section>
  );
}

function Swatch({ name, style }: { name: string; style: string }) {
  return (
    <div className="flex flex-col gap-1 text-xs text-text-muted">
      <div className="h-12 rounded-md border border-border" style={{ background: style }} />
      {name}
    </div>
  );
}

function ToastDemo() {
  const { toast } = useToast();
  return (
    <LayoutGroup direction="row" gap={3}>
      <Button
        variant="secondary"
        onClick={() => toast({ title: "Pedido criado", description: "Voce sera redirecionado.", tone: "success" })}
      >
        Toast de sucesso (some em 5s)
      </Button>
      <Button
        variant="secondary"
        onClick={() => toast({ title: "Falha no pagamento", description: "Tente novamente.", tone: "danger" })}
      >
        Toast de erro (fecha manualmente)
      </Button>
    </LayoutGroup>
  );
}

export default function DesignSystemPage() {
  return (
    <ToastProvider>
      <header className="bg-surface-inverse py-4 text-text-inverse">
        <Container size="xl" className="flex items-center justify-between">
          <span className="text-lg font-bold">
            Loja <span className="text-brand-400">Digital</span> / Design System
          </span>
          <ThemeToggle />
        </Container>
      </header>
      <Container size="xl" className="flex flex-col gap-12 py-10">
        <Section title="Cores">
          <div className="grid grid-cols-5 gap-3 sm:grid-cols-10">
            {brandSteps.map((s) => (
              <Swatch key={s} name={"brand-" + s} style={"var(--color-brand-" + s + ")"} />
            ))}
          </div>
          <div className="grid grid-cols-4 gap-3 sm:grid-cols-11">
            {neutralSteps.map((s) => (
              <Swatch key={s} name={"neutral-" + s} style={"var(--color-neutral-" + s + ")"} />
            ))}
          </div>
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
            {semantic.map((s) => (
              <Swatch key={s} name={s} style={"var(--color-" + s + ")"} />
            ))}
          </div>
        </Section>

        <Section title="Tipografia">
          <LayoutGroup gap={2}>
            {typeScale.map((s) => (
              <p key={s} style={{ fontSize: "var(--text-" + s + ")" }}>
                text-{s} - Jogos digitais com entrega imediata
              </p>
            ))}
          </LayoutGroup>
          <Heading level={1}>Heading 1</Heading>
          <Heading level={2}>Heading 2</Heading>
          <Heading level={3}>Heading 3</Heading>
          <Heading level={4}>Heading 4</Heading>
          <Text>Text body</Text>
          <Text variant="muted">Text muted</Text>
          <Text variant="small">Text small</Text>
        </Section>

        <Section title="Espacamento, raio e sombra">
          <LayoutGroup direction="row" gap={3} className="items-end">
            {[1, 2, 3, 4, 6, 8].map((n) => (
              <div key={n} className="flex flex-col items-center gap-1 text-xs text-text-muted">
                <div className="h-4 bg-primary" style={{ width: n * 4 * 4 }} />
                {n * 4}px
              </div>
            ))}
          </LayoutGroup>
          <LayoutGroup direction="row" gap={4}>
            {Object.entries(radii).map(([name, cls]) => (
              <div key={name} className={"size-20 border border-border bg-surface-muted p-2 text-xs " + cls}>
                {name}
              </div>
            ))}
          </LayoutGroup>
        </Section>

        <Section title="Button">
          <LayoutGroup direction="row" gap={3} className="flex-wrap items-center">
            {(["primary", "secondary", "ghost", "danger", "link"] as const).map((v) => (
              <Button key={v} variant={v}>
                {v}
              </Button>
            ))}
            <Button size="sm">sm</Button>
            <Button size="lg">lg</Button>
            <Button loading>Carregando</Button>
            <Button disabled>Desabilitado</Button>
            <Button asChild>
              <a href="#top">Como link</a>
            </Button>
          </LayoutGroup>
          <Button fullWidth>fullWidth</Button>
        </Section>

        <Section title="Navegacao">
          <LayoutGroup direction="row" gap={4} className="items-center">
            <NavLink href="#top">Produtos</NavLink>
            <NavLink href="#top">Meus pedidos</NavLink>
          </LayoutGroup>
        </Section>

        <Section title="Formularios">
          <Card.Root>
            <Card.Content>
              <LayoutGroup gap={4}>
                <FormField id="ds-email" label="E-mail" hint="Usado para login">
                  <Input type="email" placeholder="voce@exemplo.com" />
                </FormField>
                <FormField id="ds-pass" label="Senha" error="Minimo de 8 caracteres">
                  <Input type="password" invalid />
                </FormField>
                <FormField id="ds-sel" label="Plataforma">
                  <Select>
                    <option>PC</option>
                    <option>Console</option>
                  </Select>
                </FormField>
                <FormField id="ds-msg" label="Mensagem">
                  <Textarea />
                </FormField>
              </LayoutGroup>
            </Card.Content>
          </Card.Root>
        </Section>

        <Section title="Card, Badge e PriceTag">
          <Card.Root interactive className="max-w-sm">
            <ProductCover productId={2} className="rounded-b-none" />
            <Card.Header>
              <LayoutGroup direction="row" gap={2}>
                <Badge tone="brand">Novo</Badge>
                <Badge tone="success">Pago</Badge>
              </LayoutGroup>
              <Card.Title>Jogo de exemplo</Card.Title>
              <Card.Description>Descricao curta do produto.</Card.Description>
            </Card.Header>
            <Card.Content>
              <PriceTag cents={12990} className="text-2xl font-bold" />
            </Card.Content>
            <Card.Footer>
              <Button fullWidth>Comprar</Button>
            </Card.Footer>
          </Card.Root>
          <LayoutGroup direction="row" gap={2} className="flex-wrap">
            {(["neutral", "brand", "success", "warning", "danger", "info"] as const).map((t) => (
              <Badge key={t} tone={t}>
                {t}
              </Badge>
            ))}
          </LayoutGroup>
        </Section>

        <Section title="Alert">
          <Alert tone="info" title="Informacao">
            Mensagem informativa.
          </Alert>
          <Alert tone="success" title="Sucesso">
            Pagamento confirmado.
          </Alert>
          <Alert tone="warning" title="Atencao">
            Estoque baixo.
          </Alert>
          <Alert tone="danger" title="Erro">
            Algo deu errado.
          </Alert>
        </Section>

        <Section title="Feedback e estados">
          <LayoutGroup direction="row" gap={4} className="items-center">
            <Spinner size="sm" />
            <Spinner />
            <Spinner size="lg" />
          </LayoutGroup>
          <LayoutGroup gap={2}>
            <Skeleton className="h-6 w-1/2" />
            <Skeleton className="h-24 w-full" />
          </LayoutGroup>
          <Separator />
          <EmptyState
            title="Nenhum pedido"
            description="Quando voce comprar, aparecera aqui."
            action={<Button>Ver catalogo</Button>}
          />
        </Section>

        <Section title="Dialog e Toast">
          <LayoutGroup direction="row" gap={3}>
            <Dialog.Root>
              <Dialog.Trigger asChild>
                <Button variant="secondary">Abrir dialog</Button>
              </Dialog.Trigger>
              <Dialog.Content>
                <Dialog.Header>
                  <Dialog.Title>Confirmar compra</Dialog.Title>
                  <Dialog.Description>Esta acao criara um pedido pendente.</Dialog.Description>
                </Dialog.Header>
                <Dialog.Footer>
                  <Dialog.Close asChild>
                    <Button variant="ghost">Cancelar</Button>
                  </Dialog.Close>
                  <Button>Confirmar</Button>
                </Dialog.Footer>
              </Dialog.Content>
            </Dialog.Root>
            <Dialog.Root>
              <Dialog.Trigger asChild>
                <Button variant="secondary">Abrir drawer</Button>
              </Dialog.Trigger>
              <Dialog.Content side="right">
                <Dialog.Header>
                  <Dialog.Title>Menu</Dialog.Title>
                  <Dialog.Description>Variante lateral do Dialog, usada no menu mobile.</Dialog.Description>
                </Dialog.Header>
              </Dialog.Content>
            </Dialog.Root>
          </LayoutGroup>
          <ToastDemo />
        </Section>
      </Container>
    </ToastProvider>
  );
}
