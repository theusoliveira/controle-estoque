-- Migration: autenticação + multi-tenancy (organizações)
-- Run this on your Neon database after 0000_initial.sql

CREATE TYPE organizacao_papel AS ENUM ('admin', 'membro');

CREATE TABLE IF NOT EXISTS organizacoes (
  id SERIAL PRIMARY KEY,
  nome TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  ativa BOOLEAN NOT NULL DEFAULT TRUE,
  criado_em TIMESTAMP DEFAULT NOW() NOT NULL
);

CREATE TABLE IF NOT EXISTS usuarios (
  id TEXT PRIMARY KEY,
  nome TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  senha_hash TEXT NOT NULL,
  super_admin BOOLEAN NOT NULL DEFAULT FALSE,
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  criado_em TIMESTAMP DEFAULT NOW() NOT NULL
);

CREATE TABLE IF NOT EXISTS usuarios_organizacoes (
  id SERIAL PRIMARY KEY,
  usuario_id TEXT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  organizacao_id INTEGER NOT NULL REFERENCES organizacoes(id) ON DELETE CASCADE,
  papel organizacao_papel NOT NULL DEFAULT 'membro',
  criado_em TIMESTAMP DEFAULT NOW() NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS usuarios_organizacoes_usuario_org_idx
  ON usuarios_organizacoes(usuario_id, organizacao_id);
CREATE INDEX IF NOT EXISTS usuarios_organizacoes_organizacao_idx
  ON usuarios_organizacoes(organizacao_id);

CREATE TABLE IF NOT EXISTS convites (
  id SERIAL PRIMARY KEY,
  email TEXT NOT NULL,
  organizacao_id INTEGER NOT NULL REFERENCES organizacoes(id) ON DELETE CASCADE,
  papel organizacao_papel NOT NULL DEFAULT 'membro',
  token TEXT NOT NULL UNIQUE,
  criado_por_usuario_id TEXT REFERENCES usuarios(id),
  expira_em TIMESTAMP NOT NULL,
  aceito_em TIMESTAMP,
  criado_em TIMESTAMP DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS convites_token_idx ON convites(token);
CREATE INDEX IF NOT EXISTS convites_email_organizacao_idx ON convites(email, organizacao_id);

-- ---------------------------------------------------------------------------
-- Migra o estoque existente para uma organização padrão, para não perder
-- os dados já cadastrados antes do multi-tenancy existir.
-- ---------------------------------------------------------------------------

INSERT INTO organizacoes (nome, slug)
VALUES ('Organização Padrão', 'organizacao-padrao')
ON CONFLICT (slug) DO NOTHING;

ALTER TABLE categorias ADD COLUMN IF NOT EXISTS organizacao_id INTEGER;
ALTER TABLE produtos ADD COLUMN IF NOT EXISTS organizacao_id INTEGER;
ALTER TABLE movimentacoes ADD COLUMN IF NOT EXISTS organizacao_id INTEGER;

UPDATE categorias SET organizacao_id = (SELECT id FROM organizacoes WHERE slug = 'organizacao-padrao')
  WHERE organizacao_id IS NULL;
UPDATE produtos SET organizacao_id = (SELECT id FROM organizacoes WHERE slug = 'organizacao-padrao')
  WHERE organizacao_id IS NULL;
UPDATE movimentacoes SET organizacao_id = (SELECT id FROM organizacoes WHERE slug = 'organizacao-padrao')
  WHERE organizacao_id IS NULL;

ALTER TABLE categorias ALTER COLUMN organizacao_id SET NOT NULL;
ALTER TABLE produtos ALTER COLUMN organizacao_id SET NOT NULL;
ALTER TABLE movimentacoes ALTER COLUMN organizacao_id SET NOT NULL;

ALTER TABLE categorias ADD CONSTRAINT categorias_organizacao_id_fk
  FOREIGN KEY (organizacao_id) REFERENCES organizacoes(id) ON DELETE CASCADE;
ALTER TABLE produtos ADD CONSTRAINT produtos_organizacao_id_fk
  FOREIGN KEY (organizacao_id) REFERENCES organizacoes(id) ON DELETE CASCADE;
ALTER TABLE movimentacoes ADD CONSTRAINT movimentacoes_organizacao_id_fk
  FOREIGN KEY (organizacao_id) REFERENCES organizacoes(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS categorias_organizacao_idx ON categorias(organizacao_id);
CREATE INDEX IF NOT EXISTS produtos_organizacao_idx ON produtos(organizacao_id);
CREATE INDEX IF NOT EXISTS movimentacoes_organizacao_idx ON movimentacoes(organizacao_id);

-- categorias.nome era globalmente único; agora é único por organização
ALTER TABLE categorias DROP CONSTRAINT IF EXISTS categorias_nome_key;
CREATE UNIQUE INDEX IF NOT EXISTS categorias_organizacao_nome_idx ON categorias(organizacao_id, nome);

-- produtos.sku era globalmente único; agora é único por organização
ALTER TABLE produtos DROP CONSTRAINT IF EXISTS produtos_sku_key;
CREATE UNIQUE INDEX IF NOT EXISTS produtos_organizacao_sku_idx ON produtos(organizacao_id, sku);
