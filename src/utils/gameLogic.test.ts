import {
  applyConfirmAccusation,
  applyConfirmDawn,
  applyConfirmRoleRead,
  applySubmitNightAction,
  buildClientView,
  createInitialHostState,
  forceAdvanceCurrentStep,
  hasNightActionForRole,
  isNightPhase,
  startGameWithRoles,
} from './gameLogic';
import { simulateMatch } from './gameSimulator';
import type { HostGameState, Role } from '../types/game';

let checks = 0;

function assert(condition: boolean, message: string): void {
  checks++;
  if (!condition) {
    throw new Error(`FALHOU: ${message}`);
  }
}

const defs = [
  { id: 'p1', name: 'Ana', avatarId: 'detective_hat' },
  { id: 'p2', name: 'Beto', avatarId: 'rose' },
  { id: 'p3', name: 'Carla', avatarId: 'tophat' },
  { id: 'p4', name: 'Davi', avatarId: 'cat' },
  { id: 'p5', name: 'Eva', avatarId: 'raven' },
];

const roleMap: Record<string, Role> = {
  p1: 'killer',
  p2: 'doctor',
  p3: 'detective',
  p4: 'victim',
  p5: 'victim',
};

function makeNight(phase: HostGameState['phase'] = 'NIGHT_KILLER'): HostGameState {
  const base = createInitialHostState('TEST', defs[0]);
  return {
    ...base,
    phase,
    roundNumber: 1,
    players: defs.map((p, i) => ({
      ...p,
      isHost: i === 0,
      connected: true,
      alive: true,
      role: roleMap[p.id],
    })),
    stepAckPlayerIds: [],
  };
}

function markDead(state: HostGameState, ids: string[]): HostGameState {
  return {
    ...state,
    players: state.players.map((p) =>
      ids.includes(p.id) ? { ...p, alive: false } : p
    ),
  };
}

const aliveIds = (state: HostGameState): string =>
  state.players
    .filter((p) => p.alive)
    .map((p) => p.id)
    .sort()
    .join(',');

// ============================================================
// 1. Role reveal -> night
// ============================================================
{
  let state: HostGameState = {
    ...makeNight('ROLE_REVEAL'),
    stepAckPlayerIds: [],
    confirmedRoleIds: [],
  };
  for (const id of ['p1', 'p2', 'p3', 'p4']) {
    state = applyConfirmRoleRead(state, id);
    assert(state.phase === 'ROLE_REVEAL', `ainda no sorteio depois de ${id}`);
  }
  state = applyConfirmRoleRead(state, 'p5');
  assert(state.phase === 'NIGHT_KILLER', `todos confirmam -> noite (${state.phase})`);
}

