import { animar } from './efeitos.js';

export const $ = (id) => document.getElementById(id);

// Cria um elemento com classe, texto e filhos. Texto de jogador entra sempre por textContent,
// nunca por innerHTML, para um apelido ou nome de sala não virar HTML.
export function el(tag, { classe, texto, atributos } = {}, ...filhos) {
  const elemento = document.createElement(tag);
  if (classe) elemento.className = classe;
  if (texto !== undefined) elemento.textContent = texto;
  for (const [nome, valor] of Object.entries(atributos ?? {})) elemento.setAttribute(nome, valor);
  elemento.append(...filhos);
  return elemento;
}

export function mostrarTela(id) {
  for (const tela of document.querySelectorAll('.tela')) {
    if (tela.id !== id) {
      tela.hidden = true;
    } else if (tela.hidden) {
      tela.hidden = false;
      animar(tela, 'chegando');
      window.scrollTo({ top: 0 });
    }
  }
}

const ICONES = { erro: '⚠️', info: '💬', sucesso: '🎉' };

// Balão de aviso no topo da tela. Some sozinho ou com um toque.
export function avisar(mensagem, tipo = 'erro') {
  const caixa = $('avisos');
  const aviso = el('div', { classe: `aviso ${tipo}` },
    el('span', { classe: 'aviso-icone', texto: ICONES[tipo] ?? ICONES.info, atributos: { 'aria-hidden': 'true' } }),
    el('span', { texto: mensagem }));
  caixa.append(aviso);
  while (caixa.children.length > 3) caixa.firstElementChild.remove();

  let fechado = false;
  const fechar = () => {
    if (fechado) return;
    fechado = true;
    aviso.classList.add('saindo');
    setTimeout(() => aviso.remove(), 260);
  };
  aviso.addEventListener('click', fechar);
  setTimeout(fechar, 4200);
}

// Executa a chamada remota e mostra o erro ao jogador. Devolve true se deu certo.
export async function tentar(chamada) {
  try {
    await chamada();
    return true;
  } catch (erro) {
    avisar(erro.message);
    return false;
  }
}
