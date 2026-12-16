import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Play, QrCode, Users, X } from 'lucide-react';
import type { ClientGameView } from '../types/game';
import { AvatarGraphic } from '../data/avatars';
import { soundFx } from '../utils/sound';

interface LobbyViewProps {
  view: ClientGameView;
  onStartGame: () => void;
  onRemovePlayer: (playerId: string) => void;
}

export const LobbyView: React.FC<LobbyViewProps> = ({
  view,
  onStartGame,
  onRemovePlayer,
}) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [showQrOnMobile, setShowQrOnMobile] = useState(false);

  const inviteUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}?pin=${view.pin}`
      : '';

  useEffect(() => {
    if (!inviteUrl) return;
    QRCode.toDataURL(inviteUrl, {
      width: 240,
      margin: 2,
      color: {
        dark: '#0B0D12',
        light: '#FFFFFF',
      },
    })
      .then((url) => setQrDataUrl(url))
      .catch(() => {});
  }, [inviteUrl]);

  const handleCopyLink = async () => {
    if (!inviteUrl) return;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      soundFx.click();
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  const canStart = view.players.length >= 4;
  const missingCount = Math.max(0, 4 - view.players.length);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-28 sm:pb-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Room PIN & Invite Card */}
        <section className="lg:col-span-5 bg-[#141821] border border-white/10 rounded-2xl p-5 sm:p-6">
          <div className="text-center">
            <p className="text-xs sm:text-sm text-slate-400 font-medium">
              Código da Sala para entrar
            </p>
            <div className="mt-2 py-3 px-4 rounded-xl bg-[#0B0D12] border border-white/10">
              <span className="text-4xl sm:text-5xl font-mono font-bold tracking-[0.3em] text-amber-400 tabular-nums">
                {view.pin}
              </span>
            </div>
          </div>

          <div className="mt-4 flex flex-col sm:flex-row lg:flex-col gap-2.5">
            <button
              type="button"
              onClick={handleCopyLink}
              className="w-full min-h-[46px] px-4 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] border border-white/10 text-sm font-medium text-slate-100 flex items-center justify-center gap-2 transition-colors"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>Link copiado</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 text-slate-300" />
                  <span>Copiar link de convite</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                soundFx.click();
                setShowQrOnMobile((prev) => !prev);
              }}
              className="lg:hidden w-full min-h-[46px] px-4 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-sm font-medium text-slate-300 flex items-center justify-center gap-2 transition-colors"
            >
              <QrCode className="w-4 h-4" />
              <span>{showQrOnMobile ? 'Ocultar QR Code' : 'Mostrar QR Code'}</span>
            </button>
          </div>

          {qrDataUrl && (
            <div
              className={`mt-5 flex flex-col items-center ${
                showQrOnMobile ? 'flex' : 'hidden lg:flex'
              }`}
            >
              <div className="p-2.5 bg-white rounded-2xl">
                <img
                  src={qrDataUrl}
                  alt={`QR Code da sala ${view.pin}`}
                  className="w-40 h-40 sm:w-44 sm:h-44 block"
                />
              </div>
              <p className="text-xs text-slate-400 mt-2.5 text-center">
                Aponte a câmera do celular para entrar direto na sala
              </p>
            </div>
          )}
        </section>

        {/* Connected Players Roster */}
        <section className="lg:col-span-7 space-y-5">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div>
              <h1
                className="text-2xl sm:text-3xl font-bold text-slate-100"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Sala de Espera
              </h1>
              <p className="text-sm text-slate-400 mt-0.5">
                {view.isHost
                  ? 'Compartilhe o PIN e inicie quando todos estiverem prontos.'
                  : 'Aguardando o anfitrião iniciar a partida...'}
              </p>
            </div>

            <div className="flex items-center gap-2 text-sm font-medium text-slate-200 tabular-nums shrink-0">
              <Users className="w-4 h-4 text-amber-400" />
              <span>{view.players.length}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {view.players.map((player) => {
              const isMe = player.id === view.myId;
              return (
                <div
                  key={player.id}
                  className={`relative p-3.5 rounded-2xl bg-[#141821] border flex flex-col items-center text-center transition-colors animate-reveal ${
                    isMe ? 'border-amber-400/50' : 'border-white/10'
                  }`}
                >
                  {view.isHost && !player.isHost && (
                    <button
                      type="button"
                      onClick={() => onRemovePlayer(player.id)}
                      aria-label={`Remover ${player.name}`}
                      className="absolute top-1.5 right-1.5 w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:text-red-400 hover:bg-white/[0.06] transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}

                  <AvatarGraphic avatarId={player.avatarId} size="md" />

                  <p className="mt-2.5 text-sm font-semibold text-slate-100 truncate max-w-full px-1">
                    {player.name}
                  </p>

                  <p className="mt-0.5 text-xs text-slate-400">
                    {player.isHost ? 'Anfitrião' : isMe ? 'Você' : 'Cidadão'}
                    {!player.connected && ' · Reconectando'}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Host Start CTA (Desktop inline, Mobile sticky bottom thumb-zone) */}
          {view.isHost && (
            <div className="fixed sm:static bottom-0 left-0 right-0 z-30 p-4 sm:p-0 bg-gradient-to-t from-[#0B0D12] via-[#0B0D12] to-transparent sm:bg-none">
              <div className="max-w-5xl mx-auto">
                <button
                  type="button"
                  disabled={!canStart}
                  onClick={() => {
                    soundFx.nightfall();
                    onStartGame();
                  }}
                  className="w-full min-h-[52px] px-6 rounded-xl bg-red-600 hover:bg-red-500 disabled:bg-slate-800 disabled:text-slate-400 text-white font-semibold text-base flex items-center justify-center gap-2.5 transition-colors shadow-lg shadow-black/40"
                >
                  <Play className="w-5 h-5 fill-current" />
                  <span>
                    {canStart
                      ? `Iniciar Jogo (${view.players.length} jogadores)`
                      : `Faltam ${missingCount} ${missingCount === 1 ? 'jogador' : 'jogadores'} (mín. 4)`}
                  </span>
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
