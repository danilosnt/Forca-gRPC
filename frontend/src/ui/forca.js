import { $ } from './dom.js';
import { animar } from './efeitos.js';

// O palco da forca: o céu escurece a cada erro, o boneco ganha uma parte e muda de cara.

const CORACAO = '<svg viewBox="0 0 24 22" aria-hidden="true"><path d="M12 20.5S3 15 1.6 9.6C.6 5.8 3.1 2 6.9 2c2.3 0 4 1.3 5.1 3.1C13.1 3.3 14.8 2 17.1 2c3.8 0 6.3 3.8 5.3 7.6C21 15 12 20.5 12 20.5z"/></svg>';

function humor(erros, resultado) {
  if (resultado === 'vitoria') return 'feliz';
  if (resultado === 'derrota') return 'derrota';
  if (erros >= 5) return 'panico';
  if (erros >= 3) return 'preocupado';
  return 'tranquilo';
}

function desenharVidas(erros, maxErros, animarMudancas) {
  const vidas = $('vidas');
  if (vidas.children.length !== maxErros) {
    vidas.replaceChildren(...Array.from({ length: maxErros }, () => {
      const vida = document.createElement('span');
      vida.className = 'vida';
      vida.innerHTML = CORACAO; // desenho fixo, sem dado de jogador
      return vida;
    }));
  }
  Array.from(vidas.children).forEach((vida, i) => {
    const perdida = i >= maxErros - erros; // as vidas acabam da direita para a esquerda
    if (perdida && animarMudancas && !vida.classList.contains('perdida')) animar(vida, 'quebrando');
    vida.classList.toggle('perdida', perdida);
  });
  const restantes = maxErros - erros;
  vidas.setAttribute('aria-label', `${restantes} de ${maxErros} vidas`);
}

// A grama passa das bordas do desenho, para o chão ocupar o palco inteiro em qualquer largura.
export function montarPalco() {
  const ondas = ' t20 0'.repeat(71);
  $('palco').querySelector('.grama').setAttribute('d', `M-600 260 V232 q10 -8 20 0${ondas} V260 Z`);
}

// animar: true quando a atualização trouxe um erro novo (parte nova, tremida e coração quebrando).
export function desenharForca({ erros = 0, maxErros = 6, resultado = null, animar: animarMudancas = false }) {
  const palco = $('palco');
  palco.dataset.perigo = resultado === 'vitoria' ? '0' : String(Math.min(erros, maxErros));
  palco.classList.toggle('vitoria', resultado === 'vitoria');
  palco.classList.toggle('derrota', resultado === 'derrota');

  for (const parte of palco.querySelectorAll('.parte')) {
    const visivel = Number(parte.dataset.erro) <= erros;
    if (visivel && animarMudancas && !parte.classList.contains('visivel')) animar(parte, 'surgindo');
    parte.classList.toggle('visivel', visivel);
  }
  palco.querySelector('.boneco').dataset.humor = humor(erros, resultado);
  if (animarMudancas) animar(palco, 'tremendo');
  desenharVidas(erros, maxErros, animarMudancas);
}
