/**
 * Cria (ou promove) um super admin.
 *
 * Uso:
 *   npm run seed:super-admin -- "Nome Completo" "email@exemplo.com" "senhaForte123"
 */
import 'dotenv/config';
import { eq } from 'drizzle-orm';
import { db } from '../src/lib/db';
import { usuarios } from '../src/lib/db/schema';
import { gerarHashSenha } from '../src/lib/auth/senha';

async function main() {
  const [nome, email, senha] = process.argv.slice(2);

  if (!nome || !email || !senha) {
    console.error('Uso: npm run seed:super-admin -- "Nome" "email@exemplo.com" "senha"');
    process.exit(1);
  }

  if (senha.length < 8) {
    console.error('A senha deve ter ao menos 8 caracteres.');
    process.exit(1);
  }

  const emailNormalizado = email.toLowerCase().trim();
  const existente = await db.query.usuarios.findFirst({ where: eq(usuarios.email, emailNormalizado) });

  if (existente) {
    await db.update(usuarios).set({ superAdmin: true, ativo: true }).where(eq(usuarios.id, existente.id));
    console.log(`Usuário existente "${emailNormalizado}" agora é super admin.`);
    return;
  }

  const senhaHash = await gerarHashSenha(senha);
  const [novo] = await db
    .insert(usuarios)
    .values({ nome, email: emailNormalizado, senhaHash, superAdmin: true })
    .returning();

  console.log(`Super admin criado: ${novo.email} (id: ${novo.id})`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Erro ao criar super admin:', err);
    process.exit(1);
  });
