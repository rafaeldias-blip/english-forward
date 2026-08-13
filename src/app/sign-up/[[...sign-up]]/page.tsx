import Link from "next/link";
import { ArrowLeft, ShieldCheck, UserPlus } from "lucide-react";
import { signInWithGoogleAction, signUpAction } from "@/app/auth/actions";
import { BrandMark } from "@/components/brand-mark";
import { isAuthConfigured } from "@/lib/access";

export const dynamic = "force-dynamic";

const errorMessages: Record<string, string> = {
  configuration: "O cadastro ainda está sendo configurado. Tente novamente em alguns minutos.",
  "email-rate": "Muitos e-mails foram solicitados. Aguarde alguns minutos e tente novamente.",
  "password-length": "A senha precisa ter entre 8 e 128 caracteres.",
  "password-match": "As duas senhas precisam ser iguais.",
  permission: "Esse e-mail ainda não foi liberado pelo administrador.",
  required: "Preencha todos os campos.",
  signup: "Não foi possível criar a conta agora. Confira os dados e tente novamente."
};

type SignUpPageProps = { searchParams: Promise<{ error?: string }> };

export default async function SignUpPage({ searchParams }: SignUpPageProps) {
  const { error } = await searchParams;

  return (
    <main className="auth-shell">
      <section className="auth-copy">
        <Link className="back-link" href="/"><ArrowLeft size={16} /> Voltar</Link>
        <div className="landing-brand"><BrandMark /><span><strong>English</strong> Forward</span></div>
        <h1>Crie seu acesso.</h1>
        <p>Use exatamente o e-mail que o administrador liberou para você.</p>
        <span className="security-note"><ShieldCheck size={17} /> Conta individual · progresso privado</span>
      </section>
      <section className="auth-panel">
        {isAuthConfigured() ? (
          <div className="auth-card">
            <div className="auth-card-heading">
              <span><UserPlus size={20} /></span>
              <div><p className="eyebrow">Primeiro acesso</p><h2>Criar conta</h2></div>
            </div>
            {error && <p className="auth-feedback error" role="status">{errorMessages[error] || errorMessages.signup}</p>}
            <form action={signInWithGoogleAction}>
              <input type="hidden" name="next" value="/dashboard" />
              <button className="social-auth-button" type="submit">
                <span className="google-mark" aria-hidden="true">G</span>
                Criar acesso com Google
              </button>
            </form>
            <div className="auth-divider"><span>ou crie uma senha</span></div>
            <form className="auth-form" action={signUpAction}>
              <label htmlFor="sign-up-name">Primeiro nome</label>
              <input id="sign-up-name" name="firstName" autoComplete="given-name" required />
              <label htmlFor="sign-up-email">E-mail liberado</label>
              <input id="sign-up-email" name="email" type="email" autoComplete="email" required />
              <label htmlFor="sign-up-password">Senha</label>
              <input id="sign-up-password" name="password" type="password" minLength={8} maxLength={128} autoComplete="new-password" required />
              <label htmlFor="sign-up-confirm-password">Confirmar senha</label>
              <input id="sign-up-confirm-password" name="confirmPassword" type="password" minLength={8} maxLength={128} autoComplete="new-password" required />
              <small>Use entre 8 e 128 caracteres.</small>
              <button className="primary-button" type="submit">Criar meu acesso</button>
            </form>
            <p className="auth-switch">Já tem uma conta? <Link href="/sign-in">Entrar</Link></p>
          </div>
        ) : (
          <div className="configuration-card">
            <strong>Cadastro em configuração</strong>
            <p>As chaves seguras de autenticação precisam ser adicionadas no ambiente de hospedagem.</p>
            <Link className="primary-link" href="/preview">Abrir demonstração</Link>
          </div>
        )}
      </section>
    </main>
  );
}
