'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { paginaPublicaParaMedicao } from '@/lib/medicao';

const CHAVE = 'eder-cookies-v1';
const ABRIR = 'eder:preferencias-cookies';
const VALIDADE = 180 * 86400 * 1000;
type Escolha = { analytics: boolean; expira: number; id: string };
type JanelaAnalytics = Window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void };

function desativarAnalytics(id: string, desativado = true) {
  Object.assign(window, { [`ga-disable-${id}`]: desativado });
}

function lerEscolha(id: string): Escolha | null {
  try {
    const valor = JSON.parse(localStorage.getItem(CHAVE) || 'null');
    if (valor?.id === id && typeof valor.analytics === 'boolean' && Number.isFinite(valor.expira) && valor.expira > Date.now()) return valor;
  } catch {}
  return null;
}

function limparCookiesAnalytics() {
  for (const item of document.cookie.split(';')) {
    const nome = item.split('=')[0].trim();
    if (/^_ga(?:_[A-Z0-9]+)?$/i.test(nome)) document.cookie = `${nome}=; Max-Age=0; Path=/; SameSite=Lax`;
  }
}

export function PreferenciasCookies() {
  return <button type="button" className="cookies-preferencias" onClick={() => window.dispatchEvent(new Event(ABRIR))}>Preferências de cookies</button>;
}

export function Cookies({ analyticsId }: { analyticsId: string }) {
  const [pronto, setPronto] = useState(false);
  const [escolha, setEscolha] = useState<Escolha | null>(null);
  const [analise, setAnalise] = useState(false);
  const [aviso, setAviso] = useState('');
  const dialogo = useRef<HTMLDialogElement>(null);
  const carregado = useRef(false);
  const ultimaPagina = useRef('');
  const pathname = usePathname();
  const consulta = useSearchParams().toString();
  const pagina = consulta ? null : paginaPublicaParaMedicao(pathname);
  const permitido = !!analyticsId && escolha?.analytics === true && escolha.expira > Date.now();

  useEffect(() => {
    setEscolha(lerEscolha(analyticsId));
    setPronto(true);
    const abrir = () => {
      setAnalise(lerEscolha(analyticsId)?.analytics === true);
      dialogo.current?.showModal();
    };
    const sincronizar = (e: StorageEvent) => {
      if (e.key !== CHAVE && e.key !== null) return;
      const atual = lerEscolha(analyticsId);
      if (analyticsId && carregado.current && !atual?.analytics) {
        desativarAnalytics(analyticsId);
        limparCookiesAnalytics();
        window.location.reload();
        return;
      }
      setEscolha(atual);
    };
    window.addEventListener(ABRIR, abrir);
    window.addEventListener('storage', sincronizar);
    return () => {
      window.removeEventListener(ABRIR, abrir);
      window.removeEventListener('storage', sincronizar);
    };
  }, [analyticsId]);

  useEffect(() => {
    if (!escolha) return;
    let timer: number;
    const verificar = () => {
      const restante = escolha.expira - Date.now();
      if (restante > 0) {
        timer = window.setTimeout(verificar, Math.min(restante, 2_147_483_647));
        return;
      }
      if (analyticsId) desativarAnalytics(analyticsId);
      limparCookiesAnalytics();
      setEscolha(null);
      if (carregado.current) window.location.reload();
    };
    verificar();
    return () => window.clearTimeout(timer);
  }, [escolha, analyticsId]);

  useEffect(() => {
    if (!analyticsId) return;
    const w = window as JanelaAnalytics;
    desativarAnalytics(analyticsId, !permitido || !pagina);
    if (!permitido || !pagina) {
      ultimaPagina.current = '';
      return;
    }
    const location = window.location.origin + pagina;
    if (!carregado.current) {
      w.dataLayer = w.dataLayer || [];
      w.gtag = function () { w.dataLayer?.push(arguments); };
      w.gtag('consent', 'default', { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
      w.gtag('consent', 'update', { analytics_storage: 'granted' });
      w.gtag('js', new Date());
      w.gtag('config', analyticsId, { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false, cookie_domain: 'none', cookie_expires: 15552000, cookie_update: false, page_location: location, page_referrer: '', page_title: 'Eder Modas' });
      const tag = document.createElement('script');
      tag.async = true;
      tag.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(analyticsId)}`;
      tag.referrerPolicy = 'no-referrer';
      document.head.append(tag);
      carregado.current = true;
    }
    if (ultimaPagina.current !== pathname) {
      w.gtag?.('event', 'page_view', { page_location: location, page_referrer: '', page_title: 'Eder Modas', send_to: analyticsId });
      ultimaPagina.current = pathname;
    }
  }, [analyticsId, permitido, pagina, pathname]);

  const salvar = (analytics: boolean) => {
    const atual = { analytics: !!analyticsId && analytics, expira: Date.now() + VALIDADE, id: analyticsId };
    if (!atual.analytics && analyticsId) {
      desativarAnalytics(analyticsId);
      limparCookiesAnalytics();
    }
    try { localStorage.setItem(CHAVE, JSON.stringify(atual)); }
    catch {
      setEscolha(null);
      setAviso('O navegador bloqueou o armazenamento. As análises ficam desativadas.');
      return;
    }
    setEscolha(atual);
    setAviso('Preferências de cookies salvas.');
    dialogo.current?.close();
    if (!atual.analytics && carregado.current) window.location.reload();
  };

  return <>
    <p className={aviso.startsWith('O navegador') ? 'wrap err' : 'sr'} role="status">{aviso}</p>
    {pronto && analyticsId && !escolha && <section className="cookies-aviso" aria-label="Escolha de cookies">
      <div><strong>Cookies e privacidade</strong><p>Usamos armazenamento necessário para a sacola e a conta. Você decide se autoriza a análise de navegação. <Link href="/privacidade#cookies">Saiba mais</Link></p></div>
      <div className="cookies-acoes">
        <button type="button" className="btn line" onClick={() => salvar(false)}>Recusar opcionais</button>
        <button type="button" className="btn line" onClick={() => { setAnalise(false); dialogo.current?.showModal(); }}>Personalizar</button>
        <button type="button" className="btn line" onClick={() => salvar(true)}>Aceitar opcionais</button>
      </div>
    </section>}
    <dialog ref={dialogo} className="cookies-dialogo" aria-labelledby="cookies-titulo">
      <h2 id="cookies-titulo">Preferências de cookies</h2>
      <p><strong>Necessários</strong> · sempre ativos. Mantêm a sacola, a sessão da conta e sua escolha.</p>
      <label><input type="checkbox" checked={analise && !!analyticsId} disabled={!analyticsId} onChange={e => setAnalise(e.target.checked)} /> Análise de navegação</label>
      <p>{analyticsId ? 'O Google Analytics mede acessos à página inicial e aos produtos após sua autorização.' : 'A análise de navegação está desativada nesta loja.'}</p>
      <div className="cookies-acoes">
        <button type="button" className="btn line" onClick={() => salvar(false)}>Recusar opcionais</button>
        <button type="button" className="btn line" onClick={() => dialogo.current?.close()}>Fechar</button>
        <button type="button" className="btn" onClick={() => salvar(analise)}>Salvar preferências</button>
      </div>
    </dialog>
  </>;
}
