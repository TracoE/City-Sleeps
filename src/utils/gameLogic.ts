import type {
  ClientGameView,
  GamePhase,
  HostGameState,
  PlayerRecord,
  Role,
} from '../types/game';

const PIN_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateRoomPin(): string {
  let pin = '';
  for (let i = 0; i < 4; i++) {
    pin += PIN_CHARS[Math.floor(Math.random() * PIN_CHARS.length)];
  }
  return pin;
}

export function peerIdForPin(pin: string): string {
  return `cdd-sala-${pin.toUpperCase().trim()}`;
}

export const ROLE_META: Record<
  Role,
  {
    name: string;
    team: 'Cidade' | 'Assassino';
    shortDesc: string;
    accentText: string;
    accentBorder: string;
    accentBg: string;
  }
> = {
  killer: {
    name: 'Assassino',
    team: 'Assassino',
    shortDesc: 'A cada noite, escolha uma vítima para eliminar sem levantar suspeitas.',
    accentText: 'text-red-400',
    accentBorder: 'border-red-500/40',
    accentBg: 'bg-red-950/35',
  },
  doctor: {
    name: 'Médico',
    team: 'Cidade',
    shortDesc: 'A cada noite, proteja uma pessoa (inclusive você mesmo) do ataque.',
    accentText: 'text-emerald-400',
    accentBorder: 'border-emerald-500/40',
    accentBg: 'bg-emerald-950/35',
  },
  detective: {
    name: 'Detetive',
    team: 'Cidade',
    shortDesc: 'Investigue na calada da noite e aponte quem você acredita ser o Assassino.',
    accentText: 'text-amber-400',
    accentBorder: 'border-amber-500/40',
    accentBg: 'bg-amber-950/35',
  },
  victim: {
    name: 'Vítima',
    team: 'Cidade',
    shortDesc: 'Sobreviva à noite. Caso o Detetive seja eliminado, você pode assumir o posto.',
    accentText: 'text-slate-200',
    accentBorder: 'border-slate-500/40',
    accentBg: 'bg-slate-800/50',
  },
};

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function createInitialHostState(
  pin: string,
  hostPlayer: { id: string; name: string; avatarId: string }
): HostGameState {
  return {
    pin,
    phase: 'LOBBY',
    roundNumber: 0,
    players: [
      {
        id: hostPlayer.id,
        name: hostPlayer.name,
        avatarId: hostPlayer.avatarId,
        isHost: true,
        connected: true,
        alive: true,
        role: null,
      },
    ],
    confirmedRoleIds: [],
    stepAckPlayerIds: [],
    night: {
      killerTargetId: null,
      doctorTargetId: null,
      detectiveTargetId: null,
    },
    dawnSummary: null,
    accusationResult: null,
    winner: null,
    pendingDetectivePromotionId: null,
    systemNotice: null,
    updatedAt: Date.now(),
  };
}

export function startGameWithRoles(state: HostGameState): HostGameState {
  if (state.players.length < 4) return state;

  const rolesPool: Role[] = ['killer', 'doctor', 'detective'];
  while (rolesPool.length < state.players.length) {
    rolesPool.push('victim');
  }
  const shuffledRoles = shuffleArray(rolesPool);

  const assignedPlayers: PlayerRecord[] = state.players.map((p, index) => ({
    ...p,
    alive: true,
    role: shuffledRoles[index],
  }));

  return {
    ...state,
    phase: 'ROLE_REVEAL',
    roundNumber: 1,
    players: assignedPlayers,
    confirmedRoleIds: [],
    stepAckPlayerIds: [],
    night: {
      killerTargetId: null,
      doctorTargetId: null,
      detectiveTargetId: null,
    },
    dawnSummary: null,
    accusationResult: null,
    winner: null,
    pendingDetectivePromotionId: null,
    systemNotice: null,
    updatedAt: Date.now(),
  };
}

export function getRequiredPlayersForPhase(state: HostGameState): PlayerRecord[] {
  if (state.phase === 'ROLE_REVEAL') {
    return state.players;
  }
  return state.players.filter((p) => p.alive);
}

export function canAdvanceNightPhase(state: HostGameState): boolean {
  const alivePlayers = state.players.filter((p) => p.alive);
  const allAliveAcked = alivePlayers.every((p) => state.stepAckPlayerIds.includes(p.id));
  if (!allAliveAcked) return false;

  if (state.phase === 'NIGHT_KILLER') {
    return state.night.killerTargetId !== null;
  }
  if (state.phase === 'NIGHT_DOCTOR') {
    const doctorAlive = alivePlayers.some((p) => p.role === 'doctor');
    return doctorAlive ? state.night.doctorTargetId !== null : true;
  }
  if (state.phase === 'NIGHT_DETECTIVE') {
    const detectiveAlive = alivePlayers.some((p) => p.role === 'detective');
    return detectiveAlive ? state.night.detectiveTargetId !== null : true;
  }
  return true;
}

