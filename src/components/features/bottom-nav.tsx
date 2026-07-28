'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, Package, ArrowLeftRight, Tag, Settings, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';

const navItemsBase = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/produtos', label: 'Produtos', icon: Package },
  { href: '/categorias', label: 'Categorias', icon: Tag },
  { href: '/movimentacoes', label: 'Movim.', icon: ArrowLeftRight },
];

export function BottomNav({ superAdmin }: { superAdmin?: boolean }) {
  const pathname = usePathname();

  // No desktop, "Administração" tem item próprio na sidebar. No mobile,
  // faltava um jeito de chegar lá — o super admin ficava sem acesso à
  // área de admin a não ser digitando a URL manualmente.
  const navItems = superAdmin
    ? [...navItemsBase, { href: '/admin', label: 'Admin', icon: ShieldCheck }, { href: '/configuracoes', label: 'Config.', icon: Settings }]
    : [...navItemsBase, { href: '/configuracoes', label: 'Config.', icon: Settings }];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-slate-200">
      <div className="flex items-stretch h-16">
        {navItems.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'relative flex flex-1 flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors',
                active ? 'text-brand-700' : 'text-slate-400'
              )}
            >
              <Icon size={20} strokeWidth={active ? 2.5 : 1.8} />
              <span>{label}</span>
              {active && (
                <span className="absolute bottom-0 w-8 h-0.5 bg-brand-600 rounded-t-full" />
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}