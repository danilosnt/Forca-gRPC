import { api } from '../api/forcaApi.js';
import { sortearPalavra } from '../dados/sugestoes.js';
import { criarAvatar, pintarAvatar } from './avatar.js';
import { $, avisar, el, tentar } from './dom.js';
import { animar, confete, flutuar } from './efeitos.js';
import { desenharForca, montarPalco } from './forca.js';
import { analisarPalavra, desenharPalavra, desenharPrevia } from './palavra.js';
import { som } from './som.js';
import { desenharTeclado, montarTeclado } from './teclado.js';

// Tela da sala. Tudo é desenhado a partir da visão que o servidor manda em sala.atualizada;
// comparando a visão nova com a anterior, a tela descobre o que animar (letra certa, erro, fim).

const DICAS_DE_JOGO = [
  'Comece pelas vogais: A, E e O aparecem em muitas palavras.',
  'Depois das vogais, S, R e M costumam ajudar.',
  'Acentos não contam: a letra A também revela Á, Â e Ã.',
  'Chutar a palavra inteira e errar custa 1 vida.',
  'Palavras com hífen já mostram o tracinho desde o início.',
  'Leia a dica com calma, se o seu amigo deixar uma.',
];

let sala = null; // última visão recebida
let anterior = null; // visão anterior da mesma sala
const pendentes = new Set(); // letras enviadas esperando resposta
let temporizadorResultado = null;
let temporizadorSaida = null;

const semAcento = (texto) => texto.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase();
const eu = () => sala.placar.find((jogador) => jogador.papel === sala.papel);
const adversario = (visao = sala) => visao.placar.find((jogador) => jogador.papel !== visao.papel);
const nomeAdversario = () => adversario()?.apelido ?? 'Seu adversário';
const adivinhando = () => sala?.fase === 'jogando' && sala.papel === 'adivinhador';
const sortear = (lista) => lista[Math.floor(Math.random() * lista.length)];

// O que mudou entre duas visões da mesma sala.
function mudancas(antes, depois) {
  const lista = [];
  if (!antes) return lista;
  if (antes.placar.length < 2 && depois.placar.length === 2) {
    lista.push({ tipo: 'entrou', apelido: adversario(depois)?.apelido });
  }
  if (antes.fase === 'fim' && depois.fase === 'definindo' && depois.placar.length === 2) {
    lista.push({ tipo: 'nova-rodada' });
  }
  if (!antes.rodada && depois.rodada && depois.fase === 'jogando') lista.push({ tipo: 'palavra-pronta' });
  if (antes.rodada && depois.rodada) {
    const jaTentadas = new Set(antes.rodada.letras.map((l) => l.letra));
    const novas = depois.rodada.letras.filter((l) => !jaTentadas.has(l.letra));
    for (const { letra, acertou } of novas) lista.push({ tipo: acertou ? 'acerto' : 'erro', letra });
    const errosDeLetra = novas.filter((l) => !l.acertou).length;
    if (depois.rodada.erros - antes.rodada.erros > errosDeLetra) lista.push({ tipo: 'chute-errado' });
    if (antes.fase !== 'fim' && depois.fase === 'fim') lista.push({ tipo: 'fim' });
  }
  return lista;
}

// ---------- desenho ----------

function preencherJogador(cartao, jogador, souEu) {
  const avatar = cartao.querySelector('.avatar');
  const nome = cartao.querySelector('.jogador-nome');
  const papel = cartao.querySelector('.papel');
  const pontos = cartao.querySelector('.pontos');
  cartao.classList.toggle('vazio', !jogador);

  if (!jogador) {
    pintarAvatar(avatar, '');
    nome.textContent = 'Esperando…';
    papel.textContent = 'vaga aberta';
    pontos.textContent = '';
    cartao.classList.remove('da-vez');
    return;
  }

  pintarAvatar(avatar, jogador.apelido);
  nome.textContent = jogador.apelido;
  const funcao = jogador.papel === 'definidor' ? '✏️ escolhe' : '🔍 adivinha';
  papel.replaceChildren(...(souEu ? [el('span', { classe: 'voce', texto: 'você · ' })] : []), funcao);

  const pontosAntes = anterior?.placar.find((j) => j.apelido === jogador.apelido)?.pontos;
  pontos.textContent = String(jogador.pontos);
  if (sala.fase === 'fim' && pontosAntes !== undefined && jogador.pontos > pontosAntes) {
    animar(pontos, 'pulando');
    flutuar(cartao, '+1');
  }

  const daVez = (sala.fase === 'jogando' && jogador.papel === 'adivinhador')
    || (sala.fase === 'definindo' && jogador.papel === 'definidor');
  cartao.classList.toggle('da-vez', daVez);
}