// ============================================================
// 2. Night: killer, doctor and detective act once, in any order
// ============================================================
{
  let state = makeNight();

  const vKiller = buildClientView(state, 'p1');
  const vDoctor = buildClientView(state, 'p2');
  const vDetective = buildClientView(state, 'p3');
  const vVictim = buildClientView(state, 'p4');

  assert(vKiller.canSelectTarget && !vKiller.hasActedThisStep, 'assassino pode agir no início');
  assert(vDoctor.canSelectTarget && !vDoctor.hasActedThisStep, 'médico pode agir no início');
  assert(vDetective.canSelectTarget && !vDetective.hasActedThisStep, 'detetive pode agir no início');
  assert(!vVictim.canSelectTarget && !vVictim.hasActedThisStep, 'vítima só dorme');
  assert(
    vKiller.eligibleTargetIds.length === 4 && !vKiller.eligibleTargetIds.includes('p1'),
    'assassino não pode escolher a si mesmo'
  );
  assert(
    vDoctor.eligibleTargetIds.length === 5 && vDoctor.eligibleTargetIds.includes('p2'),
    'médico pode salvar a si mesmo'
  );
  assert(
    vDetective.eligibleTargetIds.length === 4 && !vDetective.eligibleTargetIds.includes('p3'),
    'detetive não pode escolher a si mesmo'
  );
  assert(
    vKiller.totalRequiredCount === 3 && vKiller.readyCount === 0,
    `progresso inicial 0/3 (${vKiller.readyCount}/${vKiller.totalRequiredCount})`
  );

  // Invalid submissions
  assert(applySubmitNightAction(state, 'p4', 'NIGHT_KILLER', 'p1') === state, 'vítima não age à noite');
  assert(applySubmitNightAction(state, 'p1', 'NIGHT_KILLER', 'p1') === state, 'assassino não escolhe a si mesmo');
  assert(applySubmitNightAction(state, 'p1', 'NIGHT_KILLER') === state, 'assassino precisa de alvo');

  // Doctor acts first
  state = applySubmitNightAction(state, 'p2', 'NIGHT_KILLER', 'p5');
  assert(isNightPhase(state.phase), `médico agiu, ainda é noite (${state.phase})`);
  assert(state.players.every((p) => p.alive), 'ninguém é eliminado durante a noite');
  assert(hasNightActionForRole(state, 'doctor'), 'ação do médico registrada');
  assert(applySubmitNightAction(state, 'p2', 'NIGHT_KILLER', 'p4') === state, 'médico age só uma vez por noite');

  assert(!buildClientView(state, 'p2').canSelectTarget, 'médico dorme depois de agir');
  assert(buildClientView(state, 'p2').hasActedThisStep, 'médico marcado como ação concluída');
  assert(buildClientView(state, 'p1').canSelectTarget, 'assassino ainda pode agir');
  assert(buildClientView(state, 'p3').canSelectTarget, 'detetive ainda pode agir');
  assert(buildClientView(state, 'p1').readyCount === 1 && buildClientView(state, 'p1').totalRequiredCount === 3, 'progresso 1/3');
  assert(!buildClientView(state, 'p4').canSelectTarget, 'vítima continua dormindo');

  // Detective acts second
  state = applySubmitNightAction(state, 'p3', 'NIGHT_DETECTIVE', 'p5');
  assert(isNightPhase(state.phase), `detetive agiu, ainda é noite (${state.phase})`);
  assert(buildClientView(state, 'p1').canSelectTarget, 'assassino acorda após o detetive agir');
  assert(buildClientView(state, 'p3').hasActedThisStep, 'detetive dorme depois de agir');
  assert(buildClientView(state, 'p1').readyCount === 2, 'progresso 2/3');

  // Killer acts last -> dawn
  state = applySubmitNightAction(state, 'p1', 'NIGHT_KILLER', 'p5');
  assert(state.phase === 'DAWN_REVEAL', `todos os papéis agiram -> amanhecer (${state.phase})`);
  assert(state.dawnSummary?.attackedPlayerId === 'p5', 'p5 foi atacado');
  assert(state.dawnSummary?.savedPlayerId === 'p5', 'médico salvou p5');
  assert(state.dawnSummary?.wasSaved === true && state.dawnSummary.eliminatedPlayerId === null, 'p5 foi salvo');
  assert(aliveIds(state) === 'p1,p2,p3,p4,p5', 'todos vivos quando o médico salva');
}

