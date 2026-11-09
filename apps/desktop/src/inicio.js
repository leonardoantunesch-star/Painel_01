const q = new URLSearchParams(location.search);
const form = document.getElementById('form'), erro = document.getElementById('erro'), campo = document.getElementById('endereco'), botao = document.getElementById('salvar');
const sc = document.getElementById('sem-conexao');

function mostrarForm(trocar) {
  sc.hidden = true; form.hidden = false;
  if (trocar) document.getElementById('explica').textContent = 'Digite o novo endereço do painel. Ele substitui o que está salvo neste computador.';
  window.ederDesktop.enderecoAtual().then((a) => { if (a && !campo.value) campo.value = a; });
  campo.focus();
}
if (q.get('erro') === 'sem-conexao') { sc.hidden = false; document.getElementById('tentar').focus(); }
else mostrarForm(q.get('erro') === 'trocar');

document.getElementById('tentar').addEventListener('click', () => window.ederDesktop.tentarDeNovo());
document.getElementById('trocar').addEventListener('click', () => mostrarForm(true));
form.addEventListener('submit', async (e) => {
  e.preventDefault(); erro.textContent = ''; campo.removeAttribute('aria-invalid');
  if (!campo.value.trim()) { erro.textContent = 'Digite o endereço do painel.'; campo.setAttribute('aria-invalid', 'true'); campo.focus(); return; }
  botao.disabled = true; botao.textContent = 'Conferindo...';
  const r = await window.ederDesktop.salvarEndereco(campo.value);
  if (r && r.erro) { erro.textContent = r.erro; campo.setAttribute('aria-invalid', 'true'); campo.focus(); botao.disabled = false; botao.textContent = 'Abrir o painel'; }
});
