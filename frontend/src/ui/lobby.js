import { api } from '../api/forcaApi.js';
import { sugerirNomeSala } from '../dados/sugestoes.js';
import { criarAvatar, pintarAvatar } from './avatar.js';
import { $, el, tentar } from './dom.js';
import { animar } from './efeitos.js';
import { som } from './som.js';

// Um cartão por sala, reaproveitado entre atualizações: só as salas novas entram animadas.
const cartoes = new Map();
let nomesEmUso = [];

function criarCartao(id) {
  const cartao = el('li', { classe: 'sala-cartao' },
    el('div', { classe: 'sala-avatares' }),
    el('div', { classe: 'sala-info' },
      el('strong', { classe: 'sala-nome' }),
      el('span', { classe: 'sala-detalhe' })),
    el('button', { classe: 'btn btn-pequeno', atributos: { type: 'button' } }));
  cartao.querySelector('button').addEventListener('click', () => {
    som.tecla();
    tentar(() => api.entrarSala(id));
  });
  animar(cartao, 'surgindo');
  return cartao;
}

function atualizarCartao(cartao, { nome, jogadores, cheia }) {
  const vaga = el('span', { classe: 'avatar vaga', texto: '?', atributos: { 'aria-hidden': 'true' } });
  cartao.querySelector('.sala-avatares').replaceChildren(
    ...jogadores.map((apelido) => criarAvatar(apelido)), ...(cheia ? [] : [vaga]));
  cartao.querySelector('.sala-nome').textContent = nome;
  cartao.querySelector('.sala-detalhe').replaceChildren(
    el('span', { classe: `selo ${cheia ? 'cheia' : 'aberta'}`, texto: cheia ? 'em jogo' : '1 vaga' }),
    el('span', { texto: cheia ? jogadores.join(' × ') : `${jogadores[0]} está esperando` }));
  cartao.classList.toggle('cheia', cheia);

  const botao = cartao.querySelector('button');
  botao.textContent = cheia ? 'Cheia' : 'Entrar';
  botao.disabled = cheia;
  botao.classList.toggle('btn-primario', !cheia);
  botao.setAttribute('aria-label', cheia ? `A sala ${nome} está cheia` : `Entrar na sala ${nome}`);
}

export function desenharLobby(salas) {
  nomesEmUso = salas.map((sala) => sala.nome);
  const lista = $('lista-salas');
  // Salas com vaga primeiro.
  const ordenadas = [...salas].sort((a, b) => Number(a.cheia) - Number(b.cheia));
  const presentes = new Set();

  ordenadas.forEach((sala, posicao) => {
    presentes.add(sala.id);
    let cartao = cartoes.get(sala.id);
    if (!cartao) {
      cartao = criarCartao(sala.id);
      cartoes.set(sala.id, cartao);
    }
    atualizarCartao(cartao, sala);
    if (lista.children[posicao] !== cartao) lista.insertBefore(cartao, lista.children[posicao] ?? null);
  });
  for (const [id, cartao] of cartoes) {
    if (!presentes.has(id)) {
      cartoes.delete(id);
      cartao.remove();
    }
  }

  $('sem-salas').hidden = salas.length > 0;
  const comVaga = salas.filter((sala) => !sala.cheia).length;
  $('lobby-contagem').textContent = salas.length === 0
    ? ''
    : `${salas.length} ${salas.length === 1 ? 'sala' : 'salas'} · ${comVaga} com vaga`;
}

export function mostrarJogador(apelido) {
  $('lobby-apelido').textContent = apelido;
  pintarAvatar($('lobby-avatar'), apelido);
}

export function iniciarLobby() {
  $('btn-sortear-sala').addEventListener('click', () => {
    $('nome-sala').value = sugerirNomeSala(nomesEmUso);
    som.tecla();
    animar($('nome-sala'), 'pulando');
  });

  $('form-sala').addEventListener('submit', async (evento) => {
    evento.preventDefault();
    if (!$('nome-sala').value.trim()) {
      animar($('nome-sala'), 'tremor');
      return;
    }
    if (await tentar(() => api.criarSala($('nome-sala').value))) $('form-sala').reset();
  });
}
