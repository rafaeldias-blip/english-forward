import Link from "next/link";
import { ArrowLeft, KeyRound, ShieldCheck } from "lucide-react";
import { updatePasswordAction } from "@/app/auth/actions";
import { BrandMark } from "@/components/brand-mark";

export const dynamic = "force-dynamic";

const errorMessages: Record<string, string> = {
  configuration: "A recuperação ainda está sendo configurada.",
  "password-length": "A senha precisa ter entre 8 e 128 caracteres.",
  "password-match": "As duas senhas precisam ser iguais."
};

type ResetPasswordPageProps = { searchParams: Promise<{ error?: string }> };

export default async function ResetPasswordPage({ searchParams }: ResetPasswordPageProps) {
  const { error } = await searchParams;

  return (
    <main className="auth-shell">
      <section className="auth-copy">
        <Link className="back-link" href="/sign-in"><ArrowLeft size={16} /> Voltar ao login</Link>
        <div className="landing-brand"><BrandMark /><span><strong>English</strong> Forward</span></div>
        <h1>Escolha uma nova senha.</h1>
        <p>Depois de salvar, você seguirá diretamente para suas aulas.</p>
        <span className="security-note"><ShieldCheck size={17} /> Sessão verificada pelo link do e-mail</span>
      </section>
      <section className="auth-panel">
        <div className="auth-card">
          <div className="auth-card-heading"><span><KeyRound size={20} /></span><div><p className="eyebrow">Conta protegida</p><h2>Atualizar senha</h2></div></div>
          {error && <p className="auth-feedback error" role="status">{errorMessages[error] || "Não foi possível atualizar a senha."}</p>}
          <form className="auth-form" action={updatePasswordAction}>
            <label htmlFor="new-password">Nova senha</label>
            <input id="new-password" name="password" type="password" minLength={8} maxLength={128} autoComplete="new-password" required />
            <label htmlFor="confirm-new-password">Confirmar nova senha</label>
            <input id="confirm-new-password" name="confirmPassword" type="password" minLength={8} maxLength={128} autoComplete="new-password" required />
            <small>Use entre 8 e 128 caracteres.</small>
            <button className="primary-button" type="submit">Salvar nova senha</button>
          </form>
        </div>
      </section>
    </main>
  );
}
