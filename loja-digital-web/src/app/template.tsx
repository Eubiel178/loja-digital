import type { ReactNode } from 'react';

export default function Template({ children }: { children: ReactNode }) {
  return <div className="animate-enter">{children}</div>;
}
