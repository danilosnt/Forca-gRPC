// Avatar de cada jogador, calculado a partir do apelido.
// Como o cálculo é o mesmo em todo navegador, todos veem o mesmo bicho e a mesma cor.

const BICHOS = ['🦊', '🐼', '🐸', '🐙', '🦄', '🐯', '🐧', '🐨', '🦁', '🐵',
  '🐰', '🦉', '🐢', '🦜', '🐳', '🐝', '🐶', '🐱', '🐮', '🐷'];
const CORES = ['#ffd23f', '#ff8fbf', '#5fe3a1', '#6fd0ff', '#ffab5e', '#c3a6ff', '#ff8a8a', '#a8e66b'];

// FNV-1a: apelidos parecidos, como "Ana" e "Ana2", caem em avatares diferentes.
function hash(texto) {
  let h = 0x811c9dc5;
  for (const caractere of texto.trim().toLowerCase()) {
    h ^= caractere.codePointAt(0);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function pintarAvatar(elemento, apelido) {
  if (!apelido?.trim()) {
    elemento.textContent = '?';
    elemento.style.removeProperty('--cor-avatar');
    return elemento;
  }
  const h = hash(apelido);
  elemento.textContent = BICHOS[h % BICHOS.length];
  elemento.style.setProperty('--cor-avatar', CORES[(h >>> 8) % CORES.length]);
  return elemento;
}

export function criarAvatar(apelido, tamanho = '') {
  const elemento = document.createElement('span');
  elemento.className = tamanho ? `avatar ${tamanho}` : 'avatar';
  elemento.setAttribute('aria-hidden', 'true');
  return pintarAvatar(elemento, apelido);
}