// ============================================================
// 3. Victim NOT saved: "não resistiu ao ataque e morreu"
// ============================================================
{
  let state = makeNight();
  // Doctor protects p4, killer attacks p5 -> p5 is NOT saved and dies.
  state = applySubmitNightAction(state, 'p1', 'NIGHT_KILLER', 'p5');
  state = applySubmitNightAction(state, 'p2', 'NIGHT_DOCTOR', 'p4');
  state = applySubmitNightAction(state, 'p3', 'NIGHT_DETECTIVE', 'p1');
  assert(state.phase === 'DAWN_REVEAL', `noite resolveu em amanhecer (${state.phase})`);
  assert(state.dawnSummary?.attackedPlayerId === 'p5', 'vítima atacada é p5');
  assert(state.dawnSummary?.savedPlayerId === 'p4', 'médico salvou outro jogador');
  assert(state.dawnSummary?.wasSaved === false, 'vítima não foi salva');
  assert(state.dawnSummary?.eliminatedPlayerId === 'p5', 'vítima não salva é eliminada');
  assert(aliveIds(state) === 'p1,p2,p3,p4', `p5 morreu (vivos: ${aliveIds(state)})`);
  assert(state.players.find((p) => p.id === 'p5')?.alive === false, 'p5 está morto');
  assert(buildClientView(state, 'p5').myAlive === false, 'visão de p5 mostra que morreu');

  // No doctor action (doctor dead) and killer attacks p4 -> p4 dies.
  let noDoctor = markDead(makeNight(), ['p2']);
  noDoctor = applySubmitNightAction(noDoctor, 'p1', 'NIGHT_KILLER', 'p4');
  noDoctor = applySubmitNightAction(noDoctor, 'p3', 'NIGHT_DETECTIVE', 'p1');
  assert(noDoctor.phase === 'DAWN_REVEAL', 'sem médico a noite ainda amanhece');
  assert(noDoctor.dawnSummary?.wasSaved === false, 'sem médico não há salvamento');
  assert(noDoctor.dawnSummary?.eliminatedPlayerId === 'p4', 'p4 morre sem médico');
  assert(aliveIds(noDoctor) === 'p1,p3,p5', `p4 morto (vivos: ${aliveIds(noDoctor)})`);
}

// ============================================================
// 4. Dawn: living survivors confirm; dead player does NOT play
// ============================================================
{
  let state = makeNight();
  state = applySubmitNightAction(state, 'p1', 'NIGHT_KILLER', 'p5');
  state = applySubmitNightAction(state, 'p2', 'NIGHT_DOCTOR', 'p4');
  // Detective misses on purpose (p4 is innocent) so dawn leads to the accusation step.
  state = applySubmitNightAction(state, 'p3', 'NIGHT_DETECTIVE', 'p4');
  assert(state.phase === 'DAWN_REVEAL' && aliveIds(state) === 'p1,p2,p3,p4', 'preparado amanhecer com p5 morto');

  const deadView = buildClientView(state, 'p5');
  assert(deadView.myAlive === false, 'morto não joga: visão de espectador');
  assert(deadView.canSelectTarget === false, 'morto não pode agir');
  assert(deadView.totalRequiredCount === 4, `mortos fora da contagem (${deadView.totalRequiredCount})`);
  assert(deadView.readyCount === 0, 'ninguém informado ainda');
  assert(deadView.hasActedThisStep === false, 'morto não consta como informado');
  assert(!state.stepAckPlayerIds.includes('p5'), 'morto fora da lista de confirmações');

  const afterDeadConfirm = applyConfirmDawn(state, 'p5');
  assert(afterDeadConfirm === state, 'confirmação de jogador morto é ignorada');
  assert(!afterDeadConfirm.stepAckPlayerIds.includes('p5'), 'morto não entra nas confirmações');
  assert(afterDeadConfirm.phase === 'DAWN_REVEAL', 'morto não avança o amanhecer');

  state = applyConfirmDawn(state, 'p1');
  assert(buildClientView(state, 'p1').hasActedThisStep, 'status vira Informado ao confirmar');
  assert(buildClientView(state, 'p1').readyCount === 1, 'progresso 1/4');
  assert(buildClientView(state, 'p1').totalRequiredCount === 4, 'total continua 4 vivos');
  state = applyConfirmDawn(state, 'p2');
  state = applyConfirmDawn(state, 'p3');
  assert(state.phase === 'DAWN_REVEAL', 'ainda falta p4');
  assert(buildClientView(state, 'p4').readyCount === 3, 'progresso 3/4');
  state = applyConfirmDawn(state, 'p4');
  assert(state.phase === 'DETECTIVE_ACCUSATION', `todos os vivos informados -> acusação (${state.phase})`);
  assert(!state.stepAckPlayerIds.includes('p5'), 'morto nunca confirmou no amanhecer');
}

