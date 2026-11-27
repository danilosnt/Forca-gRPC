import { api } from '../api/forcaApi.js';
import { sugerirApelido } from '../dados/sugestoes.js';
import { pintarAvatar } from './avatar.js';
import { $, tentar } from './dom.js';
import { animar } from './efeitos.js';
import { som } from './som.js';

// O último apelido usado fica salvo neste navegador para a próxima partida.
const CHAVE_APELIDO = 'forca:apelido';

function apelidoSalvo() {
  try {
    return localStorage.getItem(CHAVE_APELIDO) ?? '';
  } catch {
    return '';
  }
}

function salvarApelido(apelido) {
  try {
    localStorage.setItem(CHAVE_APELIDO, apelido);
  } catch {
    // Navegador sem armazenamento: só não lembra o apelido na próxima vez.
  }
}

// Os olhos do mascote acompanham o ponteiro do mouse.
function seguirPonteiro() {
  const olhos = document.querySelector('.mascote .m-olhos');
  const pupilas = document.querySelector('.mascote .pupila');
  if (!olhos || !pupilas) return;
  window.addEventListener('pointermove', (evento) => {
    if ($('tela-entrada').hidden) return;
    const caixa = olhos.getBoundingClientRect();
    const dx = evento.clientX - (caixa.left + caixa.width / 2);
    const dy = evento.clientY - (caixa.top + caixa.height / 2);
    const distancia = Math.hypot(dx, dy) || 1;
    const alcance = Math.min(2.6, distancia / 40);
    pupilas.setAttribute('transform', `translate(${(dx / distancia) * alcance} ${(dy / distancia) * alcance})`);
  });
}

export function iniciarEntrada(aoEntrar) {
  const campo = $('apelido');
  const atualizarAvatar = () => pintarAvatar($('avatar-previa'), campo.value);
  campo.value = apelidoSalvo();
  atualizarAvatar();
  campo.addEventListener('input', atualizarAvatar);

  $('btn-sortear-apelido').addEventListener('click', () => {
    campo.value = sugerirApelido();
    atualizarAvatar();
    som.tecla();
    animar($('avatar-previa'), 'pulando');
    animar(document.querySelector('.mascote'), 'pulinho');
  });

  $('form-entrada').addEventListener('submit', async (evento) => {
    evento.preventDefault();
    const botao = $('btn-entrar');
    if (botao.disabled) return;
    if (!campo.value.trim()) {
      animar(campo, 'tremor');
      campo.focus();
      return;
    }
    botao.disabled = true;
    botao.textContent = 'Conectando…';
    await tentar(async () => {
      const eu = await api.entrar(campo.value);
      salvarApelido(eu.apelido);
      aoEntrar(eu.apelido);
    });
    botao.disabled = false;
    botao.textContent = 'Bora jogar!';
  });

  seguirPonteiro();
}
