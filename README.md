# EstoqueApp

Sistema de controle de estoque construído com **Next.js 16**, **Drizzle ORM** e **Neon (PostgreSQL serverless)**.

## Tecnologias

- **Next.js 16** — App Router, Server Components, Server Actions
- **Auth.js (NextAuth v5)** — Autenticação por e-mail/senha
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
- **Autenticação e multi-tenancy por organização:**
  - Login por e-mail/senha; cadastro somente via convite (sem autoatendimento)
  - Cada organização só enxerga seus próprios produtos, categorias e movimentações
  - Um usuário pode pertencer a várias organizações e trocar de contexto pelo seletor na barra lateral
  - Papéis: **Super Admin** (cria organizações e gera convites para qualquer uma; gerencia todos os usuários do sistema, podendo ativar/desativar ou excluir contas permanentemente), **Admin da organização** (convida/gerencia membros da própria organização) e **Membro**
  - Cadastro de organização com dados completos: CNPJ/CPF, telefone, endereço e dados do responsável
  - Convites são links com token (7 dias de validade) — não há envio de e-mail automático; o admin copia e envia manualmente

## Setup

### 1. Variáveis de ambiente

```bash
cp .env.example .env.local
```

Edite `.env.local`:
```
DATABASE_URL="postgresql://user:password@ep-xxx.us-east-1.aws.neon.tech/neondb?sslmode=require"
AUTH_SECRET="gere-com-npx-auth-secret-ou-openssl-rand--base64-33"
```

### 2. Criar tabelas no Neon

Acesse o SQL Editor do seu projeto no console do Neon (https://console.neon.tech) e execute, **nesta ordem**:
1. `drizzle/0000_initial.sql`
2. `drizzle/0001_auth_multitenancy.sql`
3. `drizzle/0002_dados_organizacao_exclusao_usuario.sql`

A segunda migration cria as tabelas de organizações/usuários/convites e migra os dados de estoque já existentes para uma "Organização Padrão". A terceira adiciona os campos cadastrais da organização (CNPJ/CPF, endereço, responsável) e ajusta uma constraint para permitir excluir usuários permanentemente.

### 3. Instalar e criar o primeiro super admin

```bash
npm install
npm run seed:super-admin -- "Seu Nome" "voce@empresa.com" "senhaForte123"
```

Esse usuário poderá acessar `/admin`, criar organizações e gerar convites para os demais usuários.

### 4. Rodar

```bash
npm run dev
```

Acesse: http://localhost:3000 (redireciona para `/login`)

## Scripts

| Script | Descrição |
|--------|-----------|
| `npm run dev` | Desenvolvimento |
| `npm run build` | Build produção |
| `npm run db:push` | Sincroniza schema |
| `npm run db:studio` | UI do banco (Drizzle Studio) |
| `npm run seed:super-admin` | Cria/promove um usuário a super admin |
