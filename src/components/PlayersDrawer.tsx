import React, { useState } from 'react';
import { Trash2, Users, X } from 'lucide-react';
import type { ClientGameView } from '../types/game';
import { AvatarGraphic } from '../data/avatars';
import { ROLE_META } from '../utils/gameLogic';
import { soundFx } from '../utils/sound';

interface PlayersDrawerProps {
  open: boolean;
  view: ClientGameView;
  onClose: () => void;
  onExcludePlayer: (playerId: string) => void;
}

export const PlayersDrawer: React.FC<PlayersDrawerProps> = ({
  open,
  view,
  onClose,
  onExcludePlayer,
}) => {
  const [confirmId, setConfirmId] = useState<string | null>(null);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Jogadores da sala"
    >
      <div className="w-full sm:max-w-md max-h-[85dvh] bg-[#141821] border border-white/15 rounded-t-3xl sm:rounded-2xl flex flex-col overflow-hidden animate-reveal">
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Users className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="text-base font-bold text-slate-100">
                Jogadores ({view.players.length})
              </h2>
              <p className="text-xs text-slate-400 tabular-nums">
                {view.aliveCount} {view.aliveCount === 1 ? 'vivo na rodada' : 'vivos na rodada'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setConfirmId(null);
              onClose();
            }}
            aria-label="Fechar lista de jogadores"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-white/[0.06]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Player list */}
        <div className="flex-1 overflow-y-auto divide-y divide-white/10 px-4 py-2">
          {view.players.map((player) => {
            const isConfirming = confirmId === player.id;
            const roleMeta = view.phase === 'GAME_OVER' && player.role ? ROLE_META[player.role] : null;

            return (
              <div key={player.id} className="py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <AvatarGraphic
                    avatarId={player.avatarId}
                    size="sm"
                    eliminated={view.phase !== 'LOBBY' && !player.alive}
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-100 truncate">
                      {player.name}
                      {player.id === view.myId ? ' (Você)' : ''}
                    </p>
                    <p className="text-xs text-slate-400">
                      {player.isHost ? 'Anfitrião' : 'Jogador'}
                      {view.phase !== 'LOBBY' && (
                        <>
                          <span aria-hidden="true"> · </span>
                          <span className={player.alive ? 'text-emerald-400' : 'text-red-400'}>
                            {player.alive ? 'Vivo' : 'Eliminado'}
                          </span>
                        </>
                      )}
                      {!player.connected && (
                        <>
                          <span aria-hidden="true"> · </span>
                          <span className="text-amber-400">Desconectado</span>
                        </>
                      )}
                      {roleMeta && (
                        <>
                          <span aria-hidden="true"> · </span>
                          <span className={`font-semibold ${roleMeta.accentText}`}>
                            {roleMeta.name}
                          </span>
                        </>
                      )}
                    </p>
                  </div>
                </div>

                {view.isHost && !player.isHost && (
                  <div className="shrink-0">
                    {isConfirming ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            soundFx.click();
                            setConfirmId(null);
                            onExcludePlayer(player.id);
                          }}
                          className="min-h-[40px] px-3 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-semibold"
                        >
                          Confirmar
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmId(null)}
                          className="min-h-[40px] px-2.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.1] text-slate-300 text-xs font-medium"
                        >
                          Cancelar
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          soundFx.click();
                          setConfirmId(player.id);
                        }}
                        aria-label={`Excluir ${player.name}`}
                        className="min-h-[40px] px-3 rounded-lg bg-white/[0.04] hover:bg-red-950/50 border border-white/10 hover:border-red-500/40 text-xs font-medium text-slate-300 hover:text-red-300 flex items-center gap-1.5 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Excluir</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
