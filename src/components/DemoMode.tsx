import React, { useMemo, useState } from 'react';
import { ArrowRight, EyeOff, LogOut, Smartphone } from 'lucide-react';
import type { HostGameState, Role } from '../types/game';
import { AvatarGraphic } from '../data/avatars';
import {
  advanceNightPhaseIfReady,
  applyConfirmAccusation,
  applyConfirmDawn,
  applyConfirmRoleRead,
  applySubmitNightAction,
  buildClientView,
  createInitialHostState,
  getPhaseDisplayTitle,
  hasNightActionForRole,
  isNightPhase,
  startGameWithRoles,
} from '../utils/gameLogic';
import { soundFx } from '../utils/sound';
import { AccusationAndEndView } from './AccusationAndEndView';
import { DawnRevealView } from './DawnRevealView';
import { NightPhaseView } from './NightPhaseView';
import { RoleRevealView } from './RoleRevealView';

interface DemoPlayer {
  id: string;
  name: string;
  avatarId: string;
}

const DEMO_PLAYERS: DemoPlayer[] = [
  { id: 'demo-1', name: 'Anfitrião', avatarId: 'detective_hat' },
  { id: 'demo-2', name: 'Ana', avatarId: 'rose' },
  { id: 'demo-3', name: 'Beto', avatarId: 'tophat' },
  { id: 'demo-4', name: 'Carla', avatarId: 'cat' },
  { id: 'demo-5', name: 'Davi', avatarId: 'raven' },
];

function createDemoGame(): HostGameState {
  const base = createInitialHostState('DEMO', {
    id: DEMO_PLAYERS[0].id,
    name: DEMO_PLAYERS[0].name,
    avatarId: DEMO_PLAYERS[0].avatarId,
  });

  const withAllPlayers: HostGameState = {
    ...base,
    players: DEMO_PLAYERS.map((p, index) => ({
      id: p.id,
      name: p.name,
      avatarId: p.avatarId,
      isHost: index === 0,
      connected: true,
      alive: true,
      role: null,
    })),
  };

  return startGameWithRoles(withAllPlayers);
}

interface NextActor {
  playerId: string;
  actionLabel: string;
}

const NIGHT_ACTION_PROMPTS: Array<{ role: Role; actionLabel: string }> = [
  { role: 'killer', actionLabel: 'Escolha a vítima desta noite' },
  { role: 'doctor', actionLabel: 'Escolha quem você quer salvar nesta noite' },
  { role: 'detective', actionLabel: 'Aponte um suspeito para investigar' },
];

/**
 * Derives who must act next in the single-device demo from the authoritative
 * host state. Because every phase transition happens inside the shared pure
 * reducers, this always matches the real online game flow.
 */
function getNextActor(state: HostGameState): NextActor | null {
  const alivePlayers = state.players.filter((p) => p.alive);

  if (state.phase === 'ROLE_REVEAL') {
    const next = state.players.find(
      (p) => p.alive && !state.confirmedRoleIds.includes(p.id)
    );
    return next
      ? {
          playerId: next.id,
          actionLabel: 'Toque para ver seu papel secreto e confirmar a leitura',
        }
      : null;
  }

  if (isNightPhase(state.phase)) {
    // Killer, doctor and detective act during the same night in any order.
    // Victims (and roles that already acted) sleep until dawn.
    for (const { role, actionLabel } of NIGHT_ACTION_PROMPTS) {
      if (hasNightActionForRole(state, role)) continue;
      const actor = alivePlayers.find((p) => p.role === role);
      if (actor) return { playerId: actor.id, actionLabel };
    }
    return null;
  }

  if (state.phase === 'DAWN_REVEAL') {
    const next = alivePlayers.find((p) => !state.stepAckPlayerIds.includes(p.id));
    return next
      ? {
          playerId: next.id,
          actionLabel: 'Veja o que aconteceu na noite e confirme que está informado',
        }
      : null;
  }

  if (state.phase === 'DETECTIVE_ACCUSATION') {
    const next = alivePlayers.find((p) => !state.stepAckPlayerIds.includes(p.id));
    return next
      ? {
          playerId: next.id,
          actionLabel: 'Veja o resultado da acusação e confirme para continuar',
        }
      : null;
  }

  return null;
}

interface DemoModeProps {
  onExit: () => void;
}

