import Link from "next/link";
import { ArrowLeft, CheckCircle2, ShieldCheck, Trash2, UserPlus, Users } from "lucide-react";
import { addMemberAction, removeMemberAction } from "@/app/admin/actions";
import { getAdminEmail, getInitialStudentEmails, requireAdmin } from "@/lib/access";
import { listAccessMembers, MAX_ACTIVE_MEMBERS } from "@/lib/access-members";

export const dynamic = "force-dynamic";

const statusMessages: Record<string, string> = {
  added: "Acesso liberado. A pessoa já pode entrar ou criar a conta usando esse e-mail.",
  removed: "Acesso removido com segurança.",
  limit: "O limite de cinco pessoas já foi atingido.",
  "invalid-email": "Digite um endereço de e-mail válido.",
  "database-error": "Não foi possível atualizar os acessos agora. Tente novamente.",
  "rate-limit": "Muitas alterações em pouco tempo. Aguarde um minuto e tente novamente."
};

export default async function AdminPage({
  searchParams
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const admin = await requireAdmin();
  const members = await listAccessMembers(getAdminEmail(), getInitialStudentEmails());
  const { status } = await searchParams;
  const message = status ? statusMessages[status] : null;

  return (
    <main className="admin-shell">
      <section className="admin-page">
        <header className="admin-header">
          <div>
            <Link className="back-link admin-back" href="/dashboard">
              <ArrowLeft size={16} /> Voltar ao curso
            </Link>
            <p className="eyebrow">Área administrativa</p>
            <h1>Gerenciar acessos</h1>
            <p>Somente você pode liberar ou remover alunos. O limite total é de cinco pessoas.</p>
          </div>
          <div className="admin-identity">
            <ShieldCheck size={19} />
            <span><strong>Administrador</strong>{admin.email}</span>
          </div>
        </header>

        {message && (
          <div className={`admin-message${status === "added" || status === "removed" ? " success" : ""}`} role="status">
            <CheckCircle2 size={18} /> {message}
          </div>
        )}

        <div className="admin-grid">
          <section className="admin-card">
            <div className="admin-card-heading">
              <div><p className="eyebrow">Novo aluno</p><h2>Liberar um e-mail</h2></div>
              <UserPlus size={22} />
            </div>
            <p>A pessoa deverá entrar ou criar a conta usando exatamente o e-mail cadastrado.</p>
            <form className="access-form" action={addMemberAction}>
              <label htmlFor="member-email">E-mail da pessoa</label>
              <div>
                <input id="member-email" name="email" type="email" autoComplete="email" placeholder="nome@exemplo.com" required maxLength={254} />
                <button className="primary-button" type="submit" disabled={members.length >= MAX_ACTIVE_MEMBERS}>
                  <UserPlus size={17} /> Liberar acesso
                </button>
              </div>
            </form>
          </section>

          <section className="admin-card members-card">
            <div className="admin-card-heading">
              <div><p className="eyebrow">Pessoas autorizadas</p><h2>{members.length} de {MAX_ACTIVE_MEMBERS} acessos</h2></div>
              <Users size={22} />
            </div>
            <div className="member-list">
              {members.map((member) => (
                <div className="member-row" key={member.email}>
                  <span className={`member-avatar${member.role === "admin" ? " admin" : ""}`}>
                    {member.email.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="member-copy">
                    <strong>{member.email}</strong>
                    <span>{member.role === "admin" ? "Administrador · acesso permanente" : "Aluno autorizado"}</span>
                  </span>
                  {member.role === "student" && (
                    <form action={removeMemberAction}>
                      <input type="hidden" name="email" value={member.email} />
                      <button className="remove-member" type="submit" aria-label={`Remover acesso de ${member.email}`}>
                        <Trash2 size={17} /> Remover
                      </button>
                    </form>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>

        <footer className="admin-security-note">
          <ShieldCheck size={17} /> Todas as alterações são revalidadas no servidor; alunos não conseguem acessar esta página ou suas ações.
        </footer>
      </section>
    </main>
  );
}
