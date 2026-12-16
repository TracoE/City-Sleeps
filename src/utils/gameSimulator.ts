import type { HostGameState, PlayerRecord, Role } from '../types/game';
import {
  applyConfirmAccusation,
  applyConfirmDawn,
  applyConfirmRoleRead,
  applySubmitNightAction,
  createInitialHostState,
  getAliveNightActors,
  hasNightActionForRole,
  isNightPhase,
  startGameWithRoles,
} from './gameLogic';

export interface SimStep {
  round: number;
  phase: string;
  actorId?: string;
  actorName?: string;
  role?: Role;
  action: string;
}

export interface SimResult {
  state: HostGameState;
  steps: SimStep[];
}

const AVATARS = ['detective_hat', 'rose', 'tophat', 'cat', 'raven', 'fox', 'owl', 'wolf'];

const NIGHT_PHASE_FOR_ROLE = {
  killer: 'NIGHT_KILLER',
  doctor: 'NIGHT_DOCTOR',
  detective: 'NIGHT_DETECTIVE',
} as const;

export function createSimulatedLobby(playerCount = 5): HostGameState {
  if (playerCount < 4) {
    throw new Error('São necessários pelo menos 4 jogadores.');
  }

  const players: PlayerRecord[] = Array.from({ length: playerCount }, (_, index) => ({
    id: `p${index + 1}`,
    name: `Jogador ${index + 1}`,
    avatarId: AVATARS[index % AVATARS.length],
    isHost: index === 0,
    connected: true,
    alive: true,
    role: null,
  }));

  const base = createInitialHostState('SIM1', {
    id: players[0].id,
    name: players[0].name,
    avatarId: players[0].avatarId,
  });

  return startGameWithRoles({ ...base, players });
}

function pick<T>(items: T[], random: () => number): T {
  return items[Math.floor(random() * items.length)];
}

/**
 * Plays a complete match against the pure gameLogic reducers, without any
 * browser, network, PeerJS or extra devices. Dead players are never chosen to
 * act or confirm. Throws if the state machine ever reaches an invalid state.
 */
export function simulateMatch(
  playerCount = 5,
  random: () => number = Math.random
): SimResult {
  let state = createSimulatedLobby(playerCount);
  const steps: SimStep[] = [];

  const playerName = (id: string) =>
    state.players.find((p) => p.id === id)?.name ?? id;

  const assertInvariants = () => {
    const deadIds = new Set(state.players.filter((p) => !p.alive).map((p) => p.id));
    const deadAcked = state.stepAckPlayerIds.filter((id) => deadIds.has(id));
    if (deadAcked.length > 0) {
      throw new Error(`Jogador morto confirmou etapa: ${deadAcked.join(', ')}`);
    }
    if (state.phase !== 'LOBBY' && state.phase !== 'GAME_OVER') {
      const aliveCount = state.players.filter((p) => p.alive).length;
      if (aliveCount === 0) {
        throw new Error('Nenhum jogador vivo durante a partida.');
      }
    }
  };

  for (let guard = 0; guard < 2000; guard++) {
    assertInvariants();

    if (state.phase === 'GAME_OVER') {
      steps.push({
        round: state.roundNumber,
        phase: state.phase,
        action: `Fim de jogo — vencedor: ${state.winner}`,
      });
      return { state, steps };
    }

    if (state.phase === 'ROLE_REVEAL') {
      const next = state.players.find(
        (p) => p.alive && !state.confirmedRoleIds.includes(p.id)
      );
      if (!next) throw new Error('Sorteio travado sem jogador pendente.');
      const after = applyConfirmRoleRead(state, next.id);
      if (after === state) throw new Error(`Leitura de papel não avançou para ${next.name}.`);
      steps.push({
        round: state.roundNumber,
        phase: state.phase,
        actorId: next.id,
        actorName: next.name,
        role: next.role ?? undefined,
        action: `Confirmou a leitura do papel (${next.role})`,
      });
      state = after;
      continue;
    }

    if (isNightPhase(state.phase)) {
      const aliveActors = getAliveNightActors(state).filter(
        (p) => !hasNightActionForRole(state, p.role)
      );
      if (aliveActors.length === 0) {
        throw new Error('Noite sem jogador ativo e sem ter amanhecido.');
      }
      // Any order: killer, doctor and detective act independently.
      const actor = pick(aliveActors, random);
      const role = actor.role as 'killer' | 'doctor' | 'detective';
      const alivePlayers = state.players.filter((p) => p.alive);
      const candidates =
        role === 'doctor'
          ? alivePlayers
          : alivePlayers.filter((p) => p.id !== actor.id);
      const target = pick(candidates, random);
      const after = applySubmitNightAction(
        state,
        actor.id,
        NIGHT_PHASE_FOR_ROLE[role],
        target.id
      );
      if (after === state) {
        throw new Error(`Ação noturna inválida de ${actor.name} (${role}).`);
      }
      steps.push({
        round: state.roundNumber,
        phase: state.phase,
        actorId: actor.id,
        actorName: actor.name,
        role,
        action:
          role === 'killer'
            ? `Escolheu ${target.name} como vítima`
            : role === 'doctor'
              ? `Escolheu salvar ${target.name}`
              : `Investigou ${target.name}`,
      });
      if (after.phase === 'DAWN_REVEAL' && after.dawnSummary) {
        const summary = after.dawnSummary;
        const attacked = summary.attackedPlayerId
          ? playerName(summary.attackedPlayerId)
          : null;
        const eliminated = summary.eliminatedPlayerId
          ? playerName(summary.eliminatedPlayerId)
          : null;
        steps.push({
          round: after.roundNumber,
          phase: after.phase,
          action: eliminated
            ? `${attacked} não resistiu ao ataque e morreu.`
            : summary.wasSaved
              ? `${attacked} foi salvo pelo Médico e sobreviveu.`
              : 'A noite passou sem vítima.',
        });
      }
      state = after;
      continue;
    }

    if (state.phase === 'DAWN_REVEAL' || state.phase === 'DETECTIVE_ACCUSATION') {
      const next = state.players.find(
        (p) => p.alive && !state.stepAckPlayerIds.includes(p.id)
      );
      if (!next) throw new Error(`Etapa ${state.phase} travada sem jogador vivo pendente.`);
      const after =
        state.phase === 'DAWN_REVEAL'
          ? applyConfirmDawn(state, next.id)
          : applyConfirmAccusation(state, next.id);
      if (after === state) {
        throw new Error(`Confirmação não avançou para ${next.name} em ${state.phase}.`);
      }
      steps.push({
        round: state.roundNumber,
        phase: state.phase,
        actorId: next.id,
        actorName: next.name,
        action:
          state.phase === 'DAWN_REVEAL'
            ? 'Ficou informado'
            : 'Confirmou a acusação',
      });
      if (
        state.phase === 'DETECTIVE_ACCUSATION' &&
        after.phase !== 'DETECTIVE_ACCUSATION'
      ) {
        const accused = state.accusationResult?.suspectId
          ? playerName(state.accusationResult.suspectId)
          : null;
        steps.push({
          round: state.roundNumber,
          phase: after.phase,
          action: accused
            ? `Acusação de ${accused} — ${after.phase === 'GAME_OVER' ? `vencedor: ${after.winner}` : 'inocente, próxima noite'}`
            : `Sem acusação — ${after.phase === 'GAME_OVER' ? `vencedor: ${after.winner}` : 'próxima noite'}`,
        });
      }
      state = after;
      continue;
    }

    throw new Error(`Fase inesperada na simulação: ${state.phase}`);
  }

  throw new Error('A simulação excedeu o limite de passos.');
}
