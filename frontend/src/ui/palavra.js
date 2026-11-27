// A palavra em quadradinhos e a validação da palavra secreta, com a mesma regra do servidor.

const HIFEN = Symbol('hífen');

const semAcento = (texto) => texto.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase();

// Mesma regra de Forca.java: letras (acentos valem), hífen só entre letras e de 3 a 20 letras.
export function analisarPalavra(bruta) {
  const palavra = bruta.trim().normalize('NFC').toUpperCase();
  const normalizada = semAcento(palavra);
  const letras = normalizada.replaceAll('-', '').length;
  const resultado = (problema) => ({ palavra, letras, valida: !problema, problema });

  if (!palavra) return resultado('Digite uma palavra.');
  if (!/^\p{L}+(-\p{L}+)*$/u.test(palavra) || !/^[A-Z]+(-[A-Z]+)*$/.test(normalizada)) {
    return resultado('Use só letras. O hífen só vale entre letras.');
  }
  if (letras < 3) return resultado('A palavra precisa de pelo menos 3 letras.');
  if (letras > 20) return resultado('A palavra pode ter no máximo 20 letras.');
  return resultado('');
}

function criarCasa(texto, classes = []) {
  const casa = document.createElement('span');
  casa.className = ['casa', ...classes].join(' ');
  casa.textContent = texto;
  return casa;
}

function criarHifen() {
  const hifen = document.createElement('span');
  hifen.className = 'hifen';
  hifen.textContent = '-';
  return hifen;
}

// Agrupa os quadradinhos em trechos separados pelo hífen, para a quebra de linha cair nele.
function montar(caixa, itens) {
  const trechos = [[]];
  for (const item of itens) {
    if (item === HIFEN) {
      trechos.at(-1).push(criarHifen());
      trechos.push([]);
    } else {
      trechos.at(-1).push(item);
    }
  }
  // --n: largura total em quadradinhos (o hífen vale meio); --itens: quantos espaços entre eles.
  const hifens = itens.filter((item) => item === HIFEN).length;
  caixa.style.setProperty('--n', String(Math.max(1, itens.length - hifens * 0.5)));
  caixa.style.setProperty('--itens', String(Math.max(1, itens.length)));
  caixa.replaceChildren(...trechos.filter((trecho) => trecho.length > 0).map((casas) => {
    const trecho = document.createElement('span');
    trecho.className = 'trecho';
    trecho.append(...casas);
    return trecho;
  }));
}

/**
 * Desenha a palavra da rodada.
 * antes: a rodada como estava na atualização anterior, para animar só as letras novas.
 * souDefinidor: quem escolheu a palavra vê, apagadas, as letras ainda não descobertas.
 */
export function desenharPalavra(caixa, rodada, { antes = null, souDefinidor = false } = {}) {
  const { mascara, palavra, resultado, letras } = rodada;
  const reais = palavra ? Array.from(palavra) : [];
  const tentadas = new Set(letras.map((l) => l.letra));
  let indice = 0;
  let novas = 0;

  const itens = mascara.map((letra, i) => {
    if (letra === '-') return HIFEN;
    const classes = [];
    let texto = '';
    if (letra !== null) {
      texto = letra;
      classes.push('revelada');
      // Na derrota, a palavra aparece inteira: destaca as letras que faltaram.
      if (resultado === 'derrota' && !tentadas.has(semAcento(letra))) classes.push('faltou');
    } else if (souDefinidor && reais[i]) {
      texto = reais[i];
      classes.push('fantasma');
    }
    const casa = criarCasa(texto, classes);
    casa.style.setProperty('--i', String(indice++));
    if (letra !== null && antes?.mascara[i] === null) {
      casa.classList.add('virando');
      casa.style.setProperty('--atraso', `${novas++ * 70}ms`);
    }
    return casa;
  });

  montar(caixa, itens);
  caixa.classList.toggle('vitoria', resultado === 'vitoria');
  caixa.classList.toggle('derrota', resultado === 'derrota');

  const descoberto = mascara.map((letra) => letra ?? '_').join(' ');
  let descricao = `Palavra secreta: ${descoberto}`;
  if (resultado) descricao = `A palavra era ${palavra}`;
  else if (souDefinidor && palavra) descricao = `Sua palavra: ${palavra}. Descoberto até agora: ${descoberto}`;
  caixa.setAttribute('aria-label', descricao);
}

// Prévia da palavra secreta enquanto ela é digitada; caracteres inválidos ficam em vermelho.
export function desenharPrevia(caixa, palavra) {
  montar(caixa, Array.from(palavra, (caractere) => {
    if (caractere === '-') return HIFEN;
    if (/\p{L}/u.test(caractere)) return criarCasa(caractere, ['revelada']);
    return criarCasa(caractere === ' ' ? '·' : caractere, ['invalida']);
  }));
}
