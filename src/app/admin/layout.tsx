import Link from 'next/link';
import { ShieldCheck, LayoutDashboard } from 'lucide-react';
import { exigirSuperAdmin } from '@/lib/auth/organizacao-context';
import { SairButton } from '@/components/features/sair-button';
import { AdminSubNav } from '@/components/features/admin-sub-nav';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await exigirSuperAdmin();

  return (
    <div className="min-h-[100dvh] bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="max-w-5xl mx-auto px-4 md:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-brand-600 flex items-center justify-center">
              <ShieldCheck size={14} className="text-white" />
            </div>
            <span className="font-semibold text-slate-900 text-sm">Área administrativa</span>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/dashboard"
              className="h-9 inline-flex items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-slate-600 hover:bg-slate-100"
            >
              <LayoutDashboard size={15} />
              Ir para o app
            </Link>
            <SairButton />
          </div>
        </div>
        <div className="max-w-5xl mx-auto px-4 md:px-6">
          <AdminSubNav />
        </div>
      </header>
      <main className="max-w-5xl mx-auto px-4 md:px-6 py-6">{children}</main>
    </div>
  );
}
