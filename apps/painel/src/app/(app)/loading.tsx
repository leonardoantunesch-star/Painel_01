// Aparece na hora em que um item do menu é clicado, enquanto a página nova é montada no servidor.
export default function Carregando() {
  return (
    <div className="carregando" role="status" aria-live="polite">
      <span className="sr">Carregando a página...</span>
      <div className="sk sk-h1" />
      <div className="sk sk-p" />
      <div className="grid g4" style={{ marginTop: 26 }}>{[0, 1, 2, 3].map((i) => <div key={i} className="sk sk-kpi" />)}</div>
      <div className="grid g2" style={{ marginTop: 14 }}><div className="sk sk-card" /><div className="sk sk-card" /></div>
    </div>
  );
}
