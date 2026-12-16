import React, { useState } from 'react';
import { CheckCircle2, Eye, Lock } from 'lucide-react';
import type { ClientGameView } from '../types/game';
import { AvatarGraphic } from '../data/avatars';
import { ROLE_META } from '../utils/gameLogic';
import { soundFx } from '../utils/sound';
import { HostAdvanceControl } from './HostAdvanceControl';

interface RoleRevealViewProps {
  view: ClientGameView;
  onConfirmRead: () => void;
  onForceAdvance: () => void;
}

export const RoleRevealView: React.FC<RoleRevealViewProps> = ({
  view,
  onConfirmRead,
  onForceAdvance,
}) => {
  const [revealed, setRevealed] = useState(false);

  const me = view.players.find((p) => p.id === view.myId);
  const roleInfo = view.myRole ? ROLE_META[view.myRole] : null;

  const handleRevealClick = () => {
    if (!revealed) {
      soundFx.reveal();
      setRevealed(true);
    }
  };

  return (
    <div className="max-w-xl mx-auto px-4 sm:px-6 py-8 sm:py-14 flex flex-col items-center text-center min-h-[calc(100dvh-56px)] justify-center">
      <div className="space-y-2 mb-8">
        <p className="text-xs sm:text-sm font-medium text-amber-400">
          Nova Partida · {view.players.length} participantes
        </p>
        <h1
          className="text-2xl sm:text-4xl font-bold text-slate-50"
          style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
        >
          Sorteando os papéis da cidade...
        </h1>
      </div>

      {!revealed ? (
        <button
          type="button"
          onClick={handleRevealClick}
          className="group w-full max-w-sm p-8 rounded-3xl bg-[#141821] border border-white/15 hover:border-amber-400/60 transition-all active:scale-[0.98] flex flex-col items-center focus-visible:outline-2 focus-visible:outline-amber-400"
        >
          <div className="relative">
            <AvatarGraphic avatarId={me?.avatarId ?? 'detective_hat'} size="xl" />
            <div className="absolute -bottom-2 -right-2 w-9 h-9 rounded-full bg-amber-500 text-slate-950 flex items-center justify-center shadow-md">
              <Eye className="w-5 h-5" />
            </div>
          </div>

          <p className="mt-5 text-lg font-semibold text-slate-100">{me?.name}</p>
          <p className="mt-2 text-sm text-amber-400 font-medium">
            Toque no seu avatar para revelar seu papel secreto
          </p>
          <p className="mt-3 text-xs text-slate-400 flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5" />
            <span>Certifique-se de que ninguém está olhando sua tela</span>
          </p>
        </button>
      ) : (
        <div
          className={`w-full max-w-sm p-7 rounded-3xl border animate-card-reveal flex flex-col items-center ${
            roleInfo?.accentBg ?? 'bg-[#141821]'
          } ${roleInfo?.accentBorder ?? 'border-white/15'}`}
        >
          <AvatarGraphic avatarId={me?.avatarId ?? 'detective_hat'} size="lg" />

          <p className="mt-4 text-xs font-medium text-slate-400">Seu papel secreto</p>
          <h2
            className={`mt-1 text-3xl sm:text-4xl font-bold ${
              roleInfo?.accentText ?? 'text-slate-100'
            }`}
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {roleInfo?.name}
          </h2>

          <p className="mt-3 text-sm text-slate-200 leading-relaxed">
            {roleInfo?.shortDesc}
          </p>

          <div className="w-full mt-7">
            {!view.hasActedThisStep ? (
              <button
                type="button"
                onClick={() => {
                  soundFx.click();
                  onConfirmRead();
                }}
                className="w-full min-h-[50px] px-6 rounded-xl bg-slate-100 hover:bg-white text-slate-950 font-semibold text-base flex items-center justify-center gap-2 transition-colors active:scale-[0.98]"
              >
                <CheckCircle2 className="w-5 h-5" />
                <span>Confirmar leitura</span>
              </button>
            ) : (
              <div className="py-3 px-4 rounded-xl bg-black/30 border border-white/10 text-sm text-slate-300">
                Aguardando os demais jogadores ({view.readyCount}/{view.totalRequiredCount})
              </div>
            )}
          </div>
        </div>
      )}

      <HostAdvanceControl view={view} onForceAdvance={onForceAdvance} />
    </div>
  );
};