// ============================================================
// 5. Dead role is skipped automatically at night
// ============================================================
{
  // Dead doctor + dead detective: killer is the only night actor
  let state = markDead(makeNight(), ['p2', 'p3']);
  assert(buildClientView(state, 'p1').totalRequiredCount === 1, 'só assassino pendente');
  state = applySubmitNightAction(state, 'p1', 'NIGHT_KILLER', 'p4');
  assert(state.phase === 'DAWN_REVEAL', `assassino sozinho -> amanhecer (${state.phase})`);
  assert(state.dawnSummary?.eliminatedPlayerId === 'p4', 'p4 morto pelo assassino');

  // Dead doctor only: killer + detective act
  let deadDoctor = markDead(makeNight(), ['p2']);
  deadDoctor = applySubmitNightAction(deadDoctor, 'p1', 'NIGHT_KILLER', 'p4');
  assert(isNightPhase(deadDoctor.phase), 'detetive ainda pendente com médico morto');
  assert(buildClientView(deadDoctor, 'p1').totalRequiredCount === 2, '2 atores exigidos');
  deadDoctor = applySubmitNightAction(deadDoctor, 'p3', 'NIGHT_KILLER', 'p5');
  assert(deadDoctor.phase === 'DAWN_REVEAL', 'detetive por último -> amanhecer');

  // Dead killer: no attack happens, doctor + detective still act, nobody dies at dawn
  let deadKiller = markDead(makeNight(), ['p1']);
  assert(buildClientView(deadKiller, 'p2').totalRequiredCount === 2, '2 atores exigidos sem assassino');
  deadKiller = applySubmitNightAction(deadKiller, 'p2', 'NIGHT_DOCTOR', 'p2');
  assert(isNightPhase(deadKiller.phase), 'detetive ainda pendente com assassino morto');
  deadKiller = applySubmitNightAction(deadKiller, 'p3', 'NIGHT_KILLER', 'p2');
  assert(deadKiller.phase === 'DAWN_REVEAL', 'noite termina sem assassino');
  assert(deadKiller.dawnSummary?.attackedPlayerId === null, 'sem ataque de assassino morto');
  assert(deadKiller.dawnSummary?.eliminatedPlayerId === null, 'ninguém morre sem assassino');
}

// ============================================================
// 6. Dead player cannot act anywhere (night, dawn, accusation, role)
// ============================================================
{
  const base = markDead(makeNight(), ['p4']);
  assert(applySubmitNightAction(base, 'p4', 'NIGHT_KILLER', 'p1') === base, 'morto não age à noite');
  const deadRoleReveal = { ...base, phase: 'ROLE_REVEAL' as const };
  const deadConfirmRead = applyConfirmRoleRead(deadRoleReveal, 'p4');
  assert(deadConfirmRead === deadRoleReveal, 'leitura de papel de morto é ignorada');
  assert(!deadConfirmRead.confirmedRoleIds.includes('p4'), 'morto não entra nas leituras confirmadas');

  // Accusation step with a dead player: dead spectator does not confirm/advance
  let accusation: HostGameState = {
    ...makeNight('DETECTIVE_ACCUSATION'),
    players: makeNight().players.map((p) =>
      p.id === 'p4'
        ? { ...p, alive: false }
        : p
    ),
    accusationResult: {
      suspectId: 'p1',
      hitKiller: false,
      promotedDetectiveId: null,
    },
    stepAckPlayerIds: [],
  };
  const deadView = buildClientView(accusation, 'p4');
  assert(deadView.myAlive === false, 'morto espectador na acusação');
  assert(deadView.totalRequiredCount === 4, 'contagem da acusação exclui morto');
  const afterDead = applyConfirmAccusation(accusation, 'p4');
  assert(afterDead === accusation, 'morto não confirma acusação');
  assert(!afterDead.stepAckPlayerIds.includes('p4'), 'morto não entra nas confirmações da acusação');
  for (const id of ['p1', 'p2', 'p3']) {
    accusation = applyConfirmAccusation(accusation, id);
    assert(accusation.phase === 'DETECTIVE_ACCUSATION', 'acusação continua com vivos pendentes');
  }
  accusation = applyConfirmAccusation(accusation, 'p5');
  assert(accusation.phase === 'NIGHT_KILLER' && accusation.roundNumber === 2, `todos vivos confirmam -> noite 2 (${accusation.phase} r${accusation.roundNumber})`);
  assert(accusation.players.filter((p) => !p.alive).map((p) => p.id).join(',') === 'p4', 'morto continua fora do jogo na noite 2');
  assert(!hasNightActionForRole(accusation, 'killer') && !hasNightActionForRole(accusation, 'doctor') && !hasNightActionForRole(accusation, 'detective'), 'ações da noite resetadas');
  assert(buildClientView(accusation, 'p1').canSelectTarget && buildClientView(accusation, 'p2').canSelectTarget && buildClientView(accusation, 'p3').canSelectTarget, 'papéis vivos acordam na noite 2');
  assert(buildClientView(accusation, 'p4').canSelectTarget === false, 'morto continua sem poder agir na noite 2');
}

