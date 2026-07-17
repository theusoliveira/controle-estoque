-- Migration: colunas de controle de tentativas de login (mitigação de força bruta)
-- Run this on your Neon database after 0002_dados_organizacao_exclusao_usuario.sql

ALTER TABLE usuarios
  ADD COLUMN IF NOT EXISTS tentativas_login_falhas INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS bloqueado_ate TIMESTAMP;