export const DemoMode: React.FC<DemoModeProps> = ({ onExit }) => {
  const [game, setGame] = useState<HostGameState | null>(null);
  const [readyPlayerId, setReadyPlayerId] = useState<string | null>(null);

  const act = (updater: (state: HostGameState) => HostGameState) => {
    setGame((prev) => (prev ? updater(prev) : prev));
    // Every action ends the current player's turn, so the next actor always
    // goes through a handoff screen before seeing anything.
    setReadyPlayerId(null);
  };

  const nextActor = useMemo(() => (game ? getNextActor(game) : null), [game]);

  const actor = useMemo(() => {
    if (!game || !nextActor) return null;
    const player = game.players.find((p) => p.id === nextActor.playerId);
    if (!player) return null;
    return { ...nextActor, player };
  }, [game, nextActor]);

  const header = (
    <header className="sticky top-0 z-40 h-14 bg-[#0B0D12]/95 backdrop-blur border-b border-white/10 px-4 flex items-center justify-between">
      <div className="flex items-center gap-2 text-amber-400 text-xs sm:text-sm font-semibold">
        <Smartphone className="w-4 h-4 shrink-0" />
        <span>Modo Demonstração</span>
      </div>
      <button
        type="button"
        onClick={() => {
          soundFx.click();
          onExit();
        }}
        className="min-h-[40px] px-3 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs sm:text-sm text-slate-300 flex items-center gap-1.5 transition-colors"
      >
        <LogOut className="w-4 h-4" />
        <span>Sair</span>
      </button>
    </header>
  );

  // ---- Intro screen: explains the demo and starts the match ----
  if (!game) {
    return (
      <div className="min-h-dvh bg-[#0B0D12] text-slate-100 flex flex-col">
        {header}
        <main className="flex-1 max-w-2xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12">
          <div className="text-center space-y-3 mb-8">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-400/30 text-amber-300 text-xs font-medium">
              <Smartphone className="w-3.5 h-3.5" />
              <span>Um único dispositivo · 5 jogadores</span>
            </div>
            <h1
              className="text-3xl sm:text-4xl font-bold text-slate-50"
              style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
            >
              Modo Demonstração
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-lg mx-auto">
              Cinco jogadores fictícios são criados automaticamente. O aparelho passa de mão em
              mão e cada jogador só vê a própria tela na sua vez — sem internet, sem salas e sem
              abas.
            </p>
          </div>

          <section className="p-5 sm:p-6 rounded-2xl bg-[#141821] border border-white/10">
            <h2 className="text-sm font-semibold text-slate-200 mb-4">
              Jogadores desta partida
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {DEMO_PLAYERS.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center gap-3 p-3 rounded-xl bg-[#0B0D12]/70 border border-white/10"
                >
                  <AvatarGraphic avatarId={p.avatarId} size="sm" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-100 truncate">{p.name}</p>
                    <p className="text-[11px] text-slate-400">
                      {p.id === 'demo-1' ? 'Anfitrião da demo' : 'Jogador fictício'}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <ul className="mt-5 space-y-1.5 text-xs sm:text-sm text-slate-300 leading-relaxed">
              <li>
                • Cada jogador recebe um papel secreto: Assassino, Médico, Detetive ou Vítima.
              </li>
              <li>
                • À noite, Assassino, Médico e Detetive escolhem seus alvos na própria vez e
                dormem; os demais dormem. Quando todos terminam, amanhece.
              </li>
              <li>
                • Ao amanhecer, todos acordados veem o que aconteceu e o status vira
                &quot;Informado&quot; ao confirmar. Quando todos estão informados, a noite chega de
                novo.
              </li>
            </ul>

            <button
              type="button"
              onClick={() => {
                soundFx.nightfall();
                setGame(createDemoGame());
                setReadyPlayerId(null);
              }}
              className="mt-6 w-full min-h-[52px] px-6 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-base flex items-center justify-center gap-2 transition-colors active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-amber-400"
            >
              <span>Começar partida demo</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          </section>
        </main>
      </div>
    );
  }

  // ---- Game over: show final result with host view so "Jogar Novamente" works ----
  if (game.phase === 'GAME_OVER') {
    const finalView = buildClientView(game, DEMO_PLAYERS[0].id);
    return (
      <div className="min-h-dvh bg-[#0B0D12] text-slate-100 flex flex-col">
        {header}
        <main className="flex-1">
          <AccusationAndEndView
            view={finalView}
            onConfirmAccusation={() => {}}
            onForceAdvance={() => {}}
            onPlayAgain={() => {
              act((s) => startGameWithRoles(s));
            }}
            onReturnToLobby={() => {}}
          />
        </main>
      </div>
    );
  }

  // ---- Safety fallback: state where no player has a pending action ----
  if (!actor) {
    return (
      <div className="min-h-dvh bg-[#0B0D12] text-slate-100 flex flex-col">
        {header}
        <main className="flex-1 flex items-center justify-center px-4 py-8">
          <div className="w-full max-w-md p-6 sm:p-8 rounded-3xl bg-[#141821] border border-white/10 text-center space-y-4">
            <p className="text-sm text-slate-300">
              Nenhum jogador precisa agir nesta etapa. Continue para seguir o jogo.
            </p>
            <button
              type="button"
              onClick={() => {
                soundFx.click();
                act((s) => advanceNightPhaseIfReady(s));
              }}
              className="w-full min-h-[48px] px-6 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-base transition-colors"
            >
              Continuar
            </button>
          </div>
        </main>
      </div>
    );
  }

  const phaseTitle = getPhaseDisplayTitle(game.phase);
  const timeLabel =
    game.phase === 'ROLE_REVEAL'
      ? phaseTitle
      : `${phaseTitle} · Noite ${game.roundNumber}`;
  const shortName = actor.player.name.split(' ')[0];

  // ---- Handoff screen: clearly shows whose turn it is before the secret screen ----
  if (readyPlayerId !== actor.playerId) {
    return (
      <div className="min-h-dvh bg-[#0B0D12] text-slate-100 flex flex-col">
        {header}
        <main className="flex-1 flex items-center justify-center px-4 py-8">
          <div className="w-full max-w-md p-6 sm:p-8 rounded-3xl bg-[#141821] border border-white/10 text-center space-y-5 animate-reveal">
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-amber-400 tabular-nums">
              {timeLabel}
            </p>

            <div className="flex flex-col items-center gap-3">
              <AvatarGraphic avatarId={actor.player.avatarId} size="xl" />
              <div>
                <p className="text-xs text-slate-400">Passe o dispositivo para</p>
                <h1
                  className="mt-1 text-2xl sm:text-3xl font-bold text-slate-50"
                  style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
                >
                  {actor.player.name}
                </h1>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-400/25 text-left flex items-start gap-2.5">
              <EyeOff className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div className="text-xs sm:text-sm text-amber-100">
                <p className="font-semibold">Tela secreta</p>
                <p className="text-amber-200/80 mt-0.5 leading-relaxed">
                  Os outros jogadores não devem olhar. Só {shortName} deve continuar.
                </p>
              </div>
            </div>

            <p className="text-sm text-slate-200 font-medium">{actor.actionLabel}</p>

            <button
              type="button"
              onClick={() => {
                soundFx.click();
                setReadyPlayerId(actor.playerId);
              }}
              className="w-full min-h-[52px] px-6 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-base flex items-center justify-center gap-2 transition-colors active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-amber-400"
            >
              <span>Sou {shortName} — Abrir minha tela</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </main>
      </div>
    );
  }

  // ---- Active player's secret screen ----
  const clientView = buildClientView(game, actor.playerId);
  // Demo has no host force-advance controls; the flow advances by itself.
  const playerView = { ...clientView, isHost: false };
  const viewKey = `${game.phase}-${actor.playerId}-${game.roundNumber}`;

  return (
    <div className="min-h-dvh bg-[#0B0D12] text-slate-100 flex flex-col">
      {header}
      <div className="bg-[#141821] border-b border-white/10 px-4 py-2 flex items-center justify-center gap-2 text-xs text-slate-400 text-center">
        <span>
          Vez de <strong className="text-slate-200">{actor.player.name}</strong>
        </span>
        <span aria-hidden="true">·</span>
        <span className="tabular-nums">{timeLabel}</span>
      </div>
      <main className="flex-1">
        {game.phase === 'ROLE_REVEAL' && (
          <RoleRevealView
            key={viewKey}
            view={playerView}
            onConfirmRead={() => act((s) => applyConfirmRoleRead(s, actor.playerId))}
            onForceAdvance={() => {}}
          />
        )}

        {isNightPhase(game.phase) && (
          <NightPhaseView
            key={viewKey}
            view={playerView}
            onSubmitAction={(phase, targetId) =>
              act((s) => applySubmitNightAction(s, actor.playerId, phase, targetId))
            }
            onForceAdvance={() => {}}
          />
        )}

        {game.phase === 'DAWN_REVEAL' && (
          <DawnRevealView
            key={viewKey}
            view={playerView}
            onConfirmDawn={() => act((s) => applyConfirmDawn(s, actor.playerId))}
            onForceAdvance={() => {}}
          />
        )}

        {game.phase === 'DETECTIVE_ACCUSATION' && (
          <AccusationAndEndView
            key={viewKey}
            view={playerView}
            onConfirmAccusation={() => act((s) => applyConfirmAccusation(s, actor.playerId))}
            onForceAdvance={() => {}}
            onPlayAgain={() => {}}
            onReturnToLobby={() => {}}
          />
        )}
      </main>
    </div>
  );
};
