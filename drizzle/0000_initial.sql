-- Migration: initial schema
-- Run this on your Neon database to create the tables

CREATE TYPE movimentacao_tipo AS ENUM ('entrada', 'saida');

CREATE TABLE IF NOT EXISTS categorias (
  id SERIAL PRIMARY KEY,
  nome TEXT NOT NULL UNIQUE,
  descricao TEXT,
  criado_em TIMESTAMP DEFAULT NOW() NOT NULL
);

CREATE TABLE IF NOT EXISTS produtos (
  id SERIAL PRIMARY KEY,
  nome TEXT NOT NULL,
  descricao TEXT,
  categoria_id INTEGER REFERENCES categorias(id),
  marca TEXT,
  sku TEXT UNIQUE,
  lote TEXT,
  validade TIMESTAMP,
  preco DECIMAL(10, 2),
  preco_custo DECIMAL(10, 2),
  quantidade INTEGER NOT NULL DEFAULT 0,
  quantidade_minima INTEGER DEFAULT 0,
  unidade TEXT DEFAULT 'un',
  localizacao TEXT,
  numero_nota TEXT,
  fornecedor TEXT,
  observacoes TEXT,
  ativo INTEGER NOT NULL DEFAULT 1,
  criado_em TIMESTAMP DEFAULT NOW() NOT NULL,
  atualizado_em TIMESTAMP DEFAULT NOW() NOT NULL
);

CREATE TABLE IF NOT EXISTS movimentacoes (
  id SERIAL PRIMARY KEY,
  produto_id INTEGER NOT NULL REFERENCES produtos(id),
  tipo movimentacao_tipo NOT NULL,
  quantidade INTEGER NOT NULL,
  quantidade_anterior INTEGER NOT NULL,
  quantidade_nova INTEGER NOT NULL,
  motivo TEXT,
  numero_nota TEXT,
  responsavel TEXT,
  observacoes TEXT,
  criado_em TIMESTAMP DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS produtos_nome_idx ON produtos(nome);
CREATE INDEX IF NOT EXISTS produtos_categoria_idx ON produtos(categoria_id);
CREATE INDEX IF NOT EXISTS produtos_sku_idx ON produtos(sku);
CREATE INDEX IF NOT EXISTS movimentacoes_produto_idx ON movimentacoes(produto_id);
CREATE INDEX IF NOT EXISTS movimentacoes_tipo_idx ON movimentacoes(tipo);
CREATE INDEX IF NOT EXISTS movimentacoes_criado_em_idx ON movimentacoes(criado_em);

-- Seed: initial categories
INSERT INTO categorias (nome, descricao) VALUES
  ('Alimentos', 'Produtos alimentícios em geral'),
  ('Bebidas', 'Bebidas diversas'),
  ('Limpeza', 'Produtos de limpeza'),
  ('Higiene', 'Produtos de higiene pessoal'),
  ('Eletrônicos', 'Eletrônicos e acessórios'),
  ('Ferramentas', 'Ferramentas e equipamentos'),
  ('Outros', 'Demais produtos')
ON CONFLICT (nome) DO NOTHING;
