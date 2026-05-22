export type FiltrosProduto = {
  busca?: string;
  categoriaId?: number;
  marca?: string;
  ativo?: boolean;
  estoqueBaixo?: boolean;
  validadeProxima?: boolean;
};

export type FiltrosMovimentacao = {
  produtoId?: number;
  tipo?: 'entrada' | 'saida';
  dataInicio?: string;
  dataFim?: string;
};

export type EstatisticasDashboard = {
  totalProdutos: number;
  produtosAtivos: number;
  estoqueBaixo: number;
  validadeProxima: number;
  totalEntradas: number;
  totalSaidas: number;
  valorTotalEstoque: number;
};
