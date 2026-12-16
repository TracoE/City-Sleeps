import React, { useEffect } from 'react';
import { Award, Moon, RotateCcw, Search, ShieldAlert, Skull } from 'lucide-react';
import type { ClientGameView } from '../types/game';
import { AvatarGraphic } from '../data/avatars';
import { ROLE_META } from '../utils/gameLogic';
import { soundFx } from '../utils/sound';
import { HostAdvanceControl } from './HostAdvanceControl';

interface AccusationAndEndViewProps {
  view: ClientGameView;
  onConfirmAccusation: () => void;
  onForceAdvance: () => void;
  onPlayAgain: () => void;
  onReturnToLobby: () => void;
}

export const AccusationAndEndView: React.FC<AccusationAndEndViewProps> = ({
  view,
  onConfirmAccusation,
  onForceAdvance,
  onPlayAgain,
  onReturnToLobby,
}) => {
  const accusation = view.accusationPublic;
  const suspect = view.players.find((p) => p.id === accusation?.suspectId);
  const isGameOver = view.phase === 'GAME_OVER';

  useEffect(() => {
    if (isGameOver) {
      soundFx.victory();
    }
  }, [isGameOver]);

  if (!isGameOver) {
    // Etapa 5 — Caso 2: Errou o Assassino, partida continua
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-8 sm:py-12 pb-28 sm:pb-12 flex flex-col items-center text-center">
        <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-amber-400 mb-3">
          <Search className="w-4 h-4" />
          <span className="tabular-nums">Acusação · Noite {view.roundNumber}</span>
        </div>

        <h1
          className="text-2xl sm:text-4xl font-bold text-slate-50 mb-6"
          style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
        >
          {suspect
            ? `O detetive acusou ${suspect.name}!`
            : 'Nenhuma acusação foi feita nesta noite.'}
        </h1>

        {suspect && (
          <div className="w-full max-w-sm p-6 rounded-3xl bg-[#141821] border border-white/10 flex flex-col items-center animate-reveal">
            <AvatarGraphic
              avatarId={suspect.avatarId}
              size="lg"
              eliminated={!suspect.alive}
            />
            <p className="mt-3 text-xl font-bold text-slate-100">{suspect.name}</p>
            <p className="mt-1.5 text-sm text-emerald-400 font-medium">
              {suspect.name} é inocente e continua no jogo!
            </p>
          </div>
        )}

        {/* Private notification ONLY for the Victim promoted to new Detective */}
        {accusation?.promotedToDetective && (
          <div
            role="alert"
            className="w-full mt-5 p-5 rounded-2xl bg-amber-950/45 border border-amber-400/60 text-left animate-card-reveal"
          >
            <div className="flex items-start gap-3">
              <ShieldAlert className="w-6 h-6 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-amber-300">
                  Notificação Privada
                </p>
                <p className="text-base font-bold text-slate-50 mt-1">
                  O Detetive anterior foi eliminado. Você agora é o novo Detetive!
                </p>
                <p className="text-xs text-slate-300 mt-1">
                  A partir da próxima noite, você investigará e apontará os suspeitos.
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="w-full mt-8">
          {view.myAlive ? (
            !view.hasActedThisStep ? (
              <div className="fixed sm:static bottom-0 left-0 right-0 z-30 p-4 sm:p-0 bg-gradient-to-t from-[#0B0D12] via-[#0B0D12] to-transparent sm:bg-none">
                <div className="max-w-md mx-auto">
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.nightfall();
                      onConfirmAccusation();
                    }}
                    className="w-full min-h-[52px] px-6 rounded-xl bg-slate-100 hover:bg-white text-slate-950 font-semibold text-base flex items-center justify-center gap-2 transition-colors shadow-lg shadow-black/40"
                  >
                    <Moon className="w-5 h-5" />
                    <span>Próxima Noite</span>
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-sm font-medium text-amber-400 tabular-nums">
                Aguardando sobreviventes ({view.readyCount}/{view.totalRequiredCount})
              </p>
            )
          ) : (
            <p className="text-sm text-slate-400 tabular-nums">
              Modo espectador · Aguardando sobreviventes ({view.readyCount}/
              {view.totalRequiredCount})
            </p>
          )}
        </div>

        <HostAdvanceControl view={view} onForceAdvance={onForceAdvance} />
      </div>
    );
  }

  // GAME_OVER View
  const cityWon = view.winner === 'city';

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12 pb-28 sm:pb-12">
      {/* Victory Banner */}
      <div
        className={`p-6 sm:p-8 rounded-3xl border text-center mb-8 animate-card-reveal ${
          cityWon
            ? 'bg-emerald-950/35 border-emerald-500/40'
            : 'bg-red-950/35 border-red-500/40'
        }`}
      >
        <div className="flex justify-center mb-3">
          {cityWon ? (
            <Award className="w-12 h-12 text-emerald-400" />
          ) : (
            <Skull className="w-12 h-12 text-red-400" />
          )}
        </div>

        {suspect && (
          <p className="text-sm font-medium text-slate-300 mb-2">
            O detetive acusou <span className="font-bold text-white">{suspect.name}</span>
            {cityWon ? ' — e acertou em cheio!' : ' — mas era inocente.'}
          </p>
        )}

        <h1
          className={`text-3xl sm:text-5xl font-bold ${
            cityWon ? 'text-emerald-300' : 'text-red-300'
          }`}
          style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
        >
          {cityWon ? 'Vitória do Detetive e da Cidade!' : 'Vitória do Assassino!'}
        </h1>

        <p className="mt-3 text-sm sm:text-base text-slate-200 max-w-lg mx-auto">
          {cityWon
            ? accusation?.cityWinReason === 'killer_removed'
              ? 'O Assassino foi excluído da sala pelo anfitrião. A cidade está a salvo!'
              : accusation?.cityWinReason === 'killer_inactive'
                ? 'O Assassino não agiu a tempo e foi excluído da rodada. A cidade venceu!'
                : 'Parabéns ao Detetive pela dedução certeira e a todos os cidadãos que sobreviveram à noite.'
            : accusation?.killerWinReason === 'no_victims_for_detective'
              ? 'O Detetive foi eliminado e não restaram mais vítimas para assumir o posto.'
              : 'Restaram apenas 2 sobreviventes na cidade. O Assassino dominou a noite.'}
        </p>
      </div>

      {/* Full Role Reveal Roster */}
      <section className="space-y-4">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <h2
            className="text-xl sm:text-2xl font-bold text-slate-100"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Revelação dos Papéis
          </h2>
          <span className="text-xs sm:text-sm text-slate-400 tabular-nums">
            {view.roundNumber} {view.roundNumber === 1 ? 'noite' : 'noites'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {view.players.map((player) => {
            const roleMeta = player.role ? ROLE_META[player.role] : null;
            return (
              <div
                key={player.id}
                className="p-4 rounded-2xl bg-[#141821] border border-white/10 flex items-center gap-3.5"
              >
                <AvatarGraphic
                  avatarId={player.avatarId}
                  size="md"
                  eliminated={!player.alive}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-base font-semibold text-slate-100 truncate">
                    {player.name}
                    {player.id === view.myId ? ' (Você)' : ''}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {player.alive ? 'Sobreviveu' : 'Eliminado'}
                  </p>
                </div>
                {roleMeta && (
                  <span className={`text-sm font-bold shrink-0 ${roleMeta.accentText}`}>
                    {roleMeta.name}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Play Again CTA */}
      <div className="mt-8">
        {view.isHost ? (
          <div className="fixed sm:static bottom-0 left-0 right-0 z-30 p-4 sm:p-0 bg-gradient-to-t from-[#0B0D12] via-[#0B0D12] to-transparent sm:bg-none">
            <div className="max-w-md mx-auto flex flex-col gap-2.5">
              {view.players.length >= 4 ? (
                <button
                  type="button"
                  onClick={() => {
                    soundFx.nightfall();
                    onPlayAgain();
                  }}
                  className="w-full min-h-[52px] px-6 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-base flex items-center justify-center gap-2 transition-colors shadow-lg shadow-black/40"
                >
                  <RotateCcw className="w-5 h-5" />
                  <span>Jogar Novamente com o Mesmo Grupo</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    soundFx.click();
                    onReturnToLobby();
                  }}
                  className="w-full min-h-[52px] px-6 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-base flex items-center justify-center gap-2 transition-colors shadow-lg shadow-black/40"
                >
                  <RotateCcw className="w-5 h-5" />
                  <span>Voltar à Sala de Espera (mín. 4 jogadores)</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <p className="text-center text-sm text-slate-400">
            Aguardando o anfitrião iniciar uma nova partida com este grupo...
          </p>
        )}
      </div>
    </div>
  );
};