export function resolveNightIntoDawn(state: HostGameState): HostGameState {
  const attackedId = state.night.killerTargetId;
  const doctorAlive = state.players.some((p) => p.role === 'doctor' && p.alive);
  const savedId = doctorAlive ? state.night.doctorTargetId : null;
  const wasSaved = attackedId !== null && savedId !== null && attackedId === savedId;

  const detectiveBeforeDawn = state.players.find((p) => p.role === 'detective' && p.alive);
  const eliminatedId = !wasSaved ? attackedId : null;

  const updatedPlayers = state.players.map((p) =>
    eliminatedId && p.id === eliminatedId ? { ...p, alive: false } : p
  );

  const detectiveDiedTonight = Boolean(
    detectiveBeforeDawn && eliminatedId && detectiveBeforeDawn.id === eliminatedId
  );

  return {
    ...state,
    phase: 'DAWN_REVEAL',
    players: updatedPlayers,
    stepAckPlayerIds: [],
    dawnSummary: {
      attackedPlayerId: attackedId,
      savedPlayerId: savedId,
      doctorWasAlive: doctorAlive,
      wasSaved,
      eliminatedPlayerId: eliminatedId,
      detectiveDiedTonight,
    },
    updatedAt: Date.now(),
  };
}

export function resolveDawnIntoAccusationOrEnd(state: HostGameState): HostGameState {
  const suspectId = state.night.detectiveTargetId;
  const suspect = state.players.find((p) => p.id === suspectId) ?? null;

  if (suspect && suspect.role === 'killer') {
    return {
      ...state,
      phase: 'GAME_OVER',
      winner: 'city',
      stepAckPlayerIds: [],
      pendingDetectivePromotionId: null,
      accusationResult: {
        suspectId,
        hitKiller: true,
        promotedDetectiveId: null,
        cityWinReason: 'detective_hit',
      },
      updatedAt: Date.now(),
    };
  }

  // Case 2: Detective missed (or no accusation)
  const alivePlayers = state.players.filter((p) => p.alive);
  const aliveVictims = alivePlayers.filter((p) => p.role === 'victim');
  const detectiveAliveNow = alivePlayers.some((p) => p.role === 'detective');
  const detectiveMissing = !detectiveAliveNow || Boolean(state.dawnSummary?.detectiveDiedTonight);

  const onlyTwoLeft = alivePlayers.length <= 2;
  const noVictimsForReplacement = detectiveMissing && aliveVictims.length === 0;

  if (onlyTwoLeft || noVictimsForReplacement) {
    return {
      ...state,
      phase: 'GAME_OVER',
      winner: 'killer',
      stepAckPlayerIds: [],
      pendingDetectivePromotionId: null,
      accusationResult: {
        suspectId,
        hitKiller: false,
        promotedDetectiveId: null,
        killerWinReason: onlyTwoLeft ? 'two_left' : 'no_victims_for_detective',
      },
      updatedAt: Date.now(),
    };
  }

  let promotedDetectiveId: string | null = state.pendingDetectivePromotionId;
  let nextPlayers = state.players;

  if (!detectiveAliveNow && aliveVictims.length > 0) {
    const randomVictim = aliveVictims[Math.floor(Math.random() * aliveVictims.length)];
    promotedDetectiveId = randomVictim.id;
    nextPlayers = state.players.map((p) =>
      p.id === randomVictim.id ? { ...p, role: 'detective' } : p
    );
  }

  return {
    ...state,
    phase: 'DETECTIVE_ACCUSATION',
    players: nextPlayers,
    stepAckPlayerIds: [],
    pendingDetectivePromotionId: null,
    accusationResult: {
      suspectId,
      hitKiller: false,
      promotedDetectiveId,
    },
    updatedAt: Date.now(),
  };
}

export function startNextNightRound(state: HostGameState): HostGameState {
  return {
    ...state,
    phase: 'NIGHT_KILLER',
    roundNumber: state.roundNumber + 1,
    stepAckPlayerIds: [],
    night: {
      killerTargetId: null,
      doctorTargetId: null,
      detectiveTargetId: null,
    },
    dawnSummary: null,
    accusationResult: null,
    pendingDetectivePromotionId: null,
    updatedAt: Date.now(),
  };
}

