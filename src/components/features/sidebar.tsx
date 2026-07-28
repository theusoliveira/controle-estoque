'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Package,
  ArrowLeftRight,
  Tag,
  Settings,
  BarChart3,
  ShieldCheck,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { OrgSwitcher } from './org-switcher';
import { SairButton } from './sair-button';

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/produtos', label: 'Produtos', icon: Package },
  { href: '/categorias', label: 'Categorias', icon: Tag },
  { href: '/movimentacoes', label: 'Movimentações', icon: ArrowLeftRight },
];

const COLLAPSE_KEY = 'sidebar-recolhida';

interface SidebarProps {
  usuario: { nome: string; email: string; superAdmin: boolean };
  organizacoes: { id: number; nome: string; papel: 'admin' | 'membro' }[];
  organizacaoAtivaId: number;
}

function ItemNav({
  href,
  label,
  Icon,
  active,
  colapsada,
}: {
  href: string;
  label: string;
  Icon: React.ComponentType<{ size?: number }>;
  active: boolean;
  colapsada: boolean;
}) {
  return (
    <Link
      href={href}
      title={colapsada ? label : undefined}
      className={cn(
        'group relative flex items-center gap-2.5 rounded-lg py-2.5 text-sm font-medium transition-colors',
        colapsada ? 'justify-center px-2' : 'px-3',
        active
          ? 'bg-brand-50 text-brand-700'
          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
      )}
    >
      {/* Barra de destaque à esquerda para o item ativo — mais discreta que
          um preenchimento sólido, convenção comum em SaaS densos. */}
      <span
        className={cn(
          'absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-full bg-brand-600 transition-opacity',
          active ? 'opacity-100' : 'opacity-0'
        )}
      />
      <Icon size={16} />
      {!colapsada && label}
    </Link>
  );
}

export function Sidebar({ usuario, organizacoes, organizacaoAtivaId }: SidebarProps) {
  const pathname = usePathname();
  const [colapsada, setColapsada] = useState(false);

  useEffect(() => {
    // Leitura de localStorage (sistema externo ao React) só é possível no
    // client, então precisa ser em efeito — não há como evitar o setState
    // aqui sem introduzir um mismatch de hidratação.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setColapsada(localStorage.getItem(COLLAPSE_KEY) === '1');
  }, []);

  const alternarColapso = () => {
    setColapsada((atual) => {
      const novo = !atual;
      localStorage.setItem(COLLAPSE_KEY, novo ? '1' : '0');
      return novo;
    });
  };

  const iniciais = usuario.nome
    .split(' ')
    .slice(0, 2)
    .map((parte) => parte[0])
    .join('')
    .toUpperCase();

  return (
    <aside
      className={cn(
        'shrink-0 flex flex-col h-full border-r border-slate-200 bg-white transition-[width] duration-150',
        colapsada ? 'w-[68px]' : 'w-60'
      )}
    >
      {/* Logo */}
      <div
        className={cn(
          'flex items-center gap-2.5 py-5 border-b border-slate-100',
          colapsada ? 'justify-center px-2' : 'px-5'
        )}
      >
        <div className="w-8 h-8 shrink-0 rounded-lg bg-brand-600 flex items-center justify-center">
          <BarChart3 size={16} className="text-white" />
        </div>
        {!colapsada && <span className="font-semibold text-slate-900 text-sm">EstoqueApp</span>}
      </div>

      {/* Organização ativa */}
      {!colapsada && (
        <div className="px-3 pt-3">
          <OrgSwitcher organizacoes={organizacoes} ativaId={organizacaoAtivaId} />
        </div>
      )}

      {/* Nav */}
      <nav className={cn('flex-1 py-3 space-y-0.5', colapsada ? 'px-2' : 'px-3')}>
        {!colapsada && (
          <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Principal
          </p>
        )}
        {navItems.map(({ href, label, icon }) => (
          <ItemNav
            key={href}
            href={href}
            label={label}
            Icon={icon}
            active={pathname === href || pathname.startsWith(`${href}/`)}
            colapsada={colapsada}
          />
        ))}

        {usuario.superAdmin && (
          <>
            {!colapsada && (
              <p className="px-3 pb-1.5 pt-3 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Sistema
              </p>
            )}
            <ItemNav
              href="/admin"
              label="Administração"
              Icon={ShieldCheck}
              active={pathname.startsWith('/admin')}
              colapsada={colapsada}
            />
          </>
        )}
      </nav>

      {/* Footer */}
      <div className={cn('py-4 border-t border-slate-100 space-y-2', colapsada ? 'px-2' : 'px-3')}>
        {!colapsada && (
          <div className="flex items-center gap-2.5 px-3">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-100 text-[11px] font-semibold text-brand-700">
              {iniciais}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-900 truncate">{usuario.nome}</p>
              <p className="text-xs text-slate-500 truncate">{usuario.email}</p>
            </div>
          </div>
        )}

        <ItemNav
          href="/configuracoes"
          label="Configurações"
          Icon={Settings}
          active={pathname.startsWith('/configuracoes')}
          colapsada={colapsada}
        />

        <SairButton className={colapsada ? 'w-full !px-0' : 'w-full'} colapsada={colapsada} />

        <button
          onClick={alternarColapso}
          title={colapsada ? 'Expandir menu' : 'Recolher menu'}
          className={cn(
            'flex items-center gap-2.5 rounded-lg py-2 text-xs font-medium text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors w-full',
            colapsada ? 'justify-center px-2' : 'px-3'
          )}
        >
          {colapsada ? <PanelLeftOpen size={15} /> : <PanelLeftClose size={15} />}
          {!colapsada && 'Recolher menu'}
        </button>
      </div>
    </aside>
  );
}
