
import React, { useMemo } from 'react';
import { View, UserProfile, Activity } from '../types';

interface SidebarProps {
  currentView: View;
  setView: (view: View) => void;
  userProfile: UserProfile;
  activities: Activity[];
}

const Sidebar: React.FC<SidebarProps> = ({ currentView, setView, userProfile, activities }) => {
  const navItems = [
    { id: View.DASHBOARD, label: 'Dashboard', icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
      </svg>
    )},
    { id: View.PLAN, label: 'Training Plan', icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
      </svg>
    )},
    { id: View.ANALYSIS, label: 'Analysis', icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
      </svg>
    )}
  ];

  const getInitials = (name: string) => name.split(' ').map(n => n[0]).join('').toUpperCase();

  // Level Calculation Logic - STRICT MODE / HARDCORE
  const levelStats = useMemo(() => {
    // Only COMPLETED activities count. No cheating with planned runs.
    const totalKm = activities
      .filter(act => act.completed)
      .reduce((sum, act) => sum + (act.distance || 0), 0);
      
    // EXTREME STRICTNESS: 150km per Level. 
    // Level 10 requires 1500km (Elite Marathon Block Volume).
    const kmPerLevel = 150; 
    
    // Level starts at 1
    const currentLevel = Math.floor(totalKm / kmPerLevel) + 1;
    const currentLevelKm = totalKm % kmPerLevel;
    
    // Safe percentage calculation
    const progressPercent = Math.min(100, Math.max(0, (currentLevelKm / kmPerLevel) * 100));
    const kmToNext = Math.max(0, kmPerLevel - currentLevelKm).toFixed(1);

    return { currentLevel, progressPercent, kmToNext };
  }, [activities]);

  return (
    <aside className="w-64 border-r border-slate-800 flex flex-col transition-all hidden md:flex bg-dark-900">
      <div className="p-6 border-b border-slate-800">
        <h1 className="text-xl font-bold bg-gradient-to-r from-brand-400 to-brand-600 bg-clip-text text-transparent">
          MIP Platform
        </h1>
      </div>

      <nav className="flex-1 p-4 space-y-2">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setView(item.id)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl border transition-all ${
              currentView === item.id 
                ? 'bg-brand-600/10 text-brand-400 border-brand-500/20 font-medium' 
                : 'text-slate-400 border-transparent hover:text-white hover:bg-slate-800'
            }`}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </nav>

      {/* Level / XP System */}
      <div className="p-4 mx-4 mb-2 bg-dark-800/50 rounded-2xl border border-slate-700/50">
        <div className="flex justify-between items-end mb-2">
          <span className="text-xs font-black text-brand-400 uppercase tracking-widest">Level {levelStats.currentLevel}</span>
          <span className="text-[10px] text-slate-500 font-bold">{levelStats.kmToNext} km to up</span>
        </div>
        <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
            <div 
                className="h-full bg-gradient-to-r from-brand-600 to-brand-400 rounded-full transition-all duration-1000" 
                style={{ width: `${levelStats.progressPercent}%` }}
            ></div>
        </div>
      </div>

      <div className="p-4 border-t border-slate-800">
        <div className="flex items-center gap-3 px-4 py-3">
          <div className="w-10 h-10 rounded-full bg-slate-700 flex items-center justify-center text-sm font-bold text-white shadow-inner">
            {getInitials(userProfile.name)}
          </div>
          <div className="overflow-hidden">
            <div className="text-sm font-medium text-white truncate">{userProfile.name}</div>
            <div className="text-xs text-slate-500 truncate">{userProfile.raceName.split(' ')[0]} '26</div>
          </div>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
