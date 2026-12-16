import React, { useState } from 'react';
import { Moon, Users, ArrowRight, ShieldCheck, Stethoscope, Search, Skull, Smartphone } from 'lucide-react';
import { AVATARS, AvatarGraphic } from '../data/avatars';
import { soundFx } from '../utils/sound';

interface HomeScreenProps {
  initialPin?: string;
  isConnecting: boolean;
  errorMsg: string | null;
  onCreateRoom: (name: string, avatarId: string) => void;
  onJoinRoom: (pin: string, name: string, avatarId: string) => void;
  onClearError: () => void;
  onStartDemo: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  initialPin = '',
  isConnecting,
  errorMsg,
  onCreateRoom,
  onJoinRoom,
  onClearError,
  onStartDemo,
}) => {
  const [mode, setMode] = useState<'join' | 'create'>(initialPin ? 'join' : 'create');
  const [pin, setPin] = useState(initialPin.toUpperCase().slice(0, 4));
  const [name, setName] = useState('');
  const [avatarId, setAvatarId] = useState<string>(AVATARS[0].id);
  const [localError, setLocalError] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  const displayError = localError || errorMsg;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    onClearError();

    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      setLocalError('Digite seu nome com pelo menos 2 letras.');
      return;
    }

    if (mode === 'join') {
      const cleanPin = pin.toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (cleanPin.length !== 4) {
        setLocalError('Informe o código PIN de 4 caracteres da sala.');
        return;
      }
      soundFx.click();
      onJoinRoom(cleanPin, trimmedName, avatarId);
    } else {
      soundFx.click();
      onCreateRoom(trimmedName, avatarId);
    }
  };

  return (
    <div className="min-h-dvh bg-[#0B0D12] text-slate-100 flex flex-col">
      {/* Atmospheric Hero Banner */}
      <div className="relative w-full h-48 sm:h-60 lg:h-64 overflow-hidden border-b border-white/10">
        {!imgFailed ? (
          <img
            src="/src/assets/images/noir_city_night_1797416470717.jpg"
            alt="Cidade sob a lua minguante na neblina noturna"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-center opacity-70"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-b from-[#131826] to-[#0B0D12]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0D12] via-[#0B0D12]/55 to-black/35" />

        <div className="absolute inset-0 max-w-6xl mx-auto px-4 sm:px-8 flex flex-col justify-end pb-6">
          <div className="flex items-center gap-2.5 text-amber-400 text-xs sm:text-sm font-medium mb-1.5">
            <Moon className="w-4 h-4 shrink-0" />
            <span>Dedução social em tempo real</span>
            <span className="text-slate-600" aria-hidden="true">
              ·
            </span>
            <span>4+ jogadores</span>
          </div>
          <h1
            className="text-3xl sm:text-5xl font-bold tracking-tight text-slate-50"
            style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
          >
            Cidade Dorme
          </h1>
        </div>
      </div>

      {/* Main Content Grid */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-6 sm:py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left / Primary Card: Create or Join */}
        <section className="lg:col-span-7 bg-[#141821] border border-white/10 rounded-2xl p-5 sm:p-7">
          {/* Segmented Mode Switch */}
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#0B0D12] border border-white/10 rounded-xl mb-6">
            <button
              type="button"
              onClick={() => {
                soundFx.click();
                setMode('create');
                setLocalError(null);
                onClearError();
              }}
              className={`min-h-[44px] px-4 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
                mode === 'create'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Criar Sala
            </button>
            <button
              type="button"
              onClick={() => {
                soundFx.click();
                setMode('join');
                setLocalError(null);
                onClearError();
              }}
              className={`min-h-[44px] px-4 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
                mode === 'join'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Entrar na Sala
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {mode === 'join' && (
              <div>
                <label
                  htmlFor="room-pin"
                  className="block text-sm font-medium text-slate-300 mb-2"
                >
                  Código da Sala (PIN)
                </label>
                <input
                  id="room-pin"
                  type="text"
                  inputMode="text"
                  autoCapitalize="characters"
                  maxLength={4}
                  value={pin}
                  onChange={(e) => setPin(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                  placeholder="EX: K7M4"
                  className="w-full h-14 px-4 rounded-xl bg-[#0B0D12] border border-white/15 focus:border-amber-400 focus:outline-none text-2xl font-mono font-bold tracking-[0.35em] text-center text-amber-400 placeholder:text-slate-600 placeholder:tracking-normal placeholder:text-base"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="player-name"
                className="block text-sm font-medium text-slate-300 mb-2"
              >
                Seu Nome
              </label>
              <input
                id="player-name"
                type="text"
                maxLength={18}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Como a cidade vai te chamar"
                className="w-full h-12 px-4 rounded-xl bg-[#0B0D12] border border-white/15 focus:border-amber-400 focus:outline-none text-base text-slate-100 placeholder:text-slate-500"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-sm font-medium text-slate-300">Escolha seu Avatar</span>
                <span className="text-xs text-slate-400">
                  {AVATARS.find((a) => a.id === avatarId)?.label}
                </span>
              </div>

              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2.5">
                {AVATARS.map((av) => {
                  const selected = av.id === avatarId;
                  return (
                    <button
                      key={av.id}
                      type="button"
                      onClick={() => {
                        soundFx.click();
                        setAvatarId(av.id);
                      }}
                      aria-label={`Avatar ${av.label}`}
                      aria-pressed={selected}
                      className={`min-h-[56px] p-1.5 rounded-xl flex flex-col items-center justify-center transition-all border focus-visible:outline-2 focus-visible:outline-amber-400 ${
                        selected
                          ? 'border-amber-400 bg-amber-500/15 scale-[1.03]'
                          : 'border-white/10 bg-[#0B0D12]/60 hover:border-white/25'
                      }`}
                    >
                      <AvatarGraphic avatarId={av.id} size="sm" />
                    </button>
                  );
                })}
              </div>
            </div>

            {displayError && (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-red-950/50 border border-red-500/40 text-red-200 text-sm"
              >
                {displayError}
              </div>
            )}

            <button
              type="submit"
              disabled={isConnecting}
              className="w-full min-h-[52px] px-6 rounded-xl bg-red-600 hover:bg-red-500 disabled:opacity-60 text-white font-semibold text-base flex items-center justify-center gap-2 transition-colors active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-amber-400"
            >
              <span>
                {isConnecting
                  ? 'Conectando...'
                  : mode === 'create'
                    ? 'Criar Sala e Gerar PIN'
                    : 'Entrar na Sala'}
              </span>
              {!isConnecting && <ArrowRight className="w-5 h-5" />}
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-white/10">
            <button
              type="button"
              onClick={() => {
                soundFx.click();
                onStartDemo();
              }}
              className="w-full min-h-[52px] px-5 rounded-xl bg-white/[0.05] hover:bg-white/[0.09] border border-amber-400/40 text-amber-300 font-semibold text-sm sm:text-base flex items-center justify-center gap-2.5 text-center transition-colors active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-amber-400"
            >
              <Smartphone className="w-5 h-5 shrink-0" />
              <span>Modo Demonstração · jogar 5 jogadores neste dispositivo</span>
            </button>
            <p className="mt-2.5 text-xs text-slate-400 text-center leading-relaxed">
              Cria 5 jogadores fictícios automaticamente e joga tudo em um único aparelho,
              passando de mão em mão. Ideal para testar ou jogar sem internet.
            </p>
          </div>
        </section>

        {/* Right / Below: Concise How-to-Play & Roles */}
        <aside className="lg:col-span-5 space-y-6">
          <div className="border-b border-white/10 pb-5">
            <h2
              className="text-xl font-semibold text-slate-100 mb-2"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Como funciona a noite
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Todos jogam juntos nos próprios celulares sem depender de narrador externo. À noite,
              Assassino, Médico e Detetive agem em segredo na própria tela e depois dormem; os
              demais dormem o tempo todo. Quando todos os papéis da noite terminam, amanhece:
              todos veem o que aconteceu, confirmam e o status vira &quot;Informado&quot;. Quando
              todos estão informados, anoitece de novo.
            </p>
          </div>

          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-slate-200">Papéis da Partida</h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
              <div className="flex items-start gap-3 p-3.5 rounded-xl bg-[#141821] border border-white/10">
                <Skull className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-red-400">1 Assassino</p>
                  <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                    Escolhe uma vítima por noite para eliminar das ruas.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3.5 rounded-xl bg-[#141821] border border-white/10">
                <Stethoscope className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-emerald-400">1 Médico</p>
                  <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                    Salva uma pessoa por noite (pode proteger a si mesmo).
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3.5 rounded-xl bg-[#141821] border border-white/10">
                <Search className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-amber-400">1 Detetive</p>
                  <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                    Aponta um suspeito ao amanhecer. Se acertar, a cidade vence.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3.5 rounded-xl bg-[#141821] border border-white/10">
                <Users className="w-5 h-5 text-slate-300 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-slate-200">Vítimas</p>
                  <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                    Demais cidadãos. Podem assumir o posto caso o Detetive seja eliminado.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-400 pt-1">
              <ShieldCheck className="w-4 h-4 text-slate-400 shrink-0" />
              <span>Conexão direta via WebRTC sem cadastro ou senhas.</span>
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
};
