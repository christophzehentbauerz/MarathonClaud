
import React, { useState, useMemo } from 'react';
import { Activity, UserProfile } from '../types';

// --- HELPER: Parse German date string back to Date ---
const parseGermanDate = (dateStr: string): Date | null => {
  const months: { [key: string]: number } = {
    'Jan': 0, 'Feb': 1, 'Mär': 2, 'Apr': 3, 'Mai': 4, 'Jun': 5,
    'Jul': 6, 'Aug': 7, 'Sep': 8, 'Okt': 9, 'Nov': 10, 'Dez': 11
  };
  const match = dateStr.match(/(\d{1,2})\.?\s*(\w{3})/);
  if (!match) return null;
  const day = parseInt(match[1]);
  const month = months[match[2]];
  if (month === undefined) return null;
  const year = new Date().getFullYear();
  return new Date(year, month, day);
};

const getTodayStr = () => {
  return new Date().toLocaleDateString('de-DE', { day: '2-digit', month: 'short' });
};

interface DashboardProps {
  activities: Activity[];
  profile: UserProfile;
  onAddActivity: (activity: Activity) => void;
  lastAnalysis?: string;
}

const Dashboard: React.FC<DashboardProps> = ({ activities, profile, onAddActivity, lastAnalysis }) => {
  const [showAddModal, setShowAddModal] = useState(false);
  const [newAct, setNewAct] = useState({
    id: '',
    distance: '',
    duration: '',
    date: new Date().toISOString().split('T')[0],
    type: 'easy',
    heartRate: '',
    readiness: 7
  });

  const todayStr = getTodayStr();

  // Get next uncompleted session
  const nextSession = useMemo(() => {
    const uncompleted = activities.filter(a => !a.completed);
    const sorted = [...uncompleted].sort((a, b) => {
      const dateA = parseGermanDate(a.date);
      const dateB = parseGermanDate(b.date);
      if (!dateA || !dateB) return 0;
      return dateA.getTime() - dateB.getTime();
    });

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (const activity of sorted) {
      const actDate = parseGermanDate(activity.date);
      if (actDate && actDate >= today) {
        return activity;
      }
    }
    return sorted[0] || null;
  }, [activities]);

  // Check if session is today
  const isSessionToday = useMemo(() => {
    if (!nextSession) return false;
    const sessionDate = nextSession.date.replace('.', '').trim();
    const today = todayStr.replace('.', '').trim();
    return sessionDate === today;
  }, [nextSession, todayStr]);

  // Get last completed session
  const lastCompletedSession = useMemo(() => {
    const completed = activities.filter(a => a.completed);
    if (completed.length === 0) return null;
    const sorted = [...completed].sort((a, b) => {
      const dateA = parseGermanDate(a.date);
      const dateB = parseGermanDate(b.date);
      if (!dateA || !dateB) return 0;
      return dateB.getTime() - dateA.getTime();
    });
    return sorted[0];
  }, [activities]);

  // Stats calculations
  const stats = useMemo(() => {
    const completed = activities.filter(a => a.completed);
    const totalKm = completed.reduce((sum, a) => sum + a.distance, 0);
    const readinessValues = completed.filter(a => a.userReadiness).map(a => a.userReadiness!);
    const latestReadiness = readinessValues.length > 0 ? readinessValues[readinessValues.length - 1] : null;
    const shape = Math.min(100, parseFloat(((totalKm / 1500) * 100).toFixed(1)));

    const recentKm = completed.slice(-3).reduce((sum, a) => sum + a.distance, 0);
    let risk = 'low';
    if (totalKm < 30 && recentKm > 15) risk = 'high';
    else if (totalKm < 100 && recentKm > 35) risk = 'medium';
    else if (recentKm > 80) risk = 'high';

    return { totalKm, latestReadiness, shape, risk };
  }, [activities]);

  // Open modal for completing a session
  const openCompleteModal = (session: Activity) => {
    setNewAct({
      id: session.id,
      distance: session.distance.toString(),
      duration: (session.distance * 5.5).toFixed(0),
      date: new Date().toISOString().split('T')[0],
      type: session.type,
      heartRate: '',
      readiness: 7
    });
    setShowAddModal(true);
  };

  // Open modal for manual entry
  const openManualEntry = () => {
    setNewAct({
      id: '',
      distance: '10',
      duration: '55',
      date: new Date().toISOString().split('T')[0],
      type: 'easy',
      heartRate: '',
      readiness: 7
    });
    setShowAddModal(true);
  };

  // Handle form submission
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const dist = parseFloat(newAct.distance.replace(',', '.'));
    const timeMin = parseFloat(newAct.duration.replace(',', '.'));
    const hr = parseInt(newAct.heartRate) || 0;

    if (isNaN(dist) || dist <= 0 || isNaN(timeMin) || timeMin <= 0) {
      alert("Bitte gültige Werte eingeben.");
      return;
    }

    const paceDec = timeMin / dist;
    const paceMin = Math.floor(paceDec);
    const paceSec = Math.round((paceDec - paceMin) * 60);
    const paceStr = `${paceMin}:${paceSec.toString().padStart(2, '0')} /km`;

    let impact = 'Basis +';
    if (hr > profile.hrMax * 0.9) impact = 'VO2 Max +';
    else if (hr > profile.hrMax * 0.8) impact = 'Threshold +';
    else if (dist > 18) impact = 'Endurance +';

    const dateObj = new Date(newAct.date);
    const displayDate = dateObj.toLocaleDateString('de-DE', { day: '2-digit', month: 'short' });
    const capitalizedType = newAct.type.charAt(0).toUpperCase() + newAct.type.slice(1);

    const activity: Activity = {
      id: newAct.id || Date.now().toString(),
      date: displayDate,
      name: `Lauf (${capitalizedType})`,
      distance: dist,
      pace: paceStr,
      type: newAct.type as Activity['type'],
      impact,
      completed: true,
      heartRate: hr,
      userReadiness: newAct.readiness
    };

    onAddActivity(activity);
    setShowAddModal(false);
  };

  return (
    <div className="space-y-6">
      {/* Stats Row */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-dark-800 rounded-xl p-4 border border-slate-700/50">
          <div className="text-[10px] text-slate-500 font-bold uppercase mb-1">Energy</div>
          <div className={`text-3xl font-black ${stats.latestReadiness ? (stats.latestReadiness >= 7 ? 'text-emerald-400' : stats.latestReadiness >= 4 ? 'text-yellow-400' : 'text-red-400') : 'text-slate-600'}`}>
            {stats.latestReadiness ?? '--'}
          </div>
        </div>
        <div className="bg-dark-800 rounded-xl p-4 border border-slate-700/50">
          <div className="text-[10px] text-slate-500 font-bold uppercase mb-1">Readiness</div>
          <div className="text-3xl font-black text-white">{stats.shape}<span className="text-sm text-purple-400">%</span></div>
        </div>
        <div className="bg-dark-800 rounded-xl p-4 border border-slate-700/50">
          <div className="text-[10px] text-slate-500 font-bold uppercase mb-1">Risiko</div>
          <div className={`text-lg font-black ${stats.risk === 'high' ? 'text-red-500' : stats.risk === 'medium' ? 'text-yellow-400' : 'text-emerald-400'}`}>
            {stats.risk === 'high' ? 'Hoch' : stats.risk === 'medium' ? 'Mittel' : 'Niedrig'}
          </div>
        </div>
      </div>

      {/* Next Session Card */}
      {nextSession && (
        <div className={`rounded-xl p-5 border ${isSessionToday ? 'bg-brand-900/30 border-brand-500/40' : 'bg-dark-800 border-slate-700/50'}`}>
          <div className="flex justify-between items-center">
            <div>
              <div className={`text-xs font-bold uppercase mb-1 ${isSessionToday ? 'text-brand-400' : 'text-slate-500'}`}>
                {isSessionToday ? 'Heute' : nextSession.date}
              </div>
              <div className="text-xl font-black text-white">{nextSession.name}</div>
              <div className="text-sm text-slate-400">{nextSession.distance} km @ {nextSession.pace}</div>
            </div>
            <button
              onClick={() => openCompleteModal(nextSession)}
              className="bg-brand-600 hover:bg-brand-500 text-white px-5 py-3 rounded-lg font-bold flex items-center gap-2 transition-all"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
              </svg>
              Abschließen
            </button>
          </div>
        </div>
      )}

      {/* Manual Entry Button */}
      <button
        onClick={openManualEntry}
        className="w-full bg-dark-800 hover:bg-slate-800 border border-slate-700/50 hover:border-slate-600 rounded-xl p-4 text-left transition-all flex items-center gap-3"
      >
        <div className="w-10 h-10 bg-slate-700 rounded-lg flex items-center justify-center text-slate-400">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
          </svg>
        </div>
        <div>
          <div className="text-white font-bold">Training erfassen</div>
          <div className="text-xs text-slate-500">Manuell eine Aktivität hinzufügen</div>
        </div>
      </button>

      {/* Last Analysis */}
      {lastCompletedSession && lastAnalysis && (
        <div className="bg-dark-800 rounded-xl p-5 border border-slate-700/50">
          <div className="text-xs text-brand-400 font-bold uppercase mb-3">AI Coach Analyse</div>
          <div className="text-sm text-slate-300 leading-relaxed whitespace-pre-line">
            {lastAnalysis}
          </div>
        </div>
      )}

      {/* Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/80" onClick={() => setShowAddModal(false)}>
          <div className="bg-dark-800 border border-slate-700 p-5 rounded-xl max-w-sm w-full" onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-black text-white mb-4">Training speichern</h3>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase">Datum</label>
                <input
                  type="date"
                  value={newAct.date}
                  onChange={e => setNewAct({...newAct, date: e.target.value})}
                  className="w-full bg-dark-900 border border-slate-600 rounded-lg px-3 py-2 text-white mt-1"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Distanz (km)</label>
                  <input
                    type="text"
                    value={newAct.distance}
                    onChange={e => setNewAct({...newAct, distance: e.target.value})}
                    className="w-full bg-dark-900 border border-slate-600 rounded-lg px-3 py-2 text-white mt-1"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Dauer (min)</label>
                  <input
                    type="text"
                    value={newAct.duration}
                    onChange={e => setNewAct({...newAct, duration: e.target.value})}
                    className="w-full bg-dark-900 border border-slate-600 rounded-lg px-3 py-2 text-white mt-1"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Typ</label>
                  <select
                    value={newAct.type}
                    onChange={e => setNewAct({...newAct, type: e.target.value})}
                    className="w-full bg-dark-900 border border-slate-600 rounded-lg px-3 py-2 text-white mt-1"
                  >
                    <option value="easy">Easy</option>
                    <option value="interval">Intervall</option>
                    <option value="long">Long Run</option>
                    <option value="tempo">Tempo</option>
                    <option value="recovery">Recovery</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase">HR (bpm)</label>
                  <input
                    type="number"
                    value={newAct.heartRate}
                    onChange={e => setNewAct({...newAct, heartRate: e.target.value})}
                    placeholder="145"
                    className="w-full bg-dark-900 border border-slate-600 rounded-lg px-3 py-2 text-white mt-1"
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase">
                  <span>Energy Level</span>
                  <span className="text-white">{newAct.readiness}/10</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="10"
                  value={newAct.readiness}
                  onChange={e => setNewAct({...newAct, readiness: parseInt(e.target.value)})}
                  className="w-full mt-1"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => setShowAddModal(false)} className="flex-1 py-2 text-slate-400 hover:text-white">
                  Abbrechen
                </button>
                <button type="submit" className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg">
                  Speichern
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
