import { el } from './dom.js';
import { animar } from './efeitos.js';

// Teclado na tela, no mesmo desenho do teclado do computador e do celular.
const FILEIRAS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
const teclas = new Map();

export function montarTeclado(caixa, aoEscolher) {
  caixa.replaceChildren(...FILEIRAS.map((fileira) => el('div', { classe: 'fileira' },
    ...Array.from(fileira, (letra) => {
      const tecla = el('button', { classe: 'tecla', texto: letra, atributos: { type: 'button' } });
      tecla.addEventListener('click', () => aoEscolher(letra));
      teclas.set(letra, tecla);
      return tecla;
    }))));
}

/**
 * letras: as letras já tentadas na rodada.
 * ativo: se este jogador pode escolher uma letra agora.
 * pendentes: letras enviadas que ainda esperam a resposta do servidor.
 * novas: letras que acabaram de ser tentadas, para animar a tecla.
 */
export function desenharTeclado(caixa, { letras, ativo, pendentes = new Set(), novas = [] }) {
  const tentadas = new Map(letras.map(({ letra, acertou }) => [letra, acertou]));
  caixa.classList.toggle('inativo', !ativo);
  for (const [letra, tecla] of teclas) {
    const acertou = tentadas.get(letra);
    const pendente = pendentes.has(letra) && acertou === undefined;
    tecla.disabled = !ativo || acertou !== undefined || pendente;
    tecla.classList.toggle('acertou', acertou === true);
    tecla.classList.toggle('errou', acertou === false);
    tecla.classList.toggle('pendente', pendente);
    let rotulo = letra;
    if (acertou === true) rotulo = `${letra}, está na palavra`;
    if (acertou === false) rotulo = `${letra}, não está na palavra`;
    tecla.setAttribute('aria-label', rotulo);
  }
  for (const letra of novas) animar(teclas.get(letra), tentadas.get(letra) ? 'pulando' : 'tremor');
}
