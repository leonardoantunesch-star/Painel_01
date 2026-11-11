'use client';
import { useEffect, useState } from 'react';
export function ConexaoSegura() {
  const [https, setHttps] = useState(false);
  useEffect(() => { setHttps(window.location.protocol === 'https:'); }, []);
  if (!https) return null;
  return <div className="selo-https" aria-label="Conexão protegida por HTTPS"><svg viewBox="0 0 40 48" width="30" height="36" aria-hidden="true"><path d="M10 21v-8a10 10 0 0 1 20 0v8" fill="none" stroke="currentColor" strokeWidth="4" /><rect x="4" y="20" width="32" height="25" rx="4" fill="currentColor"/><circle cx="20" cy="30" r="3" fill="white"/><path d="M20 31v6" stroke="white" strokeWidth="3"/></svg><span><strong>CONEXÃO PROTEGIDA</strong><small>HTTPS · dados criptografados</small></span></div>;
}
