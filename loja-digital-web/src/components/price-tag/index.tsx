const formatter = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function PriceTag({ cents, className }: { cents: number; className?: string }) {
  return <span className={className}>{formatter.format(cents / 100)}</span>;
}
