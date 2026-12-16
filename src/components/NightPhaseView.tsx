import React, { useEffect, useState } from 'react';
import { Check, Moon, Shield, Skull, Search } from 'lucide-react';
import type { ClientGameView } from '../types/game';
import { AvatarGraphic } from '../data/avatars';
import { soundFx } from '../utils/sound';
import { HostAdvanceControl } from './HostAdvanceControl';

interface NightPhaseViewProps {
  view: ClientGameView;
  onSubmitAction: (
    phase: 'NIGHT_KILLER' | 'NIGHT_DOCTOR' | 'NIGHT_DETECTIVE',
    targetId?: string
  ) => void;
  onForceAdvance: () => void;
}

export const NightPhaseView: React.FC<NightPhaseViewProps> = ({
  view,
  onSubmitAction,
  onForceAdvance,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const phase = view.phase as 'NIGHT_KILLER' | 'NIGHT_DOCTOR' | 'NIGHT_DETECTIVE';
  const me = view.players.find((p) => p.id === view.myId);

  // Reset local selection whenever phase changes
  useEffect(() => {
    setSelectedId(null);
  }, [phase, view.roundNumber]);

  const eligiblePlayers = view.players.filter((p) =>
    view.eligibleTargetIds.includes(p.id)
  );

  const getActivePrompt = () => {
    if (phase === 'NIGHT_KILLER') {
      return {
        title: 'Escolha sua vítima',
        desc: 'Selecione quem será eliminado nesta noite.',
        buttonLabel: 'Confirmar Alvo',
        accent: 'bg-red-600 hover:bg-red-500 text-white',
        selectedRing: 'border-red-500 bg-red-950/35',
        icon: <Skull className="w-5 h-5 text-red-400" />,
      };
    }
    if (phase === 'NIGHT_DOCTOR') {
      return {
        title: 'Escolha quem salvar',
        desc: 'Proteja uma pessoa do ataque (você pode se escolher).',
        buttonLabel: 'Confirmar Proteção',
        accent: 'bg-emerald-600 hover:bg-emerald-500 text-white',
        selectedRing: 'border-emerald-500 bg-emerald-950/35',
        icon: <Shield className="w-5 h-5 text-emerald-400" />,
      };
    }
    return {
      title: 'Aponte um suspeito',
      desc: 'Indique quem você acredita ser o Assassino.',
      buttonLabel: 'Confirmar Acusação',
      accent: 'bg-amber-500 hover:bg-amber-400 text-slate-950',
      selectedRing: 'border-amber-400 bg-amber-950/35',
      icon: <Search className="w-5 h-5 text-amber-400" />,
    };
  };

  const activeConfig = getActivePrompt();

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12 pb-28 sm:pb-12 flex flex-col items-center">
      {/* Shared Neutral Narrator Header (identical across all phones for secrecy) */}
      <div className="text-center space-y-2 mb-8">
        <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-400">
          <Moon className="w-4 h-4 text-amber-400" />
          <span className="tabular-nums">Noite {view.roundNumber}</span>
        </div>
        <h1
          className="text-3xl sm:text-5xl font-bold text-slate-50"
          style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
        >
          Cidade Dorme...
        </h1>
        <p className="text-sm sm:text-base text-slate-400">
          Todos fecham os olhos enquanto alguém age nas sombras.
        </p>
      </div>

      {/* Eliminated Spectator View */}
      {!view.myAlive && (
        <div className="w-full max-w-md p-6 rounded-3xl bg-[#141821] border border-white/10 text-center space-y-4">
          <div className="flex justify-center">
            <AvatarGraphic
              avatarId={me?.avatarId ?? 'detective_hat'}
              size="lg"
              eliminated
            />
          </div>
          <div>
            <p className="text-base font-semibold text-slate-200">
              Você foi eliminado
            </p>
            <p className="text-sm text-slate-400 mt-1">
              Acompanhando a noite em modo espectador. Aguarde o amanhecer.
            </p>
          </div>
          <p className="text-xs text-slate-500 tabular-nums pt-2 border-t border-white/10">
            Sobreviventes prontos: {view.readyCount} de {view.totalRequiredCount}
          </p>
        </div>
      )}

      {/* Alive Player Already Confirmed */}
      {view.myAlive && view.hasActedThisStep && (
        <div className="w-full max-w-md p-7 rounded-3xl bg-[#141821] border border-white/10 text-center space-y-4 animate-reveal">
          <div className="flex justify-center">
            <AvatarGraphic
              avatarId={me?.avatarId ?? 'detective_hat'}
              size="lg"
              sleeping
            />
          </div>
          <div>
            <p className="text-lg font-semibold text-slate-100">
              Escolha registrada
            </p>
            <p className="text-sm text-slate-400 mt-1">
              Mantenha a expressão neutra enquanto os demais terminam.
            </p>
          </div>
          <p className="text-sm font-medium text-amber-400 tabular-nums pt-2 border-t border-white/10">
            Aguardando jogadores ({view.readyCount}/{view.totalRequiredCount})
          </p>
        </div>
      )}

      {/* Alive Active Role Selection */}
      {view.myAlive && !view.hasActedThisStep && view.canSelectTarget && (
        <div className="w-full space-y-6 animate-reveal">
          <div className="flex items-center justify-center gap-2.5 text-center">
            {activeConfig.icon}
            <div>
              <h2 className="text-lg sm:text-xl font-semibold text-slate-100">
                {activeConfig.title}
              </h2>
              <p className="text-xs sm:text-sm text-slate-400">
                {activeConfig.desc}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {eligiblePlayers.map((player) => {
              const isSelected = selectedId === player.id;
              const isMe = player.id === view.myId;
              return (
                <button
                  key={player.id}
                  type="button"
                  onClick={() => {
                    soundFx.click();
                    setSelectedId(player.id);
                  }}
                  aria-pressed={isSelected}
                  className={`relative p-4 rounded-2xl border flex flex-col items-center text-center transition-all active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-amber-400 ${
                    isSelected
                      ? activeConfig.selectedRing
                      : 'bg-[#141821] border-white/10 hover:border-white/25'
                  }`}
                >
                  {isSelected && (
                    <span className="absolute top-2.5 right-2.5 w-6 h-6 rounded-full bg-white text-slate-950 flex items-center justify-center">
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </span>
                  )}
                  <AvatarGraphic avatarId={player.avatarId} size="md" />
                  <p className="mt-2.5 text-sm font-semibold text-slate-100 truncate max-w-full">
                    {player.name}
                    {isMe ? ' (Você)' : ''}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="fixed sm:static bottom-0 left-0 right-0 z-30 p-4 sm:p-0 bg-gradient-to-t from-[#0B0D12] via-[#0B0D12] to-transparent sm:bg-none">
            <div className="max-w-md mx-auto">
              <button
                type="button"
                disabled={!selectedId}
                onClick={() => {
                  if (!selectedId) return;
                  soundFx.click();
                  onSubmitAction(phase, selectedId);
                }}
                className={`w-full min-h-[52px] px-6 rounded-xl font-semibold text-base transition-all disabled:bg-slate-800 disabled:text-slate-500 shadow-lg shadow-black/40 ${activeConfig.accent}`}
              >
                {selectedId ? activeConfig.buttonLabel : 'Selecione um jogador'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Alive Non-Active Player (Bluff / Decoy Interaction for Secrecy) */}
      {view.myAlive && !view.hasActedThisStep && !view.canSelectTarget && (
        <div className="w-full max-w-md p-7 rounded-3xl bg-[#141821] border border-white/10 text-center space-y-6 animate-reveal">
          <div className="flex flex-col items-center">
            <AvatarGraphic
              avatarId={me?.avatarId ?? 'detective_hat'}
              size="xl"
              sleeping
            />
            <p className="mt-4 text-lg font-semibold text-slate-100">
              {me?.name}
            </p>
            <p className="mt-1.5 text-sm text-slate-400">
              Você está dormindo. Toque abaixo para disfarçar e avançar a rodada.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              soundFx.click();
              onSubmitAction(phase);
            }}
            className="w-full min-h-[52px] px-6 rounded-xl bg-slate-100 hover:bg-white text-slate-950 font-semibold text-base transition-colors active:scale-[0.98]"
          >
            Continuar
          </button>
        </div>
      )}

      <HostAdvanceControl view={view} onForceAdvance={onForceAdvance} />
    </div>
  );
};
