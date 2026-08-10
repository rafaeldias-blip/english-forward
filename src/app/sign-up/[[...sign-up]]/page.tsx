import Link from "next/link";
import { SignUp } from "@clerk/nextjs";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { isAuthConfigured } from "@/lib/access";
import { BrandMark } from "@/components/brand-mark";

export default function SignUpPage() {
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
          <SignUp routing="path" path="/sign-up" signInUrl="/sign-in" forceRedirectUrl="/dashboard" />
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
