import Link from "next/link";
import { LockKeyhole } from "lucide-react";

export default function AccessDeniedPage() {
  return (
    <main className="simple-state">
      <div className="simple-state-icon"><LockKeyhole size={24} /></div>
      <h1>Acesso ainda não liberado</h1>
      <p>Sua conta foi criada e está aguardando liberação. Peça ao administrador para cadastrar exatamente o e-mail usado no login.</p>
      <div className="landing-actions">
        <Link className="primary-link" href="/sign-in">Entrar com outra conta</Link>
        <Link className="secondary-link" href="/">Voltar ao início</Link>
      </div>
    </main>
  );
}
