// Ponte mínima e segura entre as páginas e o programa (sem acesso ao Node nas páginas).
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('ederDesktop', {
  versao: 1,
  notificar: (titulo, texto) => ipcRenderer.send('notificar', { titulo: String(titulo), texto: String(texto) }),
  // Usados só pela tela inicial do programa (o processo principal confere de onde veio o pedido).
  salvarEndereco: (texto) => ipcRenderer.invoke('salvar-endereco', String(texto)),
  enderecoAtual: () => ipcRenderer.invoke('endereco-atual'),
  tentarDeNovo: () => ipcRenderer.send('tentar-de-novo'),
});
