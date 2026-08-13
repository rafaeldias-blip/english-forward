import Link from "next/link";
import { ArrowLeft, KeyRound, ShieldCheck } from "lucide-react";
import { requestPasswordResetAction } from "@/app/auth/actions";
import { BrandMark } from "@/components/brand-mark";

export const dynamic = "force-dynamic";

type ForgotPasswordPageProps = {
  searchParams: Promise<{ error?: string; status?: string }>;
};

export default async function ForgotPasswordPage({ searchParams }: ForgotPasswordPageProps) {
  const query = await searchParams;
  const feedback = query.error === "email-rate"
    ? "Muitos e-mails foram solicitados. Aguarde alguns minutos e tente novamente."
    : query.error
      ? "Informe seu e-mail."
      : query.status
        ? "Se esse e-mail tiver acesso, você receberá um link para criar uma nova senha."
        : null;

  return (
    <main className="auth-shell">
      <section className="auth-copy">
        <Link className="back-link" href="/sign-in"><ArrowLeft size={16} /> Voltar ao login</Link>
        <div className="landing-brand"><BrandMark /><span><strong>English</strong> Forward</span></div>
        <h1>Recupere sua senha.</h1>
        <p>Enviaremos um link protegido para o e-mail cadastrado.</p>
        <span className="security-note"><ShieldCheck size={17} /> Link temporário e uso individual</span>
      </section>
      <section className="auth-panel">
        <div className="auth-card">
          <div className="auth-card-heading"><span><KeyRound size={20} /></span><div><p className="eyebrow">Recuperação</p><h2>Nova senha</h2></div></div>
          {feedback && <p className={query.error ? "auth-feedback error" : "auth-feedback"} role="status">{feedback}</p>}
          <form className="auth-form" action={requestPasswordResetAction}>
            <label htmlFor="reset-email">E-mail</label>
            <input id="reset-email" name="email" type="email" autoComplete="email" required />
            <button className="primary-button" type="submit">Enviar link protegido</button>
          </form>
          <p className="auth-switch"><Link href="/sign-in">Voltar para entrar</Link></p>
        </div>
      </section>
    </main>
  );
}
