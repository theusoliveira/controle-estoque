import type { Metadata } from 'next';
import { listarProdutos } from '@/actions/produtos';
import { listarCategorias } from '@/actions/categorias';
import { ProdutosClient } from '@/components/features/produtos-client';

export const metadata: Metadata = { title: 'Produtos' };
export const dynamic = 'force-dynamic';

export default async function ProdutosPage() {
  const [produtos, categorias] = await Promise.all([
    listarProdutos(),
    listarCategorias(),
  ]);

  return <ProdutosClient produtos={produtos} categorias={categorias} />;
}
