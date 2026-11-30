import { Container, Text } from "@/components";

export function SiteFooter() {
  return (
    <footer className="border-t border-border py-6">
      <Container>
        <Text variant="small">
          © {new Date().getFullYear()} Loja Digital. Pagamento via Stripe,
          projeto de demonstração.
        </Text>
      </Container>
    </footer>
  );
}
