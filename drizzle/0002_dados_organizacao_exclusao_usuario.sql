-- Migration: dados cadastrais da organização (CNPJ/CPF, endereço, responsável)
-- e ajuste para permitir excluir usuários definitivamente.
-- Run this on your Neon database after 0001_auth_multitenancy.sql

CREATE TYPE tipo_documento AS ENUM ('cnpj', 'cpf');

ALTER TABLE organizacoes
  ADD COLUMN IF NOT EXISTS tipo_documento tipo_documento,
  ADD COLUMN IF NOT EXISTS documento TEXT,
  ADD COLUMN IF NOT EXISTS telefone TEXT,
  ADD COLUMN IF NOT EXISTS cep TEXT,
  ADD COLUMN IF NOT EXISTS logradouro TEXT,
  ADD COLUMN IF NOT EXISTS numero TEXT,
  ADD COLUMN IF NOT EXISTS complemento TEXT,
  ADD COLUMN IF NOT EXISTS bairro TEXT,
  ADD COLUMN IF NOT EXISTS cidade TEXT,
  ADD COLUMN IF NOT EXISTS uf TEXT,
  ADD COLUMN IF NOT EXISTS responsavel_nome TEXT,
  ADD COLUMN IF NOT EXISTS responsavel_email TEXT,
  ADD COLUMN IF NOT EXISTS responsavel_telefone TEXT,
  ADD COLUMN IF NOT EXISTS observacoes TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS organizacoes_documento_idx ON organizacoes(documento);

-- Permite excluir um usuário mesmo que ele tenha criado convites no passado
-- (o convite deixa de referenciar quem criou, em vez de bloquear a exclusão)
ALTER TABLE convites DROP CONSTRAINT IF EXISTS convites_criado_por_usuario_id_fkey;
ALTER TABLE convites
  ADD CONSTRAINT convites_criado_por_usuario_id_fkey
  FOREIGN KEY (criado_por_usuario_id) REFERENCES usuarios(id) ON DELETE SET NULL;
