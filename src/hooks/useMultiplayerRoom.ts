import { useCallback, useEffect, useRef, useState } from 'react';
import Peer, { DataConnection } from 'peerjs';
import type {
  ClientActionPayload,
  ClientGameView,
  ClientToHostMessage,
  HostGameState,
  HostToClientMessage,
  StoredSession,
} from '../types/game';
import {
  buildClientView,
  canAdvanceNightPhase,
  createInitialHostState,
  excludePlayerFromGame,
  forceAdvanceCurrentStep,
  generateRoomPin,
  peerIdForPin,
  resolveDawnIntoAccusationOrEnd,
  resolveNightIntoDawn,
  startGameWithRoles,
  startNextNightRound,
  tryAdvanceCurrentPhase,
} from '../utils/gameLogic';

const SESSION_KEY = 'cdd_session_v1';
const HOST_STATE_PREFIX = 'cdd_host_state_v1_';

function loadStoredSession(): StoredSession | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as StoredSession) : null;
  } catch {
    return null;
  }
}

function saveStoredSession(session: StoredSession | null) {
  try {
    if (!session) {
      sessionStorage.removeItem(SESSION_KEY);
    } else {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore storage errors
  }
}

function loadHostSnapshot(pin: string): HostGameState | null {
  try {
    const raw = sessionStorage.getItem(HOST_STATE_PREFIX + pin);
    return raw ? (JSON.parse(raw) as HostGameState) : null;
  } catch {
    return null;
  }
}

function saveHostSnapshot(state: HostGameState | null) {
  if (!state) return;
  try {
    sessionStorage.setItem(HOST_STATE_PREFIX + state.pin, JSON.stringify(state));
  } catch {
    // Ignore storage errors
  }
}

function clearHostSnapshot(pin: string) {
  try {
    sessionStorage.removeItem(HOST_STATE_PREFIX + pin);
  } catch {
    // Ignore
  }
}

function createPlayerId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'p_' + Math.random().toString(36).slice(2, 11) + Date.now().toString(36);
}

export type ConnectionStatus = 'idle' | 'connecting' | 'connected' | 'reconnecting' | 'error';

