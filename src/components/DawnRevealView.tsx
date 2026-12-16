import React, { useEffect, useState } from 'react';
import { HeartHandshake, Skull, Sunrise } from 'lucide-react';
import type { ClientGameView } from '../types/game';
import { AvatarGraphic } from '../data/avatars';
import { soundFx } from '../utils/sound';
import { HostAdvanceControl } from './HostAdvanceControl';

interface DawnRevealViewProps {
  view: ClientGameView;
  onConfirmDawn: () => void;
  onForceAdvance: () => void;
}

export const DawnRevealView: React.FC<DawnRevealViewProps> = ({
  view,
  onConfirmDawn,
  onForceAdvance,
}) => {
  // revealStage: 0 = waiting for user click on avatar, 1 = attacked shown, 2 = doctor save shown, 3 = final outcome
  const [revealStage, setRevealStage] = useState<0 | 1 | 2 | 3>(0);

  const me = view.players.find((p) => p.id === view.myId);
  const summary = view.dawnSummary;

  const attackedPlayer = view.players.find((p) => p.id === summary?.attackedPlayerId);
  const savedPlayer = view.players.find((p) => p.id === summary?.savedPlayerId);

  useEffect(() => {
    setRevealStage(0);
  }, [view.roundNumber]);

  useEffect(() => {
    if (revealStage !== 1) return;

    const t1 = window.setTimeout(() => {
      setRevealStage(2);
      if (summary?.wasSaved) {
        soundFx.saved();
      }
    }, 1350);

    return () => window.clearTimeout(t1);
  }, [revealStage, summary]);

  useEffect(() => {
    if (revealStage !== 2) return;

    const t2 = window.setTimeout(() => {
      setRevealStage(3);
      if (summary && !summary.wasSaved) {
        soundFx.eliminated();
      }
    }, 1350);

    return () => window.clearTimeout(t2);
  }, [revealStage, summary]);

  const handleStartReveal = () => {
    if (revealStage !== 0) return;
    soundFx.dawnShock();
    setRevealStage(1);
  };

  const headline = !summary
    ? 'Cidade Acorda...'
    : summary.eliminatedPlayerId
      ? 'Cidade Acorda... Hoje tivemos um brutal assassinato!'
      : summary.attackedPlayerId && summary.wasSaved
        ? 'Cidade Acorda... O ataque da noite foi impedido!'
        : 'Cidade Acorda... A noite passou em silêncio.';

  return (
    <div className="min-h-[calc(100dvh-56px)] bg-gradient-to-b from-[#1A1318] via-[#0F1118] to-[#0B0D12] px-4 sm:px-6 py-8 sm:py-12 pb-28 sm:pb-12">
      <div className="max-w-xl mx-auto flex flex-col items-center text-center">
        {/* Dawn Narrator Headline */}
        <div className="space-y-2 mb-8">
          <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-amber-400">
            <Sunrise className="w-4 h-4" />
            <span className="tabular-nums">Cidade Acorda · Noite {view.roundNumber}</span>
          </div>
          <h1
            className="text-2xl sm:text-4xl font-bold text-slate-50"
            style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
          >
            {headline}
          </h1>
          <p className="text-sm sm:text-base text-slate-400">
            Todos acordados veem o que aconteceu na noite e confirmam que estão informados.
          </p>
          {view.myAlive ? (
            <p
              className={`text-xs sm:text-sm font-medium ${
                view.hasActedThisStep ? 'text-emerald-400' : 'text-amber-300'
              }`}
            >
              Status: {view.hasActedThisStep ? 'Informado' : 'Aguardando confirmação'}
            </p>
          ) : (
            <p className="text-xs sm:text-sm font-medium text-slate-400">
              Modo espectador · eliminado
            </p>
          )}
        </div>

        {/* Before Click: Tap own avatar prompt */}
        {revealStage === 0 && (
          <button
            type="button"
            onClick={handleStartReveal}
            className="w-full max-w-sm p-8 rounded-3xl bg-[#141821] border border-amber-400/35 hover:border-amber-400 transition-all active:scale-[0.98] flex flex-col items-center focus-visible:outline-2 focus-visible:outline-amber-400"
          >
            <AvatarGraphic avatarId={me?.avatarId ?? 'detective_hat'} size="xl" />
            <p className="mt-5 text-lg font-semibold text-slate-100">{me?.name}</p>
            <p className="mt-2 text-sm text-amber-400 font-medium">
              {view.myAlive
                ? 'Clique no seu avatar para saber o que aconteceu'
                : 'Clique no seu avatar para acompanhar o amanhecer'}
            </p>
          </button>
        )}

        {/* Dramatic Sequential Reveal */}
        {revealStage >= 1 && summary && (
          <div className="w-full space-y-4">
            {/* Beat 1: Attacked Victim */}
            <div className="p-6 rounded-2xl bg-[#141821] border border-red-500/30 flex flex-col items-center animate-reveal">
              <div className="flex items-center gap-2 text-xs font-medium text-red-400 mb-3">
                <Skull className="w-4 h-4" />
                <span>Alvo do Assassino</span>
              </div>

              {attackedPlayer ? (
                <>
                  <AvatarGraphic
                    avatarId={attackedPlayer.avatarId}
                    size="lg"
                    eliminated={revealStage >= 3 && !summary.wasSaved}
                  />
                  <p className="mt-3 text-xl font-bold text-slate-50">
                    {attackedPlayer.name}
                  </p>
                  <p className="text-sm text-slate-400 mt-0.5">
                    foi alvo do ataque na calada da noite.
                  </p>
                </>
              ) : (
                <p className="text-sm text-slate-400">
                  Nenhum alvo pôde ser confirmado nesta noite.
                </p>
              )}
            </div>

            {/* Beat 2: Doctor's Save (without revealing doctor's identity) */}
            {revealStage >= 2 && (
              <div className="p-5 rounded-2xl bg-[#141821] border border-emerald-500/30 flex flex-col items-center animate-reveal">
                <div className="flex items-center gap-2 text-xs font-medium text-emerald-400 mb-2">
                  <HeartHandshake className="w-4 h-4" />
                  <span>Ação do Médico</span>
                </div>

                {summary.doctorWasAlive && savedPlayer ? (
                  <div className="flex items-center gap-3 mt-1">
                    <AvatarGraphic avatarId={savedPlayer.avatarId} size="sm" />
                    <p className="text-base sm:text-lg font-semibold text-slate-100 text-left">
                      O médico salvou{' '}
                      <span className="text-emerald-400">{savedPlayer.name}</span>!
                    </p>
                  </div>
                ) : (
                  <p className="text-sm text-slate-400">
                    Não houve proteção médica nesta noite.
                  </p>
                )}
              </div>
            )}

            {/* Beat 3: Final Survival or Elimination Outcome */}
            {revealStage >= 3 && (
              <div
                className={`p-5 rounded-2xl border animate-reveal ${
                  summary.wasSaved || !attackedPlayer
                    ? 'bg-emerald-950/35 border-emerald-500/40'
                    : 'bg-red-950/35 border-red-500/40'
                }`}
              >
                {!attackedPlayer ? (
                  <p className="text-base sm:text-lg font-semibold text-emerald-300">
                    Ninguém foi eliminado pelo ataque desta noite.
                  </p>
                ) : summary.wasSaved ? (
                  <p className="text-base sm:text-lg font-semibold text-emerald-300">
                    Milagre ao amanhecer! {attackedPlayer.name} sobreviveu ao ataque e
                    continua no jogo.
                  </p>
                ) : (
                  <div className="space-y-1">
                    <p className="text-base sm:text-lg font-semibold text-red-300">
                      {attackedPlayer.name} não resistiu ao ataque e morreu.
                    </p>
                    {summary.eliminatedPlayerId === view.myId && (
                      <p className="text-sm text-slate-300">
                        Você morreu e agora está no modo espectador até o fim da partida.
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Continue CTA once sequence finishes: everyone must confirm they were informed */}
            {revealStage >= 3 && (
              <div className="pt-3 w-full">
                {!view.myAlive ? (
                  <p className="text-sm text-slate-400 tabular-nums py-2">
                    Você foi eliminado e está em modo espectador. Aguardando os sobreviventes (
                    {view.readyCount}/{view.totalRequiredCount})
                  </p>
                ) : !view.hasActedThisStep ? (
                  <div className="fixed sm:static bottom-0 left-0 right-0 z-30 p-4 sm:p-0 bg-gradient-to-t from-[#0B0D12] via-[#0B0D12] to-transparent sm:bg-none">
                    <div className="max-w-md mx-auto">
                      <button
                        type="button"
                        onClick={() => {
                          soundFx.click();
                          onConfirmDawn();
                        }}
                        className="w-full min-h-[52px] px-6 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-base transition-colors shadow-lg shadow-black/40"
                      >
                        Estou informado — Continuar
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm font-medium text-amber-400 tabular-nums py-2">
                    Informado · Aguardando os demais sobreviventes ({view.readyCount}/
                    {view.totalRequiredCount})
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        <HostAdvanceControl view={view} onForceAdvance={onForceAdvance} />
      </div>
    </div>
  );
};
