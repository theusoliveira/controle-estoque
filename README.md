# EstoqueApp

Sistema de controle de estoque construído com **Next.js 16**, **Drizzle ORM** e **Neon (PostgreSQL serverless)**.

## Tecnologias

- **Next.js 16** — App Router, Server Components, Server Actions
- **Drizzle ORM** — ORM type-safe para PostgreSQL
- **Neon** — PostgreSQL serverless
- **Tailwind CSS v4** — Estilização
- **Radix UI** — Componentes acessíveis
- **React Hook Form + Zod** — Formulários e validação

## Funcionalidades

- Cadastro de produtos (nome, categoria, marca, SKU, lote, validade, preço, quantidade, NF, fornecedor...)
- Filtros na listagem: busca, categoria, estoque baixo, validade próxima
- Entrada e saída de estoque com histórico completo
- Dashboard com estatísticas e últimas movimentações
- Alertas visuais de estoque baixo e vencimento

## Setup

### 1. Variáveis de ambiente

```bash
cp .env.example .env.local
```

Edite `.env.local`:
```
DATABASE_URL="postgresql://user:password@ep-xxx.us-east-1.aws.neon.tech/neondb?sslmode=require"
```

### 2. Criar tabelas no Neon

Acesse o SQL Editor do seu projeto no console do Neon (https://console.neon.tech) e execute o conteúdo de `drizzle/0000_initial.sql`.

Ou via CLI:
```bash
npm run db:push
```

### 3. Rodar

```bash
npm install
npm run dev
```

Acesse: http://localhost:3000

## Scripts

| Script | Descrição |
|--------|-----------|
| `npm run dev` | Desenvolvimento |
| `npm run build` | Build produção |
| `npm run db:push` | Sincroniza schema |
| `npm run db:studio` | UI do banco (Drizzle Studio) |
