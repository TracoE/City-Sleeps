import { simulateMatch } from './gameSimulator';

const PLAYER_COUNT = 5;
const MATCHES = 10;

let cityWins = 0;
let killerWins = 0;
let totalDeaths = 0;
let totalRounds = 0;
let sample: ReturnType<typeof simulateMatch> | null = null;

for (let i = 0; i < MATCHES; i++) {
  const result = simulateMatch(PLAYER_COUNT);
  if (i === 0) sample = result;
  if (result.state.winner === 'city') cityWins++;
  else killerWins++;
  totalDeaths += result.state.players.filter((p) => !p.alive).length;
  totalRounds += result.state.roundNumber;
}

console.log(`Simulação headless — ${MATCHES} partidas de ${PLAYER_COUNT} jogadores`);
console.log(`Vitórias da Cidade: ${cityWins} | Vitórias do Assassino: ${killerWins}`);
console.log(`Média de noites: ${(totalRounds / MATCHES).toFixed(1)} | Média de mortes: ${(totalDeaths / MATCHES).toFixed(1)}`);
console.log('\n--- Exemplo de partida completa ---');

if (sample) {
  for (const step of sample.steps) {
    const who = step.actorName ? `${step.actorName}${step.role ? ` (${step.role})` : ''}: ` : '';
    console.log(`[N${step.round}] ${who}${step.action}`);
  }
}