function textoStatus() {
  const { fase, papel, rodada } = sala;
  const nome = nomeAdversario();
  if (fase === 'definindo') {
    if (papel === 'adivinhador') return ['🤔', `${nome} está escolhendo a palavra…`, 'espera'];
    return sala.placar.length < 2
      ? ['✏️', 'Escolha a palavra secreta enquanto seu amigo não chega.', 'vez']
      : ['✏️', 'Sua vez de escolher a palavra secreta!', 'vez'];
  }
  if (fase === 'aguardando') return ['⏳', 'Palavra pronta! Agora é só esperar alguém entrar.', 'espera'];
  if (fase === 'jogando') {
    if (papel === 'definidor') return ['👀', `${nome} está tentando adivinhar sua palavra…`, 'espera'];
    return rodada.maxErros - rodada.erros === 1
      ? ['😱', 'Última vida! Pense bem antes de chutar.', 'alerta']
      : ['🎯', 'Sua vez! Escolha uma letra.', 'vez'];
  }
  const adivinhou = rodada.resultado === 'vitoria';
  if (papel === 'adivinhador') {
    return adivinhou ? ['🎉', 'Você acertou a palavra!', 'vitoria'] : ['😵', 'Enforcado! Não foi dessa vez.', 'derrota'];
  }
  return adivinhou ? ['😅', `${nome} descobriu sua palavra.`, 'derrota'] : ['🏆', `${nome} não adivinhou. Ponto seu!`, 'vitoria'];
}

function desenharStatus() {
  const [icone, texto, tom] = textoStatus();
  const status = $('status');
  const mudou = status.dataset.texto !== texto;
  status.className = `status ${tom}`;
  status.querySelector('.status-icone').textContent = icone;
  status.querySelector('.status-texto').textContent = texto;
  status.dataset.texto = texto;
  if (mudou) animar(status, 'trocando');
}

function desenharEspera(adversarioEscolhendo, acabouDeAparecer) {
  if (adversarioEscolhendo) {
    pintarAvatar($('espera-avatar'), nomeAdversario());
    $('espera-texto').textContent = `${nomeAdversario()} está pensando numa palavra…`;
    if (acabouDeAparecer) $('espera-dica').textContent = `💡 ${sortear(DICAS_DE_JOGO)}`;
  } else {
    pintarAvatar($('espera-avatar'), '');
    $('espera-texto').textContent = 'Esperando um adversário entrar na sala…';
    $('espera-dica').textContent = 'Enquanto isso, mande o link abaixo para um amigo.';
  }
}