function evaluateMidGameWinAndDetective(
  state: HostGameState,
  killerOutReason: 'killer_removed' | 'killer_inactive'
): HostGameState {
  if (state.phase === 'LOBBY' || state.phase === 'GAME_OVER') return state;

  const alivePlayers = state.players.filter((p) => p.alive);
  const killerAlive = alivePlayers.some((p) => p.role === 'killer');

  if (!killerAlive) {
    return {
      ...state,
      phase: 'GAME_OVER',
      winner: 'city',
      stepAckPlayerIds: [],
      pendingDetectivePromotionId: null,
      accusationResult: {
        suspectId: null,
        hitKiller: false,
        promotedDetectiveId: null,
        cityWinReason: killerOutReason,
      },
      updatedAt: Date.now(),
    };
  }

  if (alivePlayers.length <= 2) {
    return {
      ...state,
      phase: 'GAME_OVER',
      winner: 'killer',
      stepAckPlayerIds: [],
      pendingDetectivePromotionId: null,
      accusationResult: {
        suspectId: null,
        hitKiller: false,
        promotedDetectiveId: null,
        killerWinReason: 'two_left',
      },
      updatedAt: Date.now(),
    };
  }

  // If Detective was removed/inactivated before Dawn or outside normal Dawn death, replace immediately if possible
  const detectiveAlive = alivePlayers.some((p) => p.role === 'detective');
  if (!detectiveAlive && state.phase !== 'DAWN_REVEAL') {
    const aliveVictims = alivePlayers.filter((p) => p.role === 'victim');
    if (aliveVictims.length === 0) {
      return {
        ...state,
        phase: 'GAME_OVER',
        winner: 'killer',
        stepAckPlayerIds: [],
        pendingDetectivePromotionId: null,
        accusationResult: {
          suspectId: null,
          hitKiller: false,
          promotedDetectiveId: null,
          killerWinReason: 'no_victims_for_detective',
        },
        updatedAt: Date.now(),
      };
    }

    const randomVictim = aliveVictims[Math.floor(Math.random() * aliveVictims.length)];
    return {
      ...state,
      players: state.players.map((p) =>
        p.id === randomVictim.id ? { ...p, role: 'detective' } : p
      ),
      pendingDetectivePromotionId: randomVictim.id,
      updatedAt: Date.now(),
    };
  }

  return state;
}

export function tryAdvanceCurrentPhase(state: HostGameState): HostGameState {
  if (state.phase === 'ROLE_REVEAL') {
    const activePlayers = state.players.filter((p) => p.alive);
    if (activePlayers.length > 0 && activePlayers.every((p) => state.confirmedRoleIds.includes(p.id))) {
      return {
        ...state,
        phase: 'NIGHT_KILLER',
        stepAckPlayerIds: [],
        updatedAt: Date.now(),
      };
    }
    return state;
  }

  if (
    state.phase === 'NIGHT_KILLER' ||
    state.phase === 'NIGHT_DOCTOR' ||
    state.phase === 'NIGHT_DETECTIVE'
  ) {
    if (canAdvanceNightPhase(state)) {
      if (state.phase === 'NIGHT_KILLER') {
        return {
          ...state,
          phase: 'NIGHT_DOCTOR',
          stepAckPlayerIds: [],
          updatedAt: Date.now(),
        };
      }
      if (state.phase === 'NIGHT_DOCTOR') {
        return {
          ...state,
          phase: 'NIGHT_DETECTIVE',
          stepAckPlayerIds: [],
          updatedAt: Date.now(),
        };
      }
      return resolveNightIntoDawn(state);
    }
    return state;
  }

  if (state.phase === 'DAWN_REVEAL') {
    const alivePlayers = state.players.filter((p) => p.alive);
    if (alivePlayers.every((p) => state.stepAckPlayerIds.includes(p.id))) {
      return resolveDawnIntoAccusationOrEnd(state);
    }
    return state;
  }

  if (state.phase === 'DETECTIVE_ACCUSATION') {
    const alivePlayers = state.players.filter((p) => p.alive);
    if (alivePlayers.every((p) => state.stepAckPlayerIds.includes(p.id))) {
      return startNextNightRound(state);
    }
    return state;
  }

  return state;
}

