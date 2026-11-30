import Link from 'next/link';
import { Button, NavLink } from '@/components';

export function NavLinks({
  loggedIn,
  onNavigate,
  onLogout,
}: {
  loggedIn: boolean;
  onNavigate: () => void;
  onLogout: () => void;
}) {
  return (
    <>
      <NavLink href="/" onClick={onNavigate}>
        Produtos
      </NavLink>
      {loggedIn ? (
        <>
          <NavLink href="/orders" onClick={onNavigate}>
            Meus pedidos
          </NavLink>
          <Button variant="secondary" size="sm" onClick={onLogout}>
            Sair
          </Button>
        </>
      ) : (
        <>
          <NavLink href="/login" onClick={onNavigate}>
            Entrar
          </NavLink>
          <Button asChild size="sm" onClick={onNavigate}>
            <Link href="/register">Cadastrar</Link>
          </Button>
        </>
      )}
    </>
  );
}
