import Link from "next/link";
import { LockKeyhole } from "lucide-react";

export default function AccessDeniedPage() {
  return (
    <main className="simple-state">
      <div className="simple-state-icon"><LockKeyhole size={24} /></div>
      <h1>Acesso ainda não liberado</h1>
      <p>Esta conta não está na lista privada do curso ou a autenticação ainda não foi configurada.</p>
      <Link className="primary-link" href="/">Voltar ao início</Link>
    </main>
  );
}