export function excludePlayerFromGame(state: HostGameState, targetId: string): HostGameState {
  const target = state.players.find((p) => p.id === targetId);
  if (!target || target.isHost) return state;

  const remainingPlayers = state.players.filter((p) => p.id !== targetId);
  const nextNight = {
    killerTargetId: state.night.killerTargetId === targetId ? null : state.night.killerTargetId,
    doctorTargetId: state.night.doctorTargetId === targetId ? null : state.night.doctorTargetId,
    detectiveTargetId:
      state.night.detectiveTargetId === targetId ? null : state.night.detectiveTargetId,
  };

  let nextState: HostGameState = {
    ...state,
    players: remainingPlayers,
    confirmedRoleIds: state.confirmedRoleIds.filter((id) => id !== targetId),
    stepAckPlayerIds: state.stepAckPlayerIds.filter((id) => id !== targetId),
    night: nextNight,
    systemNotice: {
      id: Date.now(),
      message: `${target.name} foi excluído da sala pelo anfitrião.`,
    },
    updatedAt: Date.now(),
  };

  if (state.phase === 'LOBBY' || state.phase === 'GAME_OVER') {
    return nextState;
  }

  nextState = evaluateMidGameWinAndDetective(nextState, 'killer_removed');
  if (nextState.phase === 'GAME_OVER') {
    return nextState;
  }

  return tryAdvanceCurrentPhase(nextState);
}

export function forceAdvanceCurrentStep(state: HostGameState, hostId: string): HostGameState {
  if (state.phase === 'LOBBY' || state.phase === 'GAME_OVER') return state;

  // Dawn reveal and accusation are informational steps: players only tap "continue".
  // Force-advancing them must never eliminate survivors who haven't tapped yet.
  if (state.phase === 'DAWN_REVEAL' || state.phase === 'DETECTIVE_ACCUSATION') {
    const advancedState: HostGameState = {
      ...state,
      stepAckPlayerIds: [],
      systemNotice: {
        id: Date.now(),
        message: 'O anfitrião avançou a etapa.',
      },
      updatedAt: Date.now(),
    };
    return state.phase === 'DAWN_REVEAL'
      ? resolveDawnIntoAccusationOrEnd(advancedState)
      : startNextNightRound(advancedState);
  }

  // Ensure the host doesn't accidentally eliminate themselves when pressing force-advance
  const hostPlayer = state.players.find((p) => p.id === hostId);
  const isHostActiveChooser =
    hostPlayer?.alive &&
    ((state.phase === 'NIGHT_KILLER' && hostPlayer.role === 'killer') ||
      (state.phase === 'NIGHT_DOCTOR' && hostPlayer.role === 'doctor') ||
      (state.phase === 'NIGHT_DETECTIVE' && hostPlayer.role === 'detective'));

  // If the host IS the active chooser and hasn't submitted their target yet, do not force advance
  if (isHostActiveChooser && !state.stepAckPlayerIds.includes(hostId)) {
    return state;
  }

  let inactiveIds: string[] = [];
  if (state.phase === 'ROLE_REVEAL') {
    const confirmed = state.confirmedRoleIds.includes(hostId)
      ? state.confirmedRoleIds
      : [...state.confirmedRoleIds, hostId];
    inactiveIds = state.players
      .filter((p) => p.alive && !confirmed.includes(p.id))
      .map((p) => p.id);
  } else {
    const acked =
      hostPlayer?.alive && !state.stepAckPlayerIds.includes(hostId)
        ? [...state.stepAckPlayerIds, hostId]
        : state.stepAckPlayerIds;
    inactiveIds = state.players
      .filter((p) => p.alive && !acked.includes(p.id))
      .map((p) => p.id);
  }

  const inactiveNames = state.players
    .filter((p) => inactiveIds.includes(p.id))
    .map((p) => p.name);

  const updatedPlayers = state.players.map((p) =>
    inactiveIds.includes(p.id) ? { ...p, alive: false } : p
  );

  const noticeText =
    inactiveNames.length > 0
      ? `${inactiveNames.join(', ')} ${
          inactiveNames.length === 1 ? 'não agiu a tempo e foi excluído' : 'não agiram a tempo e foram excluídos'
        } da rodada.`
      : 'O anfitrião avançou a etapa.';

  let nextState: HostGameState = {
    ...state,
    players: updatedPlayers,
    systemNotice: {
      id: Date.now(),
      message: noticeText,
    },
    updatedAt: Date.now(),
  };

  nextState = evaluateMidGameWinAndDetective(nextState, 'killer_inactive');
  if (nextState.phase === 'GAME_OVER') {
    return nextState;
  }

  // Advance cleanly to the next phase regardless of whether an inactive active-role had chosen
  if (nextState.phase === 'ROLE_REVEAL') {
    return {
      ...nextState,
      phase: 'NIGHT_KILLER',
      stepAckPlayerIds: [],
      updatedAt: Date.now(),
    };
  }
  if (nextState.phase === 'NIGHT_KILLER') {
    return {
      ...nextState,
      phase: 'NIGHT_DOCTOR',
      stepAckPlayerIds: [],
      updatedAt: Date.now(),
    };
  }
  if (nextState.phase === 'NIGHT_DOCTOR') {
    return {
      ...nextState,
      phase: 'NIGHT_DETECTIVE',
      stepAckPlayerIds: [],
      updatedAt: Date.now(),
    };
  }
  if (nextState.phase === 'NIGHT_DETECTIVE') {
    return resolveNightIntoDawn(nextState);
  }

  return nextState;
}

