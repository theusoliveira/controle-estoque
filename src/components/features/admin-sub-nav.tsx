'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

const itens = [
  { href: '/admin', label: 'Organizações' },
  { href: '/admin/usuarios', label: 'Usuários' },
];

export function AdminSubNav() {
  const pathname = usePathname();

  return (
    <nav className="flex gap-1 -mb-px">
      {itens.map(({ href, label }) => {
        const active = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              'px-3 py-2.5 text-sm font-medium border-b-2 transition-colors',
              active
                ? 'border-brand-600 text-brand-700'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