export function useMultiplayerRoom() {
  const [view, setView] = useState<ClientGameView | null>(null);
  const [status, setStatus] = useState<ConnectionStatus>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedSession, setSavedSession] = useState<StoredSession | null>(() => loadStoredSession());

  const peerRef = useRef<Peer | null>(null);
  const hostStateRef = useRef<HostGameState | null>(null);
  const hostConnsRef = useRef<Map<string, DataConnection>>(new Map()); // playerId -> DataConnection
  const clientConnRef = useRef<DataConnection | null>(null);
  const sessionRef = useRef<StoredSession | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const intentionalCloseRef = useRef(false);

  const cleanupPeer = useCallback(() => {
    intentionalCloseRef.current = true;
    if (reconnectTimerRef.current !== null) {
      window.clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
    hostConnsRef.current.forEach((conn) => {
      try {
        conn.close();
      } catch {
        // Ignore
      }
    });
    hostConnsRef.current.clear();

    if (clientConnRef.current) {
      try {
        clientConnRef.current.close();
      } catch {
        // Ignore
      }
      clientConnRef.current = null;
    }

    if (peerRef.current) {
      try {
        peerRef.current.destroy();
      } catch {
        // Ignore
      }
      peerRef.current = null;
    }
  }, []);

  const broadcastHostState = useCallback((nextState: HostGameState) => {
    hostStateRef.current = nextState;
    saveHostSnapshot(nextState);

    const hostSession = sessionRef.current;
    if (hostSession) {
      setView(buildClientView(nextState, hostSession.playerId));
    }

    hostConnsRef.current.forEach((conn, playerId) => {
      if (conn.open) {
        const msg: HostToClientMessage = {
          type: 'STATE_SYNC',
          state: buildClientView(nextState, playerId),
        };
        try {
          conn.send(msg);
        } catch {
          // Ignore send failures on stale sockets
        }
      }
    });
  }, []);

  const processHostMessage = useCallback(
    (msg: ClientToHostMessage, conn?: DataConnection) => {
      const current = hostStateRef.current;
      if (!current) return;

      if (msg.type === 'PING') {
        if (conn?.open) {
          conn.send({ type: 'PONG' } satisfies HostToClientMessage);
        }
        return;
      }

      if (msg.type === 'JOIN_ROOM') {
        const existingIdx = current.players.findIndex((p) => p.id === msg.playerId);

        if (existingIdx === -1 && current.phase !== 'LOBBY') {
          if (conn?.open) {
            conn.send({
              type: 'JOIN_ERROR',
              reason: 'A partida já começou nesta sala. Aguarde a próxima rodada.',
            } satisfies HostToClientMessage);
          }
          return;
        }

        let updatedPlayers = [...current.players];
        if (existingIdx >= 0) {
          // Reconnecting player (e.g. after page refresh)
          updatedPlayers[existingIdx] = {
            ...updatedPlayers[existingIdx],
            connected: true,
          };
        } else {
          // New player joining in LOBBY
          const cleanName = msg.name.trim().slice(0, 18) || 'Jogador';
          const normalizedName = cleanName.toLocaleLowerCase('pt-BR');
          const duplicateName = current.players.some(
            (p) => p.name.trim().toLocaleLowerCase('pt-BR') === normalizedName
          );

          if (duplicateName) {
            if (conn?.open) {
              conn.send({
                type: 'JOIN_ERROR',
                reason: `Já existe um jogador chamado "${cleanName}" nesta sala. Escolha outro nome.`,
              } satisfies HostToClientMessage);
            }
            return;
          }

          updatedPlayers.push({
            id: msg.playerId,
            name: cleanName,
            avatarId: msg.avatarId,
            isHost: false,
            connected: true,
            alive: true,
            role: null,
          });
        }

        if (conn) {
          hostConnsRef.current.set(msg.playerId, conn);
        }

        broadcastHostState({
          ...current,
          players: updatedPlayers,
          updatedAt: Date.now(),
        });
        return;
      }

      if (msg.type === 'CONFIRM_ROLE_READ') {
        if (current.phase !== 'ROLE_REVEAL') return;
        const actor = current.players.find((p) => p.id === msg.playerId);
        if (!actor || !actor.alive) return;
        if (current.confirmedRoleIds.includes(msg.playerId)) return;

        const nextConfirmed = [...current.confirmedRoleIds, msg.playerId];
        const nextState = tryAdvanceCurrentPhase({
          ...current,
          confirmedRoleIds: nextConfirmed,
          updatedAt: Date.now(),
        });

        broadcastHostState(nextState);
        return;
      }

      if (msg.type === 'SUBMIT_NIGHT_ACTION') {
        if (current.phase !== msg.phase) return;
        const actor = current.players.find((p) => p.id === msg.playerId);
        if (!actor || !actor.alive) return;

        let nextNight = { ...current.night };

        if (msg.phase === 'NIGHT_KILLER' && actor.role === 'killer') {
          if (!msg.targetId) return;
          const target = current.players.find((p) => p.id === msg.targetId);
          if (!target || !target.alive || target.id === actor.id) return;
          nextNight.killerTargetId = msg.targetId;
        } else if (msg.phase === 'NIGHT_DOCTOR' && actor.role === 'doctor') {
          if (!msg.targetId) return;
          const target = current.players.find((p) => p.id === msg.targetId);
          if (!target || !target.alive) return;
          nextNight.doctorTargetId = msg.targetId;
        } else if (msg.phase === 'NIGHT_DETECTIVE' && actor.role === 'detective') {
          if (!msg.targetId) return;
          const target = current.players.find((p) => p.id === msg.targetId);
          if (!target || !target.alive || target.id === actor.id) return;
          nextNight.detectiveTargetId = msg.targetId;
        }

        const nextAcks = current.stepAckPlayerIds.includes(msg.playerId)
          ? current.stepAckPlayerIds
          : [...current.stepAckPlayerIds, msg.playerId];

        let nextState: HostGameState = {
          ...current,
          night: nextNight,
          stepAckPlayerIds: nextAcks,
          updatedAt: Date.now(),
        };

        if (canAdvanceNightPhase(nextState)) {
          if (nextState.phase === 'NIGHT_KILLER') {
            nextState = {
              ...nextState,
              phase: 'NIGHT_DOCTOR',
              stepAckPlayerIds: [],
              updatedAt: Date.now(),
            };
          } else if (nextState.phase === 'NIGHT_DOCTOR') {
            nextState = {
              ...nextState,
              phase: 'NIGHT_DETECTIVE',
              stepAckPlayerIds: [],
              updatedAt: Date.now(),
            };
          } else if (nextState.phase === 'NIGHT_DETECTIVE') {
            nextState = resolveNightIntoDawn(nextState);
          }
        }

        broadcastHostState(nextState);
        return;
      }

      if (msg.type === 'CONFIRM_DAWN') {
        if (current.phase !== 'DAWN_REVEAL') return;
        const actor = current.players.find((p) => p.id === msg.playerId);
        if (!actor || !actor.alive) return;

        const nextAcks = current.stepAckPlayerIds.includes(msg.playerId)
          ? current.stepAckPlayerIds
          : [...current.stepAckPlayerIds, msg.playerId];

        let nextState: HostGameState = {
          ...current,
          stepAckPlayerIds: nextAcks,
          updatedAt: Date.now(),
        };

        const alivePlayers = nextState.players.filter((p) => p.alive);
        if (alivePlayers.every((p) => nextAcks.includes(p.id))) {
          nextState = resolveDawnIntoAccusationOrEnd(nextState);
        }

        broadcastHostState(nextState);
        return;
      }

      if (msg.type === 'CONFIRM_ACCUSATION') {
        if (current.phase !== 'DETECTIVE_ACCUSATION') return;
        const actor = current.players.find((p) => p.id === msg.playerId);
        if (!actor || !actor.alive) return;

        const nextAcks = current.stepAckPlayerIds.includes(msg.playerId)
          ? current.stepAckPlayerIds
          : [...current.stepAckPlayerIds, msg.playerId];

        let nextState: HostGameState = {
          ...current,
          stepAckPlayerIds: nextAcks,
          updatedAt: Date.now(),
        };

        const alivePlayers = nextState.players.filter((p) => p.alive);
        if (alivePlayers.every((p) => nextAcks.includes(p.id))) {
          nextState = startNextNightRound(nextState);
        }

        broadcastHostState(nextState);
      }
    },
    [broadcastHostState]
  );

  const bootAsHost = useCallback(
    (session: StoredSession, restoredState: HostGameState | null) => {
      cleanupPeer();
      intentionalCloseRef.current = false;
      sessionRef.current = session;
      saveStoredSession(session);
      setSavedSession(session);
      setErrorMsg(null);
      setStatus('connecting');

      const initial =
        restoredState ??
        createInitialHostState(session.pin, {
          id: session.playerId,
          name: session.name,
          avatarId: session.avatarId,
        });

      hostStateRef.current = initial;
      saveHostSnapshot(initial);
      setView(buildClientView(initial, session.playerId));

      const peer = new Peer(peerIdForPin(session.pin));
      peerRef.current = peer;

      peer.on('open', () => {
        setStatus('connected');
        setErrorMsg(null);
      });

      peer.on('connection', (conn) => {
        let boundPlayerId: string | null = null;

        conn.on('data', (raw) => {
          const msg = raw as ClientToHostMessage;
          if (!msg || typeof msg !== 'object') return;
          if (msg.type === 'JOIN_ROOM') {
            boundPlayerId = msg.playerId;
          }
          processHostMessage(msg, conn);
        });

        conn.on('close', () => {
          if (boundPlayerId && hostStateRef.current) {
            // Only mark disconnected if this conn is still the latest conn for that player
            const latestConn = hostConnsRef.current.get(boundPlayerId);
            if (latestConn === conn) {
              hostConnsRef.current.delete(boundPlayerId);
              const updated = {
                ...hostStateRef.current,
                players: hostStateRef.current.players.map((p) =>
                  p.id === boundPlayerId ? { ...p, connected: false } : p
                ),
                updatedAt: Date.now(),
              };
              broadcastHostState(updated);
            }
          }
        });
      });

      peer.on('disconnected', () => {
        if (!intentionalCloseRef.current) {
          setStatus('reconnecting');
          try {
            peer.reconnect();
          } catch {
            // Will retry via error handler if needed
          }
        }
      });

      peer.on('error', (err: Error & { type?: string }) => {
        if (err.type === 'unavailable-id') {
          // If creating a fresh room collided, regenerate PIN; if restoring, retry shortly
          if (!restoredState) {
            const newPin = generateRoomPin();
            const updatedSession: StoredSession = { ...session, pin: newPin };
            bootAsHost(updatedSession, null);
          } else {
            setStatus('reconnecting');
            reconnectTimerRef.current = window.setTimeout(() => {
              if (!intentionalCloseRef.current) {
                bootAsHost(session, hostStateRef.current ?? restoredState);
              }
            }, 1800);
          }
          return;
        }
        setErrorMsg('Oscilação de rede ao hospedar a sala. Tentando reconectar...');
        setStatus('reconnecting');
      });
    },
    [broadcastHostState, cleanupPeer, processHostMessage]
  );

  const bootAsClient = useCallback(
    (session: StoredSession) => {
      cleanupPeer();
      intentionalCloseRef.current = false;
      sessionRef.current = session;
      saveStoredSession(session);
      setSavedSession(session);
      setErrorMsg(null);
      setStatus('connecting');

      const peer = new Peer();
      peerRef.current = peer;

      const connectToHost = () => {
        if (intentionalCloseRef.current || !peerRef.current || peerRef.current.destroyed) return;
        const conn = peer.connect(peerIdForPin(session.pin), { reliable: true });
        clientConnRef.current = conn;

        const openTimeout = window.setTimeout(() => {
          if (!conn.open && !intentionalCloseRef.current) {
            setStatus('reconnecting');
            try {
              conn.close();
            } catch {
              // Ignore
            }
            reconnectTimerRef.current = window.setTimeout(connectToHost, 2000);
          }
        }, 5500);

        conn.on('open', () => {
          window.clearTimeout(openTimeout);
          setStatus('connected');
          setErrorMsg(null);
          const joinMsg: ClientToHostMessage = {
            type: 'JOIN_ROOM',
            playerId: session.playerId,
            name: session.name,
            avatarId: session.avatarId,
          };
          conn.send(joinMsg);
        });

        conn.on('data', (raw) => {
          const msg = raw as HostToClientMessage;
          if (!msg || typeof msg !== 'object') return;
          if (msg.type === 'STATE_SYNC') {
            setView(msg.state);
            setStatus('connected');
            setErrorMsg(null);
          } else if (msg.type === 'JOIN_ERROR') {
            setErrorMsg(msg.reason);
            setStatus('error');
            saveStoredSession(null);
            setSavedSession(null);
            cleanupPeer();
          } else if (msg.type === 'KICKED') {
            setErrorMsg(msg.reason);
            setStatus('idle');
            setView(null);
            saveStoredSession(null);
            setSavedSession(null);
            cleanupPeer();
          }
        });

        conn.on('close', () => {
          window.clearTimeout(openTimeout);
          if (!intentionalCloseRef.current) {
            setStatus('reconnecting');
            reconnectTimerRef.current = window.setTimeout(connectToHost, 1800);
          }
        });

        conn.on('error', () => {
          window.clearTimeout(openTimeout);
          if (!intentionalCloseRef.current) {
            setStatus('reconnecting');
          }
        });
      };

      peer.on('open', () => {
        connectToHost();
      });

      peer.on('disconnected', () => {
        if (!intentionalCloseRef.current) {
          setStatus('reconnecting');
          try {
            peer.reconnect();
          } catch {
            // Ignore
          }
        }
      });

      peer.on('error', (err: Error & { type?: string }) => {
        if (intentionalCloseRef.current) return;
        if (err.type === 'peer-unavailable') {
          setErrorMsg(
            `Sala ${session.pin} não encontrada ou o anfitrião ainda está reconectando.`
          );
          setStatus('reconnecting');
          reconnectTimerRef.current = window.setTimeout(connectToHost, 2500);
        } else {
          setStatus('reconnecting');
          reconnectTimerRef.current = window.setTimeout(connectToHost, 2500);
        }
      });
    },
    [cleanupPeer]
  );

  // Auto-reconnect on page refresh if sessionStorage holds an active session
  useEffect(() => {
    const existing = loadStoredSession();
    if (existing) {
      if (existing.isHost) {
        const snapshot = loadHostSnapshot(existing.pin);
        bootAsHost(existing, snapshot);
      } else {
        bootAsClient(existing);
      }
    }
    return () => {
      cleanupPeer();
    };
  }, [bootAsClient, bootAsHost, cleanupPeer]);

  // Mobile wake-up / visibility recovery
  useEffect(() => {
    const handleResume = () => {
      if (document.visibilityState !== 'visible') return;
      const session = sessionRef.current;
      if (!session) return;

      if (session.isHost) {
        const peer = peerRef.current;
        if (peer && peer.disconnected && !peer.destroyed) {
          try {
            peer.reconnect();
          } catch {
            // Ignore
          }
        }
      } else {
        const conn = clientConnRef.current;
        if (!conn || !conn.open) {
          bootAsClient(session);
        } else {
          try {
            conn.send({ type: 'PING', playerId: session.playerId } satisfies ClientToHostMessage);
          } catch {
            bootAsClient(session);
          }
        }
      }
    };

    window.addEventListener('visibilitychange', handleResume);
    window.addEventListener('focus', handleResume);
    window.addEventListener('online', handleResume);
    return () => {
      window.removeEventListener('visibilitychange', handleResume);
      window.removeEventListener('focus', handleResume);
      window.removeEventListener('online', handleResume);
    };
  }, [bootAsClient]);

  const createRoom = useCallback(
    (name: string, avatarId: string) => {
      const pin = generateRoomPin();
      const session: StoredSession = {
        pin,
        playerId: createPlayerId(),
        name: name.trim().slice(0, 18) || 'Anfitrião',
        avatarId,
        isHost: true,
      };
      bootAsHost(session, null);
    },
    [bootAsHost]
  );

  const joinRoom = useCallback(
    (rawPin: string, name: string, avatarId: string) => {
      const pin = rawPin.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
      if (pin.length !== 4) {
        setErrorMsg('Digite o código PIN de 4 caracteres da sala.');
        return;
      }
      const existing = loadStoredSession();
      const reusePlayerId =
        existing && existing.pin === pin && !existing.isHost ? existing.playerId : createPlayerId();

      const session: StoredSession = {
        pin,
        playerId: reusePlayerId,
        name: name.trim().slice(0, 18) || 'Jogador',
        avatarId,
        isHost: false,
      };
      bootAsClient(session);
    },
    [bootAsClient]
  );

  const leaveRoom = useCallback(() => {
    const currentPin = sessionRef.current?.pin;
    if (currentPin && sessionRef.current?.isHost) {
      clearHostSnapshot(currentPin);
    }
    cleanupPeer();
    sessionRef.current = null;
    hostStateRef.current = null;
    saveStoredSession(null);
    setSavedSession(null);
    setView(null);
    setStatus('idle');
    setErrorMsg(null);
  }, [cleanupPeer]);

  const sendAction = useCallback(
    (msg: ClientActionPayload) => {
      const session = sessionRef.current;
      if (!session) return;
      const fullMsg = { ...msg, playerId: session.playerId } as ClientToHostMessage;

      if (session.isHost) {
        processHostMessage(fullMsg);
      } else if (clientConnRef.current?.open) {
        clientConnRef.current.send(fullMsg);
      }
    },
    [processHostMessage]
  );

  // Host-only controls
  const startGame = useCallback(() => {
    const current = hostStateRef.current;
    if (!current || !sessionRef.current?.isHost) return;
    if (current.players.length < 4) return;
    broadcastHostState(startGameWithRoles(current));
  }, [broadcastHostState]);

  const playAgain = useCallback(() => {
    const current = hostStateRef.current;
    if (!current || !sessionRef.current?.isHost) return;
    if (current.players.length < 4) return;
    broadcastHostState(startGameWithRoles(current));
  }, [broadcastHostState]);

  const returnToLobby = useCallback(() => {
    const current = hostStateRef.current;
    if (!current || !sessionRef.current?.isHost) return;
    broadcastHostState({
      ...current,
      phase: 'LOBBY',
      roundNumber: 0,
      players: current.players.map((p) => ({ ...p, alive: true, role: null })),
      confirmedRoleIds: [],
      stepAckPlayerIds: [],
      night: { killerTargetId: null, doctorTargetId: null, detectiveTargetId: null },
      dawnSummary: null,
      accusationResult: null,
      winner: null,
      pendingDetectivePromotionId: null,
      systemNotice: null,
      updatedAt: Date.now(),
    });
  }, [broadcastHostState]);

  const excludePlayer = useCallback(
    (targetId: string) => {
      const current = hostStateRef.current;
      if (!current || !sessionRef.current?.isHost) return;
      if (targetId === sessionRef.current.playerId) return;

      const conn = hostConnsRef.current.get(targetId);
      if (conn?.open) {
        try {
          conn.send({
            type: 'KICKED',
            reason: 'Você foi excluído da sala pelo anfitrião.',
          } satisfies HostToClientMessage);
          conn.close();
        } catch {
          // Ignore
        }
      }
      hostConnsRef.current.delete(targetId);

      broadcastHostState(excludePlayerFromGame(current, targetId));
    },
    [broadcastHostState]
  );

  const forceAdvancePhase = useCallback(() => {
    const current = hostStateRef.current;
    if (!current || !sessionRef.current?.isHost) return;
    broadcastHostState(forceAdvanceCurrentStep(current, sessionRef.current.playerId));
  }, [broadcastHostState]);

  return {
    view,
    status,
    errorMsg,
    savedSession,
    createRoom,
    joinRoom,
    leaveRoom,
    sendAction,
    startGame,
    playAgain,
    returnToLobby,
    excludePlayer,
    forceAdvancePhase,
    clearError: () => setErrorMsg(null),
  };
}
