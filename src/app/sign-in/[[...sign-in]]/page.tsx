import Link from "next/link";
import { ArrowLeft, LogIn, ShieldCheck } from "lucide-react";
import { signInAction, signInWithGoogleAction } from "@/app/auth/actions";
import { BrandMark } from "@/components/brand-mark";
import { isAuthConfigured } from "@/lib/access";
import { getSafeRedirect } from "@/lib/safe-redirect";

export const dynamic = "force-dynamic";

const errorMessages: Record<string, string> = {
  confirmation: "Esse link expirou ou já foi usado. Solicite um novo cadastro ou recuperação.",
  configuration: "O login ainda está sendo configurado. Tente novamente em alguns minutos.",
  credentials: "E-mail ou senha incorretos.",
  oauth: "Não foi possível entrar com o Google. Tente novamente.",
  required: "Preencha seu e-mail e sua senha.",
  "reset-session": "O link de recuperação expirou. Solicite um novo link."
};

const statusMessages: Record<string, string> = {
  "check-email": "Enviamos um link de confirmação. Depois de ativar a conta, o acesso ao curso ficará aguardando liberação.",
  "signed-out": "Você saiu da sua conta com segurança."
};

type SignInPageProps = {
  searchParams: Promise<{ error?: string; status?: string; next?: string }>;
};

export default async function SignInPage({ searchParams }: SignInPageProps) {
  const query = await searchParams;
  const next = getSafeRedirect(query.next);
  const feedback = (query.error && errorMessages[query.error]) ||
    (query.status && statusMessages[query.status]);

  return (
    <main className="auth-shell">
      <section className="auth-copy">
        <Link href="/" className="back-link"><ArrowLeft size={16} /> Voltar</Link>
        <div className="landing-brand"><BrandMark /><span><strong>English</strong> Forward</span></div>
        <h1>Bem-vindo de volta.</h1>
        <p>Entre para continuar exatamente da aula em que você parou.</p>
        <span className="security-note"><ShieldCheck size={18} /> Sessão protegida e progresso individual</span>
      </section>
      <section className="auth-panel">
        {isAuthConfigured() ? (
          <div className="auth-card">
            <div className="auth-card-heading">
              <span><LogIn size={20} /></span>
              <div><p className="eyebrow">Área do aluno</p><h2>Entrar</h2></div>
            </div>
            {feedback && <p className={query.error ? "auth-feedback error" : "auth-feedback"} role="status">{feedback}</p>}
            <form action={signInWithGoogleAction}>
              <input type="hidden" name="next" value={next} />
              <button className="social-auth-button" type="submit">
                <span className="google-mark" aria-hidden="true">G</span>
                Continuar com Google
              </button>
            </form>
            <div className="auth-divider"><span>ou entre com e-mail</span></div>
            <form className="auth-form" action={signInAction}>
              <input type="hidden" name="next" value={next} />
              <label htmlFor="sign-in-email">E-mail</label>
              <input id="sign-in-email" name="email" type="email" autoComplete="email" required />
              <div className="auth-label-row"><label htmlFor="sign-in-password">Senha</label><Link href="/forgot-password">Esqueci minha senha</Link></div>
              <input id="sign-in-password" name="password" type="password" autoComplete="current-password" required />
              <button className="primary-button" type="submit">Entrar na minha conta</button>
            </form>
            <p className="auth-switch">Ainda não tem senha? <Link href="/sign-up">Criar meu acesso</Link></p>
          </div>
        ) : (
          <div className="configuration-card">
            <strong>Login pronto para configuração</strong>
            <p>A autenticação será ativada antes da publicação. Enquanto isso, use a demonstração para avaliar o curso.</p>
            <Link className="primary-link" href="/preview">Abrir demonstração</Link>
          </div>
        )}
      </section>
    </main>
  );
}
