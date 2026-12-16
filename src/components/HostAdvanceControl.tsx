import React, { useState } from 'react';
import { FastForward } from 'lucide-react';
import type { ClientGameView } from '../types/game';
import { soundFx } from '../utils/sound';

interface HostAdvanceControlProps {
  view: ClientGameView;
  onForceAdvance: () => void;
}

export const HostAdvanceControl: React.FC<HostAdvanceControlProps> = ({
  view,
  onForceAdvance,
}) => {
  const [confirming, setConfirming] = useState(false);

  if (!view.isHost) return null;

  const pendingCount = Math.max(0, view.totalRequiredCount - view.readyCount);
  if (pendingCount === 0) return null;

  // At dawn, everyone must be informed before the game continues. The host can only
  // move past it if an alive player is disconnected (so the room never gets stuck).
  if (view.phase === 'DAWN_REVEAL') {
    const hasDisconnectedAlive = view.players.some((p) => p.alive && !p.connected);
    if (!hasDisconnectedAlive) return null;
  }

  const blockedByOwnChoice = view.canSelectTarget && !view.hasActedThisStep;

  const confirmMessage =
    view.phase === 'DAWN_REVEAL'
      ? 'Há jogador(es) desconectado(s) sem confirmação. Avançar sem aguardar? Ninguém será excluído.'
      : view.phase === 'DETECTIVE_ACCUSATION'
        ? 'Avançar sem aguardar a confirmação dos demais jogadores? Ninguém será excluído.'
        : view.phase === 'ROLE_REVEAL'
          ? 'Avançar sem aguardar a leitura dos papéis? Ninguém será excluído.'
          : 'Avançar sem aguardar as ações pendentes? Ninguém será excluído.';

  return (
    <div className="w-full max-w-md mx-auto mt-6 p-4 rounded-2xl bg-[#141821] border border-amber-500/25 text-center space-y-3">
      <p className="text-xs text-slate-400 tabular-nums">
        Controle do Anfitrião · {pendingCount}{' '}
        {pendingCount === 1 ? 'pendência' : 'pendências'}
      </p>

      {blockedByOwnChoice ? (
        <p className="text-xs text-amber-300">
          Faça sua escolha acima primeiro para poder avançar a etapa.
        </p>
      ) : confirming ? (
        <div className="space-y-2.5">
          <p className="text-xs text-amber-300 leading-relaxed">{confirmMessage}</p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                soundFx.click();
                setConfirming(false);
                onForceAdvance();
              }}
              className="min-h-[44px] px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs sm:text-sm font-semibold transition-colors"
            >
              Avançar
            </button>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className="min-h-[44px] px-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-slate-200 text-xs sm:text-sm font-medium transition-colors"
            >
              Cancelar
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => {
            soundFx.click();
            setConfirming(true);
          }}
          className="w-full min-h-[44px] px-4 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/15 text-xs sm:text-sm font-semibold text-amber-300 flex items-center justify-center gap-2 transition-colors"
        >
          <FastForward className="w-4 h-4" />
          <span>Avançar etapa agora</span>
        </button>
      )}
    </div>
  );
};
