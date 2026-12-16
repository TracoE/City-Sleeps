import { useEffect, useMemo, useState } from 'react';
import { Info, Loader2, ShieldAlert, WifiOff, X } from 'lucide-react';
import { useMultiplayerRoom } from './hooks/useMultiplayerRoom';
import { HomeScreen } from './components/HomeScreen';
import { TopBar } from './components/TopBar';
import { LobbyView } from './components/LobbyView';
import { RoleRevealView } from './components/RoleRevealView';
import { NightPhaseView } from './components/NightPhaseView';
import { DawnRevealView } from './components/DawnRevealView';
import { AccusationAndEndView } from './components/AccusationAndEndView';
import { DemoMode } from './components/DemoMode';

export default function App() {
  const [demoMode, setDemoMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    return params.get('demo') === '1';
  });

  // Demo mode runs entirely on this device and never initializes PeerJS.
  if (demoMode) {
    return <DemoMode onExit={() => setDemoMode(false)} />;
  }

  return <OnlineApp onStartDemo={() => setDemoMode(true)} />;
}

function OnlineApp({ onStartDemo }: { onStartDemo: () => void }) {
  const {
    view,
    status,
    errorMsg,
    createRoom,
    joinRoom,
    leaveRoom,
    sendAction,
    startGame,
    playAgain,
    returnToLobby,
    excludePlayer,
    forceAdvancePhase,
    clearError,
  } = useMultiplayerRoom();

  const [dismissedNoticeId, setDismissedNoticeId] = useState<number | null>(null);

  useEffect(() => {
    if (!view?.systemNotice) return;
    const noticeId = view.systemNotice.id;
    const timer = window.setTimeout(() => {
      setDismissedNoticeId(noticeId);
    }, 6500);
    return () => window.clearTimeout(timer);
  }, [view?.systemNotice]);

  const initialPinFromUrl = useMemo(() => {
    if (typeof window === 'undefined') return '';
    const params = new URLSearchParams(window.location.search);
    return (params.get('pin') ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
  }, []);

  // Not in a room yet (or connecting for the first time without view)
  if (!view) {
    return (
      <HomeScreen
        initialPin={initialPinFromUrl}
        isConnecting={status === 'connecting' || status === 'reconnecting'}
        errorMsg={errorMsg}
        onCreateRoom={createRoom}
        onJoinRoom={joinRoom}
        onClearError={clearError}
        onStartDemo={onStartDemo}
      />
    );
  }

  const showSystemNotice =
    view.systemNotice && view.systemNotice.id !== dismissedNoticeId;

  return (
    <div className="min-h-dvh bg-[#0B0D12] text-slate-100 flex flex-col">
      <TopBar view={view} onLeave={leaveRoom} onExcludePlayer={excludePlayer} />

      {/* Reconnection Banner (non-intrusive, appears only during actual network drop) */}
      {(status === 'reconnecting' || status === 'connecting') && (
        <div
          role="status"
          className="bg-amber-950/70 border-b border-amber-500/30 px-4 py-2 text-xs text-amber-200 flex items-center justify-center gap-2"
        >
          {status === 'reconnecting' ? (
            <WifiOff className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
          )}
          <span>
            {errorMsg || 'Reconectando à sala... suas informações estão preservadas.'}
          </span>
        </div>
      )}

      {/* System Notice Banner (excluded players or inactivity elimination) */}
      {showSystemNotice && view.systemNotice && (
        <div
          role="status"
          className="bg-[#191E2B] border-b border-white/10 px-4 py-2.5 text-xs sm:text-sm text-slate-200 flex items-center justify-center gap-2.5"
        >
          <Info className="w-4 h-4 text-amber-400 shrink-0" />
          <span className="text-center">{view.systemNotice.message}</span>
          <button
            type="button"
            onClick={() => setDismissedNoticeId(view.systemNotice!.id)}
            aria-label="Dispensar aviso"
            className="p-1 rounded-lg text-slate-400 hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Private Detective Promotion Banner (when Detective was removed/inactive mid-game) */}
      {view.promotedToDetectiveNotice && view.phase !== 'GAME_OVER' && (
        <div
          role="alert"
          className="max-w-xl w-full mx-auto px-4 pt-4"
        >
          <div className="p-4 rounded-2xl bg-amber-950/50 border border-amber-400/60 flex items-start gap-3 animate-card-reveal">
            <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold text-amber-300">Notificação Privada</p>
              <p className="text-sm font-bold text-slate-50 mt-0.5">
                O Detetive anterior foi excluído. Você agora é o novo Detetive!
              </p>
            </div>
          </div>
        </div>
      )}

      <main className="flex-1">
        {view.phase === 'LOBBY' && (
          <LobbyView
            view={view}
            onStartGame={startGame}
            onRemovePlayer={excludePlayer}
          />
        )}

        {view.phase === 'ROLE_REVEAL' && (
          <RoleRevealView
            view={view}
            onConfirmRead={() => sendAction({ type: 'CONFIRM_ROLE_READ' })}
            onForceAdvance={forceAdvancePhase}
          />
        )}

        {(view.phase === 'NIGHT_KILLER' ||
          view.phase === 'NIGHT_DOCTOR' ||
          view.phase === 'NIGHT_DETECTIVE') && (
          <NightPhaseView
            view={view}
            onSubmitAction={(phase, targetId) =>
              sendAction({ type: 'SUBMIT_NIGHT_ACTION', phase, targetId })
            }
            onForceAdvance={forceAdvancePhase}
          />
        )}

        {view.phase === 'DAWN_REVEAL' && (
          <DawnRevealView
            view={view}
            onConfirmDawn={() => sendAction({ type: 'CONFIRM_DAWN' })}
            onForceAdvance={forceAdvancePhase}
          />
        )}

        {(view.phase === 'DETECTIVE_ACCUSATION' || view.phase === 'GAME_OVER') && (
          <AccusationAndEndView
            view={view}
            onConfirmAccusation={() => sendAction({ type: 'CONFIRM_ACCUSATION' })}
            onForceAdvance={forceAdvancePhase}
            onPlayAgain={playAgain}
            onReturnToLobby={returnToLobby}
          />
        )}
      </main>
    </div>
  );
}
