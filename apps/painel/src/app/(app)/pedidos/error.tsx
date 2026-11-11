'use client';
import Link from 'next/link';
export default function ErroPedidos({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <div className="card"><h1>Não foi possível carregar os pedidos</h1><p>O servidor não conseguiu consultar os dados. Tente novamente. Se continuar, informe o código abaixo para verificar os registros da hospedagem.</p>{error.digest && <p>Código: {error.digest}</p>}<div className="row"><button className="btn" onClick={reset}>Tentar novamente</button><Link className="btn line" href="/login">Fazer login novamente</Link></div></div>;
}
