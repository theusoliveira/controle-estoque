import { Sidebar } from '@/components/features/sidebar';
import { BottomNav } from '@/components/features/bottom-nav';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-[100dvh] overflow-hidden">
      {/* Sidebar — visível apenas em telas >= md */}
      <div className="hidden md:flex md:shrink-0">
        <Sidebar />
      </div>

      {/* Conteúdo principal */}
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-7xl mx-auto px-4 md:px-6 py-4 md:py-6 pb-24 md:pb-6">
          {children}
        </div>
      </main>

      {/* Bottom navigation — visível apenas em mobile */}
      <div className="md:hidden">
        <BottomNav />
      </div>
    </div>
  );
}