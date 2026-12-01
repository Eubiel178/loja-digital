"use client";

import { Menu } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Container, Dialog, ThemeToggle, useToast } from "@/components";
import { apiClient } from "@/lib";
import { NavLinks } from "./nav-links";

export function SiteHeader({ loggedIn }: { loggedIn: boolean }) {
  const router = useRouter();
  const { toast } = useToast();
  const [menuOpen, setMenuOpen] = useState(false);

  function closeMenu() {
    setMenuOpen(false);
  }

  async function logout() {
    try {
      await apiClient("/auth/logout", { method: "POST" });
      closeMenu();
      router.push("/");
      router.refresh();
    } catch {
      toast({ title: "Não foi possível sair", tone: "danger" });
    }
  }

  return (
    <header className="border-b border-border">
      <Container className="flex items-center justify-between gap-4 py-3">
        <Link href="/" className="text-lg font-bold text-text">
          Loja <span className="text-primary">Digital</span>
        </Link>

        <nav
          aria-label="Principal"
          className="hidden items-center gap-2 sm:flex"
        >
          <NavLinks
            loggedIn={loggedIn}
            onNavigate={closeMenu}
            onLogout={logout}
          />
          <ThemeToggle />
        </nav>

        <div className="flex items-center gap-2 sm:hidden">
          <ThemeToggle />

          <Dialog.Root open={menuOpen} onOpenChange={setMenuOpen}>
            <Dialog.Trigger asChild>
              <Button variant="ghost" size="sm" aria-label="Abrir menu">
                <Menu className="size-5" aria-hidden="true" />
              </Button>
            </Dialog.Trigger>

            <Dialog.Content side="right">
              <Dialog.Title>Menu</Dialog.Title>
              <nav
                aria-label="Principal"
                className="flex flex-col items-stretch gap-2"
              >
                <NavLinks
                  loggedIn={loggedIn}
                  onNavigate={closeMenu}
                  onLogout={logout}
                />
              </nav>
            </Dialog.Content>
          </Dialog.Root>
        </div>
      </Container>
    </header>
  );
}