function prepararConvite() {
  $('convite-sala').textContent = sala.nome;
  $('convite-link').value = `${location.origin}/`;
  $('convite-ajuda').hidden = !['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
}

function desenharMesa(eventos) {
  const { fase, papel, rodada } = sala;
  const sozinho = sala.placar.length < 2;
  const escolhendo = fase === 'definindo' && papel === 'definidor';
  const adversarioEscolhendo = fase === 'definindo' && papel === 'adivinhador';
  const houveErro = eventos.some((e) => e.tipo === 'erro' || e.tipo === 'chute-errado');
  const novasLetras = eventos.filter((e) => e.tipo === 'acerto' || e.tipo === 'erro').map((e) => e.letra);

  $('tela-sala').dataset.fase = fase;
  desenharForca({
    erros: rodada?.erros ?? 0,
    maxErros: rodada?.maxErros ?? 6,
    resultado: rodada?.resultado ?? null,
    animar: houveErro,
  });
  $('vidas').hidden = !rodada || fase === 'aguardando';

  if (escolhendo && $('form-palavra').hidden) limparFormulario();
  $('form-palavra').hidden = !escolhendo;

  const comEspera = adversarioEscolhendo || fase === 'aguardando';
  if (comEspera) desenharEspera(adversarioEscolhendo, $('espera').hidden);
  $('espera').hidden = !comEspera;

  $('convite').hidden = !sozinho;
  if (sozinho) prepararConvite();

  $('area-palavra').hidden = !rodada;
  if (rodada) {
    desenharPalavra($('palavra-oculta'), rodada, {
      antes: anterior?.rodada ?? null,
      souDefinidor: papel === 'definidor',
    });
    $('dica-texto').hidden = !rodada.dica;
    $('dica-conteudo').textContent = rodada.dica;
  }

  const comTeclado = Boolean(rodada) && (fase === 'jogando' || fase === 'fim');
  $('area-teclado').hidden = !comTeclado;
  if (comTeclado) {
    desenharTeclado($('teclado'), { letras: rodada.letras, ativo: adivinhando(), pendentes, novas: novasLetras });
    const legenda = papel === 'definidor' && fase === 'jogando' ? `Letras que ${nomeAdversario()} já tentou` : '';
    $('legenda-teclado').textContent = legenda;
    $('legenda-teclado').hidden = !legenda;
  }

  $('chute').hidden = !adivinhando();
  if (!adivinhando()) fecharChute();
  $('btn-nova-rodada').hidden = fase !== 'fim';
}

function reagir(eventos) {
  for (const evento of eventos) {
    switch (evento.tipo) {
      case 'acerto':
        som.acerto();
        break;
      case 'erro':
        som.erro();
        break;
      case 'chute-errado':
        som.erro();
        avisar(sala.papel === 'adivinhador'
          ? 'Chute errado! Você perdeu 1 vida.'
          : `${nomeAdversario()} chutou errado e perdeu 1 vida.`, 'info');
        break;
      case 'entrou':
        som.entrou();
        avisar(`${evento.apelido} entrou na sala!`, 'sucesso');
        break;
      case 'nova-rodada':
        som.entrou();
        avisar(sala.papel === 'definidor'
          ? 'Nova rodada! Agora você escolhe a palavra.'
          : 'Nova rodada! Agora é sua vez de adivinhar.', 'info');
        break;
      case 'palavra-pronta':
        if (sala.papel === 'adivinhador') {
          som.entrou();
          avisar('A palavra está pronta. Boa sorte!', 'info');
        }
        break;
      case 'fim':
        clearTimeout(temporizadorResultado);
        temporizadorResultado = setTimeout(mostrarResultado, 1000);
        break;
      default:
    }
  }
}

export function desenharSala(nova) {
  anterior = sala && nova && sala.id === nova.id ? sala : null;
  sala = nova;
  if (!anterior) desarmarSaida();

  if (!sala) {
    fecharResultado();
    pendentes.clear();
    document.title = 'Forca';
    return;
  }

  const eventos = mudancas(anterior, sala);
  $('sala-nome').textContent = sala.nome;
  preencherJogador($('jogador-eu'), eu(), true);
  preencherJogador($('jogador-outro'), adversario(), false);
  desenharStatus();
  desenharMesa(eventos);
  reagir(eventos);

  if (sala.fase !== 'fim') fecharResultado();
  if (!anterior && adivinhando()) avisar('A palavra já está pronta. Boa sorte!', 'info');
  document.title = adivinhando() ? '🎯 Sua vez! · Forca' : 'Forca';
}

// ---------- fim de rodada ----------

function mostrarResultado() {
  if (!sala || sala.fase !== 'fim') return;
  const { rodada, papel } = sala;
  const adivinhou = rodada.resultado === 'vitoria';
  const venci = adivinhou === (papel === 'adivinhador');
  const nome = nomeAdversario();
  let textos;
  if (papel === 'adivinhador') {
    textos = adivinhou
      ? ['🎉', 'Você salvou o boneco!', 'Mandou muito bem!']
      : ['😵', 'Enforcado!', 'Não foi dessa vez… mas a revanche vem aí.'];
  } else {
    textos = adivinhou
      ? ['😅', `${nome} descobriu!`, 'Sua palavra não resistiu.']
      : ['🏆', 'Sua palavra venceu!', `${nome} não conseguiu adivinhar.`];
  }
  const [emoji, titulo, subtitulo] = textos;

  $('resultado').className = `resultado ${venci ? 'venceu' : 'perdeu'}`;
  $('resultado-emoji').textContent = emoji;
  $('resultado-titulo').textContent = titulo;
  $('resultado-subtitulo').textContent = subtitulo;
  desenharPalavra($('resultado-palavra'), rodada);

  const lado = (jogador) => el('span', { classe: 'resultado-jogador' },
    criarAvatar(jogador.apelido, 'pequeno'),
    el('span', { classe: 'resultado-nome', texto: jogador.apelido }),
    el('strong', { texto: String(jogador.pontos) }));
  const outro = adversario();
  $('resultado-placar').replaceChildren(
    lado(eu()), el('span', { classe: 'versus', texto: '×' }), ...(outro ? [lado(outro)] : []));
  $('resultado-proxima').textContent = papel === 'adivinhador'
    ? 'Na próxima rodada, você escolhe a palavra.'
    : 'Na próxima rodada, você adivinha.';

  $('resultado').hidden = false;
  $('btn-proxima').focus();
  if (venci) {
    som.vitoria();
    confete();
  } else {
    som.derrota();
  }
}

function fecharResultado() {
  clearTimeout(temporizadorResultado);
  $('resultado').hidden = true;
}

// ---------- ações do jogador ----------

function tentarLetra(letra) {
  if (!adivinhando() || pendentes.has(letra) || sala.rodada.letras.some((l) => l.letra === letra)) return;
  pendentes.add(letra);
  som.tecla();
  redesenharTeclado();
  tentar(() => api.tentarLetra(letra)).finally(() => {
    pendentes.delete(letra);
    redesenharTeclado();
  });
}

function redesenharTeclado() {
  if (!sala?.rodada) return;
  desenharTeclado($('teclado'), { letras: sala.rodada.letras, ativo: adivinhando(), pendentes });
}

function atualizarPrevia() {
  const texto = $('palavra').value;
  const vazia = !texto.trim();
  const analise = analisarPalavra(texto);
  desenharPrevia($('previa-palavra'), analise.palavra);
  $('previa-palavra').hidden = vazia;

  const ajuda = $('palavra-ajuda');
  if (vazia) {
    ajuda.textContent = 'Só letras (acentos valem) e hífen entre letras, de 3 a 20 letras.';
    ajuda.className = 'ajuda';
  } else if (analise.valida) {
    ajuda.textContent = `✓ Tudo certo: ${analise.letras} letras.`;
    ajuda.className = 'ajuda ok';
  } else {
    ajuda.textContent = analise.problema;
    ajuda.className = 'ajuda atencao';
  }
}

function atualizarContadorDica() {
  $('dica-contador').textContent = `${$('dica').value.length}/60`;
}

function limparFormulario() {
  $('form-palavra').reset();
  atualizarPrevia();
  atualizarContadorDica();
}

function definirPalavra(evento) {
  evento.preventDefault();
  const analise = analisarPalavra($('palavra').value);
  if (!analise.valida) {
    atualizarPrevia();
    $('palavra-ajuda').textContent = analise.problema;
    $('palavra-ajuda').className = 'ajuda erro';
    animar($('palavra'), 'tremor');
    som.erro();
    $('palavra').focus();
    return;
  }
  tentar(() => api.definirPalavra($('palavra').value, $('dica').value));
}

function abrirChute() {
  $('btn-chutar').hidden = true;
  $('form-arriscar').hidden = false;
  $('palpite').focus();
}

function fecharChute() {
  $('form-arriscar').reset();
  $('form-arriscar').hidden = true;
  $('btn-chutar').hidden = false;
}

async function arriscar(evento) {
  evento.preventDefault();
  const palpite = $('palpite').value;
  if (!palpite.trim()) {
    animar($('palpite'), 'tremor');
    return;
  }
  if (await tentar(() => api.arriscarPalavra(palpite))) fecharChute();
}

async function copiarConvite() {
  const link = $('convite-link');
  let copiou = false;
  try {
    await navigator.clipboard.writeText(link.value);
    copiou = true;
  } catch {
    // Sem HTTPS o navegador bloqueia a área de transferência moderna: usa o jeito antigo.
    link.select();
    copiou = document.execCommand('copy');
  }
  if (!copiou) {
    avisar('Não deu para copiar sozinho. Selecione o link e copie.', 'info');
    return;
  }
  $('btn-copiar').textContent = 'Copiado!';
  setTimeout(() => { $('btn-copiar').textContent = 'Copiar'; }, 1800);
}

// Com um adversário na sala, sair zera o placar dele: o botão pede um segundo clique.
function sair() {
  const botao = $('btn-sair');
  if (sala?.placar.length === 2 && !temporizadorSaida) {
    botao.classList.add('confirmar');
    botao.querySelector('.rotulo').textContent = 'Sair mesmo?';
    temporizadorSaida = setTimeout(desarmarSaida, 3000);
    return;
  }
  desarmarSaida();
  tentar(api.sairSala);
}

function desarmarSaida() {
  clearTimeout(temporizadorSaida);
  temporizadorSaida = null;
  $('btn-sair').classList.remove('confirmar');
  $('btn-sair').querySelector('.rotulo').textContent = 'Sair';
}

function aoTeclar(evento) {
  if ($('tela-sala').hidden) return;
  if (evento.key === 'Escape') {
    if (!$('resultado').hidden) fecharResultado();
    else fecharChute();
    return;
  }
  const alvo = evento.target;
  const digitando = alvo instanceof HTMLInputElement || alvo instanceof HTMLTextAreaElement;
  if (digitando || evento.ctrlKey || evento.metaKey || evento.altKey || evento.key.length !== 1) return;
  const letra = semAcento(evento.key); // "ç" vira "C", como no servidor
  if (/^[A-Z]$/.test(letra) && $('resultado').hidden) tentarLetra(letra);
}

export function iniciarSala() {
  montarPalco();
  montarTeclado($('teclado'), tentarLetra);

  $('palavra').addEventListener('input', atualizarPrevia);
  $('dica').addEventListener('input', atualizarContadorDica);
  $('btn-sortear-palavra').addEventListener('click', () => {
    const { palavra, dica } = sortearPalavra();
    $('palavra').value = palavra;
    $('dica').value = dica;
    atualizarPrevia();
    atualizarContadorDica();
    som.tecla();
    animar($('previa-palavra'), 'pulando');
  });
  $('form-palavra').addEventListener('submit', definirPalavra);

  $('btn-chutar').addEventListener('click', abrirChute);
  $('btn-cancelar-chute').addEventListener('click', fecharChute);
  $('form-arriscar').addEventListener('submit', arriscar);

  $('btn-copiar').addEventListener('click', copiarConvite);
  $('btn-sair').addEventListener('click', sair);
  $('btn-proxima').addEventListener('click', () => tentar(api.novaRodada));
  $('btn-nova-rodada').addEventListener('click', () => tentar(api.novaRodada));
  $('btn-ver-tabuleiro').addEventListener('click', fecharResultado);
  $('resultado').addEventListener('click', (evento) => {
    if (evento.target === $('resultado')) fecharResultado();
  });

  document.addEventListener('keydown', aoTeclar);
}
