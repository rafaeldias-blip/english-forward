import Link from "next/link";
import { SignIn } from "@clerk/nextjs";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { isAuthConfigured } from "@/lib/access";
import { BrandMark } from "@/components/brand-mark";

export const dynamic = "force-dynamic";

export default function SignInPage() {
  const configured = isAuthConfigured();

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
        {configured ? (
          <SignIn routing="path" path="/sign-in" signUpUrl="/sign-up" forceRedirectUrl="/dashboard" />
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
