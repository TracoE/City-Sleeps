export type Role = 'killer' | 'doctor' | 'detective' | 'victim';

export type GamePhase =
  | 'LOBBY'
  | 'ROLE_REVEAL'
  | 'NIGHT_KILLER'
  | 'NIGHT_DOCTOR'
  | 'NIGHT_DETECTIVE'
  | 'DAWN_REVEAL'
  | 'DETECTIVE_ACCUSATION'
  | 'GAME_OVER';

export type WinnerSide = 'city' | 'killer';

export interface PlayerRecord {
  id: string;
  name: string;
  avatarId: string;
  isHost: boolean;
  connected: boolean;
  alive: boolean;
  role: Role | null;
}

export interface PublicPlayer {
  id: string;
  name: string;
  avatarId: string;
  isHost: boolean;
  connected: boolean;
  alive: boolean;
  role: Role | null; // Strictly null until GAME_OVER (except own role sent separately)
}

export interface NightActions {
  killerTargetId: string | null;
  doctorTargetId: string | null;
  detectiveTargetId: string | null;
}

export interface DawnSummary {
  attackedPlayerId: string | null;
  savedPlayerId: string | null;
  doctorWasAlive: boolean;
  wasSaved: boolean;
  eliminatedPlayerId: string | null;
  detectiveDiedTonight: boolean;
}

export interface AccusationResult {
  suspectId: string | null;
  hitKiller: boolean;
  promotedDetectiveId: string | null;
  killerWinReason?: 'two_left' | 'no_victims_for_detective';
  cityWinReason?: 'detective_hit' | 'killer_removed' | 'killer_inactive';
}

export interface SystemNotice {
  id: number;
  message: string;
}

export interface HostGameState {
  pin: string;
  phase: GamePhase;
  roundNumber: number;
  players: PlayerRecord[];
  confirmedRoleIds: string[];
  stepAckPlayerIds: string[];
  night: NightActions;
  dawnSummary: DawnSummary | null;
  accusationResult: AccusationResult | null;
  winner: WinnerSide | null;
  pendingDetectivePromotionId: string | null;
  systemNotice: SystemNotice | null;
  updatedAt: number;
}

export interface ClientGameView {
  pin: string;
  phase: GamePhase;
  roundNumber: number;
  myId: string;
  myRole: Role | null;
  myAlive: boolean;
  isHost: boolean;
  players: PublicPlayer[];
  aliveCount: number;
  hasActedThisStep: boolean;
  canSelectTarget: boolean;
  eligibleTargetIds: string[];
  readyCount: number;
  totalRequiredCount: number;
  dawnSummary: DawnSummary | null;
  accusationPublic: {
    suspectId: string | null;
    hitKiller: boolean;
    promotedToDetective: boolean; // Strictly private: true ONLY for the newly promoted detective
    killerWinReason?: 'two_left' | 'no_victims_for_detective';
    cityWinReason?: 'detective_hit' | 'killer_removed' | 'killer_inactive';
  } | null;
  promotedToDetectiveNotice: boolean;
  systemNotice: SystemNotice | null;
  winner: WinnerSide | null;
}

export type ClientToHostMessage =
  | {
      type: 'JOIN_ROOM';
      playerId: string;
      name: string;
      avatarId: string;
    }
  | {
      type: 'CONFIRM_ROLE_READ';
      playerId: string;
    }
  | {
      type: 'SUBMIT_NIGHT_ACTION';
      playerId: string;
      phase: 'NIGHT_KILLER' | 'NIGHT_DOCTOR' | 'NIGHT_DETECTIVE';
      targetId?: string;
    }
  | {
      type: 'CONFIRM_DAWN';
      playerId: string;
    }
  | {
      type: 'CONFIRM_ACCUSATION';
      playerId: string;
    }
  | {
      type: 'PING';
      playerId: string;
    };

export type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
export type ClientActionPayload = DistributiveOmit<ClientToHostMessage, 'playerId'>;

export type HostToClientMessage =
  | {
      type: 'STATE_SYNC';
      state: ClientGameView;
    }
  | {
      type: 'JOIN_ERROR';
      reason: string;
    }
  | {
      type: 'KICKED';
      reason: string;
    }
  | {
      type: 'PONG';
    };

export interface StoredSession {
  pin: string;
  playerId: string;
  name: string;
  avatarId: string;
  isHost: boolean;
}
