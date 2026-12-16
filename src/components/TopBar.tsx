import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, LogOut, Users, Volume2, VolumeX } from 'lucide-react';
import type { ClientGameView } from '../types/game';
import { ROLE_META } from '../utils/gameLogic';
import { isSoundEnabled, setSoundEnabled, soundFx } from '../utils/sound';
import { PlayersDrawer } from './PlayersDrawer';

interface TopBarProps {
  view: ClientGameView;
  onLeave: () => void;
  onExcludePlayer: (playerId: string) => void;
}

export const TopBar: React.FC<TopBarProps> = ({ view, onLeave, onExcludePlayer }) => {
  const [roleVisible, setRoleVisible] = useState(false);
  const [soundOn, setSoundOn] = useState(() => isSoundEnabled());
  const [confirmingLeave, setConfirmingLeave] = useState(false);
  const [playersOpen, setPlayersOpen] = useState(false);

  useEffect(() => {
    if (view.phase === 'LOBBY' || view.phase === 'ROLE_REVEAL') {
      setRoleVisible(false);
    }
  }, [view.phase]);

  const me = view.players.find((p) => p.id === view.myId);
  const myName = me?.name ?? 'Você';
  const roleInfo = view.myRole ? ROLE_META[view.myRole] : null;

  const toggleSound = () => {
    const next = !soundOn;
    setSoundEnabled(next);
    setSoundOn(next);
    if (next) soundFx.click();
  };

  const toggleRole = () => {
    soundFx.click();
    setRoleVisible((prev) => !prev);
  };

  return (
    <>
      <header className="sticky top-0 z-40 h-14 bg-[#0B0D12]/90 backdrop-blur-md border-b border-white/10">
        <div className="max-w-5xl mx-auto h-full px-3 sm:px-6 flex items-center justify-between gap-2">
          {/* Left: Room PIN & Players Drawer Trigger */}
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 text-xs sm:text-sm">
            <span className="font-mono font-bold tracking-wider text-amber-400 tabular-nums whitespace-nowrap shrink-0">
              {view.pin}
            </span>
            <span className="text-slate-600" aria-hidden="true">
              ·
            </span>
            <button
              type="button"
              onClick={() => {
                soundFx.click();
                setPlayersOpen(true);
              }}
              aria-label="Abrir lista de jogadores"
              className="min-h-[44px] px-2 rounded-xl hover:bg-white/[0.06] text-slate-300 hover:text-white font-medium tabular-nums whitespace-nowrap shrink-0 flex items-center gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-amber-400"
            >
              <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>
                {view.aliveCount} {view.aliveCount === 1 ? 'vivo' : 'vivos'}
              </span>
            </button>
            <span className="hidden sm:inline text-slate-600" aria-hidden="true">
              ·
            </span>
            <span className="hidden sm:inline text-slate-200 font-medium truncate max-w-[140px]">
              {myName}
            </span>
          </div>

          {/* Center/Right: Secret Role Toggle + Utility Actions */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            {roleInfo && (
              <button
                type="button"
                onClick={toggleRole}
                aria-label={roleVisible ? 'Ocultar papel secreto' : 'Mostrar papel secreto'}
                className="min-h-[44px] px-2.5 sm:px-3 flex items-center gap-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 transition-colors text-xs sm:text-sm whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400"
              >
                {roleVisible ? (
                  <>
                    <EyeOff className="w-4 h-4 text-slate-400 shrink-0" />
                    <span className={`font-semibold ${roleInfo.accentText}`}>
                      {roleInfo.name}
                    </span>
                  </>
                ) : (
                  <>
                    <Eye className="w-4 h-4 text-slate-400 shrink-0" />
                    <span className="text-slate-300 font-medium">
                      <span className="sm:hidden">Papel</span>
                      <span className="hidden sm:inline">Ver Papel</span>
                    </span>
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={toggleSound}
              aria-label={soundOn ? 'Silenciar sons' : 'Ativar sons'}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-100 hover:bg-white/[0.06] transition-colors focus-visible:outline-2 focus-visible:outline-amber-400"
            >
              {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>

            {confirmingLeave ? (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={onLeave}
                  className="min-h-[44px] px-3 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-semibold whitespace-nowrap shrink-0"
                >
                  Sair
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingLeave(false)}
                  className="min-h-[44px] px-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-slate-300 text-xs font-medium whitespace-nowrap shrink-0"
                >
                  Cancelar
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (view.phase === 'LOBBY' || view.phase === 'GAME_OVER') {
                    onLeave();
                  } else {
                    setConfirmingLeave(true);
                  }
                }}
                aria-label="Sair da sala"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-red-400 hover:bg-white/[0.06] transition-colors focus-visible:outline-2 focus-visible:outline-amber-400"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </header>

      <PlayersDrawer
        open={playersOpen}
        view={view}
        onClose={() => setPlayersOpen(false)}
        onExcludePlayer={onExcludePlayer}
      />
    </>
  );
};
