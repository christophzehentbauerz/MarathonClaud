
import React, { useMemo } from 'react';
import { UserProfile, Activity } from '../types';

interface HeaderProps {
  userProfile: UserProfile;
  activities: Activity[];
  isSyncing: boolean;
  onSync: () => void;
  onOpenSettings: () => void;
  aiPrediction?: string;
}

const Header: React.FC<HeaderProps> = ({ userProfile, activities, isSyncing, onSync, onOpenSettings, aiPrediction }) => {
  const dateFormatted = userProfile.raceDate 
    ? new Date(userProfile.raceDate).toLocaleDateString('de-DE', { month: 'short', day: 'numeric', year: 'numeric' })
    : '--';

  // Calculate remaining training volume based on current training block (max 18 weeks view)
  const remainingVolume = useMemo(() => {
      if (!userProfile.raceDate) return 0;
      
      const raceDate = new Date(userProfile.raceDate);
      const today = new Date();
      
      // Calculate weeks until race
      const millisecondsPerWeek = 1000 * 60 * 60 * 24 * 7;
      const weeksUntilRace = Math.ceil((raceDate.getTime() - today.getTime()) / millisecondsPerWeek);
      
      // LOGIC FIX: Only calculate volume for the active training block (max 18 weeks).
      // If race is 2 years away, we don't show 5000km pending. We show the current block goal.
      const trainingBlockWeeks = Math.min(Math.max(weeksUntilRace, 1), 18);
      
      // Stricter volume assumption: 75km/week average for ambitious plan
      const estimatedTotalBlockVolume = trainingBlockWeeks * 75; 

      // Count completed KM only for the relevant recent period (simplified here to all completed for demo stability)
      const completedKm = activities
        .filter(a => a.completed)
        .reduce((sum, act) => sum + act.distance, 0);
      
      const left = estimatedTotalBlockVolume - completedKm;
      
      return Math.max(0, left).toFixed(1);
  }, [userProfile.raceDate, activities]);

  // Determine Prediction Status Color
  const getPredictionColor = () => {
      if (!aiPrediction || aiPrediction === "--:--:--") return "text-slate-400";
      // Simple string compare (HH:MM:SS) works for iso time
      return aiPrediction <= userProfile.goalTime ? "text-emerald-400" : "text-red-400";
  };

  return (
    <header className="h-20 border-b border-slate-800 flex items-center justify-between px-8 bg-dark-900/95 backdrop-blur-md sticky top-0 z-50 w-full">
      <div className="flex items-center gap-3">
        <div>
          <h2 className="text-xl font-bold text-white" id="page-title">{userProfile.raceName || 'Marathonziel festlegen'}</h2>
          <div className="flex items-center gap-4 text-xs mt-1">
            <span className="text-slate-400">Ziel: <span className="text-white font-medium">{dateFormatted}</span></span>
            <span className="text-slate-600">|</span>
            <span className="text-slate-400">Zeit: <span className="text-brand-400 font-bold">{userProfile.goalTime || '--'}</span></span>
            {aiPrediction && (
                <>
                    <span className="text-slate-600">|</span>
                    <span className="text-slate-400">AI Prognose: <span className={`${getPredictionColor()} font-black animate-pulse-slow`}>{aiPrediction}</span></span>
                </>
            )}
            <span className="text-slate-600">|</span>
            <span className="text-slate-400">Offen (Block): <span className="text-purple-400 font-bold">{remainingVolume} km</span></span>
          </div>
        </div>
        <button 
          onClick={onOpenSettings}
          className="ml-2 p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
          title="Ziel bearbeiten"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
        </button>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative group">
          <button 
            onClick={onSync}
            disabled={isSyncing}
            className={`flex items-center gap-2 px-3 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-xs font-medium text-slate-300 transition-colors border border-slate-700 disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            <svg className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            {isSyncing ? 'Syncing...' : 'Sync Strava'}
          </button>
          <span className="absolute -top-1 -right-1 px-1.5 py-0.5 bg-amber-500 text-[8px] font-bold text-black rounded">DEMO</span>
          <div className="absolute top-full mt-2 left-1/2 -translate-x-1/2 w-48 px-3 py-2 bg-dark-900 text-[10px] text-slate-300 rounded-lg border border-slate-700 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-20 text-center shadow-xl">
            Simuliert eine Strava API-Verbindung für Demo-Zwecke.
          </div>
        </div>
        
        <div className="h-8 w-px bg-slate-800 hidden md:block"></div>
        <span className="hidden md:inline-flex px-3 py-1 bg-green-500/10 text-green-400 border border-green-500/20 rounded-full text-xs font-medium">
          Prototyp
        </span>
      </div>
    </header>
  );
};

export default Header;
