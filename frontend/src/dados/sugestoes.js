// Sugestões que o próprio navegador sorteia: apelidos, nomes de sala e palavras.
// Nada disso muda as regras: o servidor continua validando tudo o que é enviado.

const sortear = (lista) => lista[Math.floor(Math.random() * lista.length)];

// [animal, gênero], para o adjetivo concordar ("Capivara Sabida", "Tatu Sabido").
const ANIMAIS = [
  ['Capivara', 'f'], ['Tatu', 'm'], ['Jabuti', 'm'], ['Tucano', 'm'], ['Sagui', 'm'],
  ['Preguiça', 'f'], ['Lontra', 'f'], ['Arara', 'f'], ['Quati', 'm'], ['Tamanduá', 'm'],
  ['Boto', 'm'], ['Jacaré', 'm'], ['Coruja', 'f'], ['Pinguim', 'm'], ['Onça', 'f'],
  ['Lhama', 'f'], ['Panda', 'm'], ['Raposa', 'f'],
];

// [masculino, feminino]
const ADJETIVOS = [
  ['Veloz', 'Veloz'], ['Ninja', 'Ninja'], ['Sabido', 'Sabida'], ['Valente', 'Valente'],
  ['Sortudo', 'Sortuda'], ['Curioso', 'Curiosa'], ['Esperto', 'Esperta'], ['Dourado', 'Dourada'],
  ['Elétrico', 'Elétrica'], ['Risonho', 'Risonha'], ['Cósmico', 'Cósmica'], ['Turbo', 'Turbo'],
  ['Mágico', 'Mágica'], ['Atômico', 'Atômica'],
];

const SALAS = [
  'Arena das Letras', 'Clube do Chute', 'Toca da Capivara', 'Esconderijo Secreto',
  'Forca VIP', 'Quartel das Vogais', 'Rodada Relâmpago', 'Sala dos Campeões',
  'Bar do Alfabeto', 'Ninho das Corujas', 'Laboratório de Palavras', 'Cantinho do Chute',
  'Covil dos Gênios', 'Esquina das Consoantes', 'Praça do Palpite',
];

// [palavra, dica]: todas seguem a regra do servidor (3 a 20 letras, hífen só entre letras).
const PALAVRAS = [
  ['abacaxi', 'Fruta'], ['melancia', 'Fruta'], ['jabuticaba', 'Fruta'], ['maracujá', 'Fruta'],
  ['capivara', 'Animal'], ['tamanduá', 'Animal'], ['beija-flor', 'Animal'],
  ['ornitorrinco', 'Animal'], ['bicho-preguiça', 'Animal'],
  ['brigadeiro', 'Doce de festa'], ['pé-de-moleque', 'Doce de festa junina'],
  ['pipoca', 'Comida de cinema'], ['feijoada', 'Prato típico'], ['coxinha', 'Salgado'],
  ['guarda-chuva', 'Objeto'], ['geladeira', 'Objeto da casa'], ['travesseiro', 'Objeto da casa'],
  ['liquidificador', 'Objeto da cozinha'], ['abajur', 'Objeto da casa'],
  ['astronauta', 'Profissão'], ['bombeiro', 'Profissão'], ['veterinário', 'Profissão'],
  ['futebol', 'Esporte'], ['skate', 'Esporte'], ['vôlei', 'Esporte'], ['capoeira', 'Esporte e arte'],
  ['violão', 'Instrumento musical'], ['pandeiro', 'Instrumento musical'], ['sanfona', 'Instrumento musical'],
  ['japão', 'País'], ['argentina', 'País'], ['madagascar', 'País'],
  ['arco-íris', 'Aparece depois da chuva'], ['vaga-lume', 'Brilha no escuro'],
  ['cachoeira', 'Natureza'], ['vulcão', 'Natureza'],
  ['dinossauro', 'Viveu há milhões de anos'], ['foguete', 'Vai para o espaço'],
  ['bicicleta', 'Meio de transporte'], ['helicóptero', 'Meio de transporte'],
  ['paralelepípedo', 'Está na rua'], ['quebra-cabeça', 'Brinquedo'], ['pipa', 'Brinquedo'],
  ['videogame', 'Diversão'], ['esconde-esconde', 'Brincadeira'],
];

export function sugerirApelido() {
  const [animal, genero] = sortear(ANIMAIS);
  const [masculino, feminino] = sortear(ADJETIVOS);
  return `${animal} ${genero === 'f' ? feminino : masculino}`;
}

// Evita sugerir um nome que já está na lista de salas (o servidor recusaria).
export function sugerirNomeSala(nomesEmUso = []) {
  const emUso = new Set(nomesEmUso.map((nome) => nome.toLowerCase()));
  const livres = SALAS.filter((nome) => !emUso.has(nome.toLowerCase()));
  if (livres.length > 0) return sortear(livres);
  return `${sortear(SALAS)} ${Math.floor(Math.random() * 90) + 10}`;
}

let ultimaSorteada = null;

export function sortearPalavra() {
  let escolhida;
  do {
    escolhida = sortear(PALAVRAS);
  } while (escolhida === ultimaSorteada);
  ultimaSorteada = escolhida;
  const [palavra, dica] = escolhida;
  return { palavra, dica };
}
