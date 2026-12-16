import { useMemo } from 'react';
import { Loader2, WifiOff } from 'lucide-react';
import { useMultiplayerRoom } from './hooks/useMultiplayerRoom';
import { HomeScreen } from './components/HomeScreen';
import { TopBar } from './components/TopBar';
import { LobbyView } from './components/LobbyView';
import { RoleRevealView } from './components/RoleRevealView';
import { NightPhaseView } from './components/NightPhaseView';
import { DawnRevealView } from './components/DawnRevealView';
import { AccusationAndEndView } from './components/AccusationAndEndView';

export default function App() {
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
    removeLobbyPlayer,
    clearError,
  } = useMultiplayerRoom();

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
      />
    );
  }

  return (
    <div className="min-h-dvh bg-[#0B0D12] text-slate-100 flex flex-col">
      <TopBar view={view} onLeave={leaveRoom} />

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

      <main className="flex-1">
        {view.phase === 'LOBBY' && (
          <LobbyView
            view={view}
            onStartGame={startGame}
            onRemovePlayer={removeLobbyPlayer}
          />
        )}

        {view.phase === 'ROLE_REVEAL' && (
          <RoleRevealView
            view={view}
            onConfirmRead={() => sendAction({ type: 'CONFIRM_ROLE_READ' })}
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
          />
        )}

        {view.phase === 'DAWN_REVEAL' && (
          <DawnRevealView
            view={view}
            onConfirmDawn={() => sendAction({ type: 'CONFIRM_DAWN' })}
          />
        )}

        {(view.phase === 'DETECTIVE_ACCUSATION' || view.phase === 'GAME_OVER') && (
          <AccusationAndEndView
            view={view}
            onConfirmAccusation={() => sendAction({ type: 'CONFIRM_ACCUSATION' })}
            onPlayAgain={playAgain}
          />
        )}
      </main>
    </div>
  );
}
