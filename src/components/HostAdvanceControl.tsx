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

  const blockedByOwnChoice = view.canSelectTarget && !view.hasActedThisStep;
  const isInformationalStep =
    view.phase === 'DAWN_REVEAL' || view.phase === 'DETECTIVE_ACCUSATION';

  return (
    <div className="w-full max-w-md mx-auto mt-6 p-4 rounded-2xl bg-[#141821] border border-amber-500/25 text-center space-y-3">
      <p className="text-xs text-slate-400 tabular-nums">
        Controle do Anfitrião · {pendingCount}{' '}
        {pendingCount === 1 ? 'jogador pendente' : 'jogadores pendentes'}
      </p>

      {blockedByOwnChoice ? (
        <p className="text-xs text-amber-300">
          Faça sua escolha acima primeiro para poder avançar a etapa.
        </p>
      ) : confirming ? (
        <div className="space-y-2.5">
          {isInformationalStep ? (
            <p className="text-xs text-amber-300 leading-relaxed">
              Avançar sem aguardar a confirmação dos demais jogadores? Ninguém será
              excluído.
            </p>
          ) : (
            <p className="text-xs text-red-300 leading-relaxed">
              Quem ainda não agiu será excluído desta rodada. Deseja avançar mesmo assim?
            </p>
          )}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                soundFx.click();
                setConfirming(false);
                onForceAdvance();
              }}
              className="min-h-[44px] px-3 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs sm:text-sm font-semibold transition-colors"
            >
              {isInformationalStep ? 'Avançar' : 'Excluir e Avançar'}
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
