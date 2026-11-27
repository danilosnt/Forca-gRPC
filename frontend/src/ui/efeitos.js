// Efeitos visuais: animações de CSS sob demanda, confete, textos flutuantes e o fundo de letras.

export const reduzMovimento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Reinicia uma animação de CSS: tira a classe, força o navegador a recalcular e põe a classe de novo.
export function animar(elemento, classe) {
  if (!elemento) return;
  elemento.classList.remove(classe);
  elemento.getBoundingClientRect();
  elemento.classList.add(classe);
  const terminar = (evento) => {
    if (evento.target !== elemento) return; // ignora animações dos filhos
    elemento.classList.remove(classe);
    elemento.removeEventListener('animationend', terminar);
  };
  elemento.addEventListener('animationend', terminar);
}

// Um texto curto que sobe e some, como o "+1" no placar.
export function flutuar(alvo, texto) {
  const bolha = document.createElement('span');
  bolha.className = 'flutuante';
  bolha.textContent = texto;
  bolha.setAttribute('aria-hidden', 'true');
  alvo.append(bolha);
  const remover = () => bolha.remove();
  bolha.addEventListener('animationend', remover);
  setTimeout(remover, 1600);
}

const CORES_CONFETE = ['#ffd23f', '#ff6fa5', '#3ddc84', '#47c6ff', '#ff9f43', '#b69cff', '#ffffff'];

// Dois canhões de confete, um em cada canto de baixo da tela.
export function confete({ quantidade = 170, duracao = 3600 } = {}) {
  if (reduzMovimento()) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'confete';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  const ctx = canvas.getContext('2d');
  const escala = Math.min(window.devicePixelRatio || 1, 2);
  const largura = window.innerWidth;
  const altura = window.innerHeight;
  canvas.width = largura * escala;
  canvas.height = altura * escala;
  ctx.scale(escala, escala);

  const forca = Math.max(13, altura / 42);
  const pecas = Array.from({ length: quantidade }, (_, i) => {
    const daEsquerda = i % 2 === 0;
    return {
      x: daEsquerda ? -10 : largura + 10,
      y: altura * (0.75 + Math.random() * 0.2),
      vx: (daEsquerda ? 1 : -1) * (3 + Math.random() * 9),
      vy: -(forca * (0.6 + Math.random() * 0.55)),
      giro: Math.random() * Math.PI * 2,
      velocidadeGiro: (Math.random() - 0.5) * 0.35,
      tamanho: 7 + Math.random() * 7,
      cor: CORES_CONFETE[Math.floor(Math.random() * CORES_CONFETE.length)],
      redondo: Math.random() < 0.3,
    };
  });

  const inicio = performance.now();
  function quadro(agora) {
    const tempo = agora - inicio;
    ctx.clearRect(0, 0, largura, altura);
    ctx.globalAlpha = Math.min(1, Math.max(0, (duracao - tempo) / 700));
    for (const peca of pecas) {
      peca.vy += 0.38;
      peca.vx *= 0.985;
      peca.vy *= 0.985;
      peca.x += peca.vx;
      peca.y += peca.vy;
      peca.giro += peca.velocidadeGiro;
      ctx.save();
      ctx.translate(peca.x, peca.y);
      ctx.rotate(peca.giro);
      ctx.fillStyle = peca.cor;
      if (peca.redondo) {
        ctx.beginPath();
        ctx.arc(0, 0, peca.tamanho / 2.4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-peca.tamanho / 2, -peca.tamanho / 4, peca.tamanho, peca.tamanho / 2);
      }
      ctx.restore();
    }
    if (tempo < duracao) requestAnimationFrame(quadro);
    else canvas.remove();
  }
  requestAnimationFrame(quadro);
}

// Letras gigantes e transparentes que sobem devagar no fundo da página.
export function montarFundo() {
  const fundo = document.querySelector('.fundo-letras');
  if (!fundo || reduzMovimento()) return;
  const alfabeto = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  for (let i = 0; i < 18; i += 1) {
    const letra = document.createElement('span');
    letra.textContent = alfabeto[Math.floor(Math.random() * alfabeto.length)];
    letra.style.left = `${(i / 18) * 100 + Math.random() * 4}%`;
    letra.style.setProperty('--tamanho', `${2.5 + Math.random() * 4.5}rem`);
    letra.style.setProperty('--duracao', `${22 + Math.random() * 26}s`);
    letra.style.setProperty('--atraso', `${-Math.random() * 48}s`);
    letra.style.setProperty('--giro', `${(Math.random() - 0.5) * 140}deg`);
    fundo.append(letra);
  }
}