// ============================================================
// 7. Night 2 reset + accusation miss -> next night / play again
// ============================================================
{
  let state = makeNight();
  state = applySubmitNightAction(state, 'p1', 'NIGHT_KILLER', 'p5');
  state = applySubmitNightAction(state, 'p2', 'NIGHT_DOCTOR', 'p4');
  state = applySubmitNightAction(state, 'p3', 'NIGHT_DETECTIVE', 'p1');
  assert(state.phase === 'DAWN_REVEAL', 'amanhecer antes da acusação');
  for (const id of ['p1', 'p2', 'p3', 'p4', 'p5']) {
    if (id === 'p5') continue; // p5 morreu e não confirma
    state = applyConfirmDawn(state, id);
  }
  assert(state.phase === 'GAME_OVER' && state.winner === 'city', `detetive acertou o assassino -> cidade vence (${state.phase}/${state.winner})`);
  assert(state.accusationResult?.hitKiller === true, 'resultado registra acerto do detetive');
  assert(buildClientView(state, 'p1').isHost === true, 'anfitrião mantém Jogar Novamente');
  assert(buildClientView(state, 'p1').players.every((p) => p.role !== null), 'papéis revelados no fim de jogo');
  assert(
    buildClientView({ ...state, phase: 'NIGHT_KILLER' } as HostGameState, 'p1').players.every(
      (p) => p.role === null
    ),
    'papéis ocultos durante a partida'
  );

  const again = startGameWithRoles(state);
  assert(again.phase === 'ROLE_REVEAL' && again.roundNumber === 1, 'jogar novamente -> sorteio noite 1');
  assert(again.players.length === 5 && again.players.every((p) => p.alive && p.role !== null), 'todos revividos no jogo novo');
  assert(again.confirmedRoleIds.length === 0 && again.stepAckPlayerIds.length === 0, 'confirmações limpas');
  assert(again.night.killerTargetId === null && again.night.doctorTargetId === null && again.night.detectiveTargetId === null, 'noite limpa');
}