export function buildClientView(state: HostGameState, targetPlayerId: string): ClientGameView {
  const me = state.players.find((p) => p.id === targetPlayerId);
  const myRole = me?.role ?? null;
  const myAlive = me?.alive ?? false;
  const isHost = me?.isHost ?? false;

  const isGameOver = state.phase === 'GAME_OVER';
  const publicPlayers = state.players.map((p) => ({
    id: p.id,
    name: p.name,
    avatarId: p.avatarId,
    isHost: p.isHost,
    connected: p.connected,
    alive: p.alive,
    role: isGameOver ? p.role : null,
  }));

  const alivePlayers = state.players.filter((p) => p.alive);

  let canSelectTarget = false;
  let eligibleTargetIds: string[] = [];

  if (myAlive) {
    if (state.phase === 'NIGHT_KILLER' && myRole === 'killer') {
      canSelectTarget = true;
      eligibleTargetIds = alivePlayers.filter((p) => p.id !== targetPlayerId).map((p) => p.id);
    } else if (state.phase === 'NIGHT_DOCTOR' && myRole === 'doctor') {
      canSelectTarget = true;
      eligibleTargetIds = alivePlayers.map((p) => p.id); // Doctor can save themselves too
    } else if (state.phase === 'NIGHT_DETECTIVE' && myRole === 'detective') {
      canSelectTarget = true;
      eligibleTargetIds = alivePlayers.filter((p) => p.id !== targetPlayerId).map((p) => p.id);
    }
  }

  let hasActedThisStep = false;
  let readyCount = 0;
  let totalRequiredCount = 0;

  if (state.phase === 'ROLE_REVEAL') {
    hasActedThisStep = state.confirmedRoleIds.includes(targetPlayerId);
    readyCount = alivePlayers.filter((p) => state.confirmedRoleIds.includes(p.id)).length;
    totalRequiredCount = alivePlayers.length;
  } else if (
    state.phase === 'NIGHT_KILLER' ||
    state.phase === 'NIGHT_DOCTOR' ||
    state.phase === 'NIGHT_DETECTIVE' ||
    state.phase === 'DAWN_REVEAL' ||
    state.phase === 'DETECTIVE_ACCUSATION'
  ) {
    hasActedThisStep = state.stepAckPlayerIds.includes(targetPlayerId);
    readyCount = alivePlayers.filter((p) => state.stepAckPlayerIds.includes(p.id)).length;
    totalRequiredCount = alivePlayers.length;
  }

  return {
    pin: state.pin,
    phase: state.phase,
    roundNumber: state.roundNumber,
    myId: targetPlayerId,
    myRole,
    myAlive,
    isHost,
    players: publicPlayers,
    aliveCount: alivePlayers.length,
    hasActedThisStep,
    canSelectTarget,
    eligibleTargetIds,
    readyCount,
    totalRequiredCount,
    dawnSummary: state.dawnSummary,
    accusationPublic: state.accusationResult
      ? {
          suspectId: state.accusationResult.suspectId,
          hitKiller: state.accusationResult.hitKiller,
          promotedToDetective: state.accusationResult.promotedDetectiveId === targetPlayerId,
          killerWinReason: state.accusationResult.killerWinReason,
          cityWinReason: state.accusationResult.cityWinReason,
        }
      : null,
    promotedToDetectiveNotice: state.pendingDetectivePromotionId === targetPlayerId,
    systemNotice: state.systemNotice,
    winner: state.winner,
  };
}

export function getPhaseDisplayTitle(phase: GamePhase): string {
  switch (phase) {
    case 'LOBBY':
      return 'Sala de Espera';
    case 'ROLE_REVEAL':
      return 'Sorteio de Papéis';
    case 'NIGHT_KILLER':
    case 'NIGHT_DOCTOR':
    case 'NIGHT_DETECTIVE':
      return 'Cidade Dorme';
    case 'DAWN_REVEAL':
      return 'Amanhecer';
    case 'DETECTIVE_ACCUSATION':
      return 'Acusação';
    case 'GAME_OVER':
      return 'Fim de Jogo';
  }
}
