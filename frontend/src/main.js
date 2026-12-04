import '@fontsource-variable/fredoka';
import './styles/main.css';
import { aoReceber } from './api/forcaApi.js';
import { $, avisar, mostrarTela } from './ui/dom.js';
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

// Ícones fixos (sem dado de jogador), por isso podem entrar como HTML.
const ICONE_SOM = '<svg class="icone" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6"/><path d="M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>';
const ICONE_MUDO = '<svg class="icone" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>';

function iniciarBotoesDeSom() {
  const botoes = document.querySelectorAll('.btn-som');
  const pintar = () => {
    for (const botao of botoes) {
      botao.innerHTML = somLigado() ? ICONE_SOM : ICONE_MUDO;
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
$('apelido').focus();
