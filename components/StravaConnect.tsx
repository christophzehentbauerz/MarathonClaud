import React, { useState } from 'react';

interface StravaConnectProps {
  onConnect: () => void;
  onSkip?: () => void;
  isConnected?: boolean;
  athleteName?: string;
}

const StravaConnect: React.FC<StravaConnectProps> = ({
  onConnect,
  onSkip,
  isConnected = false,
  athleteName
}) => {
  const [isConnecting, setIsConnecting] = useState(false);

  const handleConnect = async () => {
    setIsConnecting(true);

    // In production: redirect to Strava OAuth
    // window.location.href = `/api/strava/auth`;

    // For demo: simulate connection
    setTimeout(() => {
      setIsConnecting(false);
      onConnect();
    }, 2000);
  };

  if (isConnected) {
    return (
      <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-6">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-[#FC4C02] rounded-xl flex items-center justify-center">
            <svg className="w-7 h-7 text-white" viewBox="0 0 24 24" fill="currentColor">
              <path d="M15.387 17.944l-2.089-4.116h-3.065L15.387 24l5.15-10.172h-3.066m-7.008-5.599l2.836 5.598h4.172L10.463 0l-7 13.828h4.169"/>
            </svg>
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <span className="text-emerald-400 font-bold">Verbunden</span>
              <svg className="w-5 h-5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <p className="text-slate-400 text-sm">{athleteName || 'Strava Athlete'}</p>
          </div>
          <button className="text-xs text-slate-500 hover:text-red-400 transition-colors">
            Trennen
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="bg-gradient-to-br from-[#FC4C02]/10 to-[#FC4C02]/5 border border-[#FC4C02]/30 rounded-2xl p-6">
        <div className="flex items-start gap-4 mb-6">
          <div className="w-14 h-14 bg-[#FC4C02] rounded-2xl flex items-center justify-center shadow-lg shadow-[#FC4C02]/20">
            <svg className="w-8 h-8 text-white" viewBox="0 0 24 24" fill="currentColor">
              <path d="M15.387 17.944l-2.089-4.116h-3.065L15.387 24l5.15-10.172h-3.066m-7.008-5.599l2.836 5.598h4.172L10.463 0l-7 13.828h4.169"/>
            </svg>
          </div>
          <div>
            <h3 className="text-white font-bold text-lg">Mit Strava verbinden</h3>
            <p className="text-slate-400 text-sm mt-1">
              Importiere automatisch deine Läufe und erhalte personalisierte Trainingsempfehlungen.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="text-center p-3 bg-dark-900/50 rounded-xl">
            <div className="text-2xl font-bold text-white">Auto</div>
            <div className="text-[10px] text-slate-500 uppercase font-bold">Sync</div>
          </div>
          <div className="text-center p-3 bg-dark-900/50 rounded-xl">
            <div className="text-2xl font-bold text-white">HR</div>
            <div className="text-[10px] text-slate-500 uppercase font-bold">Daten</div>
          </div>
          <div className="text-center p-3 bg-dark-900/50 rounded-xl">
            <div className="text-2xl font-bold text-white">GPS</div>
            <div className="text-[10px] text-slate-500 uppercase font-bold">Routen</div>
          </div>
        </div>

        <button
          onClick={handleConnect}
          disabled={isConnecting}
          className="w-full bg-[#FC4C02] hover:bg-[#E34402] disabled:bg-[#FC4C02]/50 text-white font-bold py-4 px-6 rounded-xl transition-all flex items-center justify-center gap-3 shadow-lg shadow-[#FC4C02]/20 hover:shadow-[#FC4C02]/40"
        >
          {isConnecting ? (
            <>
              <svg className="w-5 h-5 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              <span>Verbinde mit Strava...</span>
            </>
          ) : (
            <>
              <svg className="w-6 h-6" viewBox="0 0 24 24" fill="currentColor">
                <path d="M15.387 17.944l-2.089-4.116h-3.065L15.387 24l5.15-10.172h-3.066m-7.008-5.599l2.836 5.598h4.172L10.463 0l-7 13.828h4.169"/>
              </svg>
              <span>Connect with Strava</span>
            </>
          )}
        </button>

        <p className="text-[10px] text-slate-500 text-center mt-4">
          Wir lesen nur deine Aktivitäten. Wir posten niemals ohne deine Erlaubnis.
        </p>
      </div>

      {onSkip && (
        <button
          onClick={onSkip}
          className="w-full text-slate-500 hover:text-slate-300 text-sm py-2 transition-colors"
        >
          Später verbinden →
        </button>
      )}
    </div>
  );
};

export default StravaConnect;
