import 'server-only';
import { z } from 'zod';

/**
 * Contrato único de retorno das Server Actions.
 *
 * `camposErro` mapeia nome do campo -> mensagem, para que o formulário no
 * cliente possa destacar exatamente o input problemático em vez de exibir
 * apenas um toast genérico.
 */
export type ResultadoAction<T = undefined> =
  | ({ sucesso: true } & (T extends undefined ? object : T))
  | { sucesso: false; erro: string; camposErro?: Record<string, string> };

/** Códigos de erro do PostgreSQL que sabemos traduzir para o usuário. */
const PG_VIOLACAO_UNICIDADE = '23505';
const PG_VIOLACAO_CHAVE_ESTRANGEIRA = '23503';

/**
 * Traduz constraints do banco em mensagem + campo. Sem isso, um SKU duplicado
 * chega ao usuário como "Erro ao cadastrar produto", que não diz o que corrigir.
 */
const MENSAGENS_CONSTRAINT: Record<string, { campo?: string; mensagem: string }> = {
  produtos_organizacao_sku_idx: {
    campo: 'sku',
    mensagem: 'Já existe um produto com este SKU nesta organização',
  },
  categorias_organizacao_nome_idx: {
    campo: 'nome',
    mensagem: 'Já existe uma categoria com este nome',
  },
  organizacoes_documento_idx: {
    campo: 'documento',
    mensagem: 'Já existe uma organização cadastrada com este CNPJ/CPF',
  },
  // UNIQUE declarado inline no CREATE TABLE -> Postgres nomeia como <tabela>_<coluna>_key
  usuarios_email_key: {
    campo: 'email',
    mensagem: 'Já existe um usuário com este e-mail',
  },
  organizacoes_slug_key: {
    mensagem: 'Já existe uma organização com este identificador (slug)',
  },
  usuarios_organizacoes_usuario_org_idx: {
    mensagem: 'Este usuário já é membro desta organização',
  },
  // FK declarada inline -> Postgres nomeia como <tabela>_<coluna>_fkey
  movimentacoes_produto_id_fkey: {
    mensagem:
      'Este produto possui movimentações registradas e não pode ser excluído. Considere desativá-lo.',
  },
};

type ErroBanco = { code?: string; constraint?: string };

function comoErroBanco(err: unknown): ErroBanco | null {
  if (typeof err !== 'object' || err === null) return null;
  const candidato = err as ErroBanco;
  return typeof candidato.code === 'string' ? candidato : null;
}

/**
 * Converte qualquer exceção lançada dentro de uma Server Action no formato de
 * resultado que o cliente entende, e registra no log apenas o necessário.
 *
 * O log propositalmente NÃO despeja o objeto de erro inteiro: em drivers de
 * Postgres ele carrega o SQL executado e os parâmetros — ou seja, dados de
 * clientes e hashes acabariam nos logs de produção.
 */
export function tratarErroAction(
  err: unknown,
  contexto: string,
  mensagemGenerica: string
): { sucesso: false; erro: string; camposErro?: Record<string, string> } {
  if (err instanceof z.ZodError) {
    const camposErro: Record<string, string> = {};
    for (const issue of err.issues) {
      const campo = issue.path.join('.');
      if (campo && !camposErro[campo]) {
        camposErro[campo] = issue.message;
      }
    }
    const primeira = Object.values(camposErro)[0];
    return {
      sucesso: false,
      erro: primeira ?? 'Verifique os dados informados',
      camposErro: Object.keys(camposErro).length > 0 ? camposErro : undefined,
    };
  }

  const erroBanco = comoErroBanco(err);

  if (erroBanco) {
    const conhecido = erroBanco.constraint
      ? MENSAGENS_CONSTRAINT[erroBanco.constraint]
      : undefined;

    if (
      conhecido &&
      (erroBanco.code === PG_VIOLACAO_UNICIDADE ||
        erroBanco.code === PG_VIOLACAO_CHAVE_ESTRANGEIRA)
    ) {
      return {
        sucesso: false,
        erro: conhecido.mensagem,
        camposErro: conhecido.campo ? { [conhecido.campo]: conhecido.mensagem } : undefined,
      };
    }

    console.error(
      `[${contexto}] erro de banco`,
      JSON.stringify({ code: erroBanco.code, constraint: erroBanco.constraint })
    );
    return { sucesso: false, erro: mensagemGenerica };
  }

  console.error(`[${contexto}]`, err instanceof Error ? err.message : 'erro desconhecido');
  return { sucesso: false, erro: mensagemGenerica };
}
