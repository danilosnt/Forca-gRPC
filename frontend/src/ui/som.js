// Efeitos sonoros sintetizados com a Web Audio API: nenhum arquivo de áudio é baixado.
// A escolha de ligar ou desligar fica guardada neste navegador.

const CHAVE = 'forca:som';
let contexto = null;
let ligado = lerPreferencia() !== 'desligado';

function lerPreferencia() {
  try {
    return localStorage.getItem(CHAVE);
  } catch {
    return null;
  }
}

function gravarPreferencia(valor) {
  try {
    localStorage.setItem(CHAVE, valor);
  } catch {
    // Navegador sem armazenamento: a escolha vale só até recarregar a página.
  }
}

function audio() {
  if (!ligado) return null;
  try {
    contexto ??= new (window.AudioContext || window.webkitAudioContext)();
    if (contexto.state === 'suspended') contexto.resume();
    return contexto;
  } catch {
    return null;
  }
}

// Cada nota: f = frequência (Hz), ate = frequência final, t = início (s), d = duração (s), v = volume.
function tocar(notas) {
  const ctx = audio();
  if (!ctx) return;
  const agora = ctx.currentTime;
  for (const { f, ate, t = 0, d = 0.15, tipo = 'sine', v = 0.12 } of notas) {
    const oscilador = ctx.createOscillator();
    const ganho = ctx.createGain();
    oscilador.type = tipo;
    oscilador.frequency.setValueAtTime(f, agora + t);
    if (ate) oscilador.frequency.exponentialRampToValueAtTime(ate, agora + t + d);
    ganho.gain.setValueAtTime(0.0001, agora + t);
    ganho.gain.exponentialRampToValueAtTime(v, agora + t + 0.015);
    ganho.gain.exponentialRampToValueAtTime(0.0001, agora + t + d);
    oscilador.connect(ganho).connect(ctx.destination);
    oscilador.start(agora + t);
    oscilador.stop(agora + t + d + 0.05);
  }
}

export const som = {
  tecla: () => tocar([{ f: 700, d: 0.05, tipo: 'triangle', v: 0.05 }]),
  acerto: () => tocar([
    { f: 660, d: 0.12, tipo: 'triangle' },
    { f: 990, t: 0.09, d: 0.2, tipo: 'triangle' },
  ]),
  erro: () => tocar([{ f: 220, ate: 110, d: 0.3, tipo: 'square', v: 0.06 }]),
  entrou: () => tocar([
    { f: 440, d: 0.1 },
    { f: 660, t: 0.08, d: 0.16 },
  ]),
  vitoria: () => tocar([523, 659, 784, 1047].map((f, i) => ({
    f, t: i * 0.11, d: i === 3 ? 0.5 : 0.16, tipo: 'triangle', v: 0.11,
  }))),
  // O "trombone triste": três notas descendo e uma longa no final.
  derrota: () => tocar([
    ...[392, 370, 349].map((f, i) => ({ f, t: i * 0.3, d: 0.28, tipo: 'sawtooth', v: 0.045 })),
    { f: 330, ate: 290, t: 0.9, d: 0.9, tipo: 'sawtooth', v: 0.045 },
  ]),
};

export const somLigado = () => ligado;

export function alternarSom() {
  ligado = !ligado;
  gravarPreferencia(ligado ? 'ligado' : 'desligado');
  return ligado;
}
