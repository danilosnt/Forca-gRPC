import '@fontsource-variable/fredoka';
import './styles/main.css';
import { aoReceber } from './api/forcaApi.js';
import { $, avisar, mostrarTela } from './ui/dom.js';
import { montarFundo } from './ui/efeitos.js';
import { iniciarEntrada } from './ui/entrada.js';
import { desenharLobby, iniciarLobby, mostrarJogador } from './ui/lobby.js';
import { desenharSala, iniciarSala } from './ui/sala.js';
import { alternarSom, som, somLigado } from './ui/som.js';

aoReceber({
  lobbyAtualizado: desenharLobby,
  aviso: (mensagem) => avisar(mensagem, 'info'),
  salaAtualizada(sala) {
    desenharSala(sala);
    mostrarTela(sala ? 'tela-sala' : 'tela-lobby');
  },
  desconectado() {
    desenharSala(null);
    mostrarTela('tela-entrada');
    avisar('A conexão com o servidor caiu. Entre novamente.');
  },
});

function iniciarBotoesDeSom() {
  const botoes = document.querySelectorAll('.btn-som');
  const pintar = () => {
    for (const botao of botoes) {
      botao.textContent = somLigado() ? '🔊' : '🔇';
      botao.setAttribute('aria-pressed', String(somLigado()));
      botao.title = somLigado() ? 'Desligar os sons' : 'Ligar os sons';
    }
  };
  for (const botao of botoes) {
    botao.addEventListener('click', () => {
      alternarSom();
      pintar();
      som.tecla();
    });
  }
  pintar();
}

iniciarEntrada((apelido) => {
  mostrarJogador(apelido);
  mostrarTela('tela-lobby');
});
iniciarLobby();
iniciarSala();
iniciarBotoesDeSom();
montarFundo();
$('apelido').focus();