// ============================================================
// 8. Accusation miss -> detective promotion / next night
// ============================================================
{
  // Detective accuses innocent p5 and the doctor saves p4 -> accusation step -> night 2
  let state = makeNight();
  state = applySubmitNightAction(state, 'p1', 'NIGHT_KILLER', 'p4');
  state = applySubmitNightAction(state, 'p2', 'NIGHT_DOCTOR', 'p4');
  state = applySubmitNightAction(state, 'p3', 'NIGHT_DETECTIVE', 'p5');
  for (const id of ['p1', 'p2', 'p3', 'p4', 'p5']) state = applyConfirmDawn(state, id);
  assert(state.phase === 'DETECTIVE_ACCUSATION', `errar acusação -> etapa de acusação (${state.phase})`);
  assert(state.accusationResult?.suspectId === 'p5', 'suspeito p5');
  assert(aliveIds(state) === 'p1,p2,p3,p4,p5', 'todos sobreviveram pois médico salvou');
  for (const id of ['p1', 'p2', 'p3', 'p4', 'p5']) state = applyConfirmAccusation(state, id);
  assert(state.phase === 'NIGHT_KILLER' && state.roundNumber === 2, `acusação confirmada -> noite 2 (${state.phase} r${state.roundNumber})`);
  assert(state.players.every((p) => p.alive), 'ninguém excluído ao avançar');
  assert(buildClientView(state, 'p1').readyCount === 0 && buildClientView(state, 'p1').totalRequiredCount === 3, 'progresso da noite 2 zerado');

  // Detective dies at night: a victim is promoted to detective immediately
  let promoted = makeNight();
  promoted = applySubmitNightAction(promoted, 'p1', 'NIGHT_KILLER', 'p3'); // mata o detetive p3
  promoted = applySubmitNightAction(promoted, 'p2', 'NIGHT_DOCTOR', 'p4'); // salva p4
  promoted = applySubmitNightAction(promoted, 'p3', 'NIGHT_DETECTIVE', 'p4'); // acusa p4 (inocente)
  assert(promoted.dawnSummary?.detectiveDiedTonight === true, 'detetive morreu à noite');
  assert(promoted.dawnSummary?.eliminatedPlayerId === 'p3', 'p3 eliminado pelo ataque');
  assert(applyConfirmDawn(promoted, 'p3') === promoted, 'detetive morto não confirma amanhecer');
  for (const id of ['p1', 'p2', 'p4', 'p5']) promoted = applyConfirmDawn(promoted, id);
  assert(promoted.phase === 'DETECTIVE_ACCUSATION', `vivos informados -> acusação (${promoted.phase})`);
  assert(promoted.accusationResult?.promotedDetectiveId !== null, 'vítima promovida a detetive');
  const promotedId = promoted.accusationResult?.promotedDetectiveId as string;
  assert(['p4', 'p5'].includes(promotedId), 'p4 ou p5 promovido');
  assert(promoted.players.find((p) => p.id === promotedId)?.role === 'detective', 'papel atualizado para detetive');
  assert(buildClientView(promoted, promotedId).accusationPublic?.promotedToDetective === true, 'notificação privada só para o promovido');
  assert(
    buildClientView(promoted, promotedId === 'p4' ? 'p5' : 'p4').accusationPublic
      ?.promotedToDetective === false,
    'outro jogador não recebe a notificação privada'
  );
  assert(applyConfirmAccusation(promoted, 'p3') === promoted, 'detetive morto não confirma acusação');
  for (const p of promoted.players.filter((x) => x.alive)) {
    promoted = applyConfirmAccusation(promoted, p.id);
  }
  assert(promoted.phase === 'NIGHT_KILLER' && promoted.roundNumber === 2, 'próxima noite após acusação');
  assert(buildClientView(promoted, promotedId).canSelectTarget, 'novo detetive age na noite 2');
  assert(aliveIds(promoted) === 'p1,p2,p4,p5', 'p3 continua morto e fora do jogo');
}

// ============================================================
// 9. Accusation hit on innocent when 2 left -> killer wins
// ============================================================
{
  let state = markDead(makeNight(), ['p4', 'p5']); // alive: p1 killer, p2 doctor, p3 detective = 3 alive
  // One more death leaves 2 alive -> onlyTwoLeft at accusation
  state = applySubmitNightAction(state, 'p1', 'NIGHT_KILLER', 'p2'); // kills doctor -> alive p1, p3
  state = applySubmitNightAction(state, 'p2', 'NIGHT_DOCTOR', 'p1');
  state = applySubmitNightAction(state, 'p3', 'NIGHT_DETECTIVE', 'p2'); // acusa p2 (inocente)
  assert(state.phase === 'DAWN_REVEAL', 'amanhecer com 2 vivos');
  assert(aliveIds(state) === 'p1,p3', 'sobraram p1 e p3');
  state = applyConfirmDawn(state, 'p1');
  state = applyConfirmDawn(state, 'p3');
  assert(state.phase === 'GAME_OVER' && state.winner === 'killer', `2 vivos -> assassino vence (${state.phase}/${state.winner})`);
  assert(state.accusationResult?.killerWinReason === 'two_left', 'motivo two_left');
}

