import type { Metadata } from 'next';
import { listarCategoriasComContagem } from '@/actions/categorias';
import { CategoriasClient } from '@/components/features/categorias-client';

export const metadata: Metadata = { title: 'Categorias' };
export const dynamic = 'force-dynamic';

export default async function CategoriasPage() {
  const categorias = await listarCategoriasComContagem();

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Categorias</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Organize seus produtos em categorias. Elas ficam disponíveis apenas dentro desta organização.
        </p>
      </div>

      <CategoriasClient categoriasIniciais={categorias} />
    </div>
  );
}