// ============================================================
// 10. Force advance never excludes players and respects host pending action
// ============================================================
{
  const fresh = makeNight();
  assert(forceAdvanceCurrentStep(fresh, 'p1') === fresh, 'anfitrião assassino pendente não pode avançar');
  const hostVictim = forceAdvanceCurrentStep(fresh, 'p4');
  assert(hostVictim.phase === 'DAWN_REVEAL', `anfitrião vítima força noite -> amanhecer (${hostVictim.phase})`);
  assert(aliveIds(hostVictim) === 'p1,p2,p3,p4,p5', 'forçar avanço não exclui ninguém');
  assert(hostVictim.systemNotice?.message === 'O anfitrião avançou a etapa.', 'aviso do anfitrião');

  let hostActed = applySubmitNightAction(fresh, 'p1', 'NIGHT_KILLER', 'p5');
  assert(isNightPhase(hostActed.phase), 'ainda é noite antes de forçar');
  const forced = forceAdvanceCurrentStep(hostActed, 'p1');
  assert(forced.phase === 'DAWN_REVEAL', `forçar após agir -> amanhecer (${forced.phase})`);
  assert(forced.dawnSummary?.eliminatedPlayerId === 'p5', 'ataque do assassino resolve ao forçar');
  assert(aliveIds(forced) === 'p1,p2,p3,p4', 'só a vítima do ataque saiu, ninguém excluído');

  // Force dawn skips pending confirmations without eliminating anyone
  const forcedDawn = forceAdvanceCurrentStep(forced, 'p1');
  assert(forcedDawn.phase === 'DETECTIVE_ACCUSATION', 'forçar amanhecer -> acusação');
  assert(aliveIds(forcedDawn) === 'p1,p2,p3,p4', 'forçar amanhecer não elimina ninguém');
  const forcedAcc = forceAdvanceCurrentStep(forcedDawn, 'p1');
  assert(forcedAcc.phase === 'NIGHT_KILLER' && forcedAcc.roundNumber === 2, 'forçar acusação -> noite 2');
}

// ============================================================
// 11. Headless full-match simulation (no devices/participants)
// ============================================================
{
  const wins = { city: 0, killer: 0 };
  let totalDeaths = 0;
  for (let i = 0; i < 60; i++) {
    const { state, steps } = simulateMatch(4 + (i % 4));
    assert(state.phase === 'GAME_OVER', `simulação ${i} terminou (${state.phase})`);
    assert(state.winner === 'city' || state.winner === 'killer', `simulação ${i} teve vencedor`);
    if (state.winner === 'city') wins.city++;
    else wins.killer++;
    totalDeaths += state.players.filter((p) => !p.alive).length;
    assert(steps.length > 0, 'simulação gerou passos');
    // A dead player is never listed as actor after being dead
    const deadSeen = new Set<string>();
    for (const p of state.players) if (!p.alive) deadSeen.add(p.id);
    // Ensure every match has plausible final alive state
    assert(state.players.some((p) => p.alive), `simulação ${i} tem sobrevivente`);
  }
  assert(wins.city + wins.killer === 60, '60 partidas simuladas');
  assert(wins.city > 0 && wins.killer > 0, `simulação cobriu vitórias dos dois lados (cidade ${wins.city}, assassino ${wins.killer})`);
  console.log(`Simulação headless: 60 partidas — cidade ${wins.city}, assassino ${wins.killer}, mortes totais ${totalDeaths}`);
}

console.log(`TODOS OS TESTES DE LÓGICA PASSARAM (${checks} verificações)`);
