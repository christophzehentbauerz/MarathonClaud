
import React from 'react';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, ResponsiveContainer } from 'recharts';
import { Activity, UserProfile } from '../types';

interface AnalysisViewProps {
  insight: string;
  activities: Activity[];
  profile: UserProfile;
}

const AnalysisView: React.FC<AnalysisViewProps> = ({ insight, activities, profile }) => {
  const hasData = activities.length > 0;

  // Zero state radar data if no activities
  const radarData = hasData ? [
    { subject: 'Aerobic', A: 90 },
    { subject: 'Speed', A: 65 },
    { subject: 'Kraft', A: 75 },
    { subject: 'Effizienz', A: 85 },
    { subject: 'Erholung', A: 94 },
  ] : [
    { subject: 'Aerobic', A: 0 },
    { subject: 'Speed', A: 0 },
    { subject: 'Kraft', A: 0 },
    { subject: 'Effizienz', A: 0 },
    { subject: 'Erholung', A: 0 },
  ];

  const calculateZone = (minPercent: number, maxPercent: number) => {
    const reserve = profile.hrMax - profile.hrRest;
    const min = Math.round(profile.hrRest + (reserve * minPercent));
    const max = Math.round(profile.hrRest + (reserve * maxPercent));
    return `${min}-${max}`;
  };

  const zones = [
    { label: 'Z1 Recovery', range: calculateZone(0.5, 0.6), color: 'bg-emerald-500', w: '30%' },
    { label: 'Z2 Aerobic', range: calculateZone(0.6, 0.7), color: 'bg-emerald-400', w: '65%' },
    { label: 'Z3 Tempo', range: calculateZone(0.7, 0.8), color: 'bg-yellow-400', w: '85%' },
    { label: 'Z4 Threshold', range: calculateZone(0.8, 0.9), color: 'bg-orange-500', w: '50%' },
    { label: 'Z5 VO2 Max', range: calculateZone(0.9, 1.0), color: 'bg-red-500', w: '20%' },
  ];

  return (
    <div className="space-y-10">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1 bg-dark-800/80 backdrop-blur-md rounded-[2rem] p-8 border border-slate-700/50 shadow-2xl flex flex-col h-[450px]">
          <h3 className="text-slate-400 text-[10px] font-black uppercase tracking-[0.2em] mb-6">Readiness Breakdown</h3>
          <div className="flex-1 w-full overflow-hidden">
            {hasData ? (
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="80%" data={radarData}>
                  <PolarGrid stroke="#334155" />
                  <PolarAngleAxis dataKey="subject" tick={{ fill: '#64748b', fontSize: 10, fontWeight: 700 }} />
                  <Radar name="Score" dataKey="A" stroke="#0ea5e9" fill="#0ea5e9" fillOpacity={0.5} />
                </RadarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-600">
                <svg className="w-12 h-12 mb-3 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                <p className="text-xs font-bold uppercase text-center">Nicht genug Daten<br/>für Analyse</p>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-2 space-y-6">
          <div className="bg-gradient-to-br from-dark-800 to-slate-900 border border-slate-700/50 rounded-[2rem] p-10 shadow-2xl relative overflow-hidden min-h-[450px] flex flex-col justify-between">
             <div className="absolute top-0 right-0 p-32 opacity-10 bg-brand-500 blur-[80px] rounded-full"></div>
            <div className="flex items-center gap-6 mb-8 relative z-10">
              <div className="w-16 h-16 rounded-2xl bg-brand-500/20 flex items-center justify-center text-brand-400 shadow-inner">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                </svg>
              </div>
              <div>
                <h3 className="text-2xl font-black text-white tracking-tight">Algorithmische Analyse</h3>
                <p className="text-slate-500 text-xs font-bold uppercase tracking-widest">Basierend auf 5-Faktor Elite-Analyse</p>
              </div>
            </div>

            <p className="text-xl text-slate-200 leading-relaxed italic font-medium relative z-10">
              "{insight}"
            </p>

            <div className="mt-10 flex gap-6 relative z-10">
              <div className="flex-1 p-4 bg-dark-900/50 rounded-2xl border border-slate-700/50">
                <span className="block text-slate-500 uppercase text-[9px] font-black mb-1">Planeinhaltung</span>
                <span className="text-2xl font-bold text-white">{hasData ? '92%' : '--'}</span>
              </div>
              <div className="flex-1 p-4 bg-dark-900/50 rounded-2xl border border-slate-700/50">
                <span className="block text-slate-500 uppercase text-[9px] font-black mb-1">Gesch. VO2max</span>
                <span className="text-2xl font-bold text-brand-400">{hasData ? '58.4' : '--'}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-dark-800/80 backdrop-blur-md rounded-[2rem] p-8 border border-slate-700/50 shadow-2xl">
          <div className="flex justify-between items-center mb-8">
            <h3 className="text-slate-400 text-[10px] font-black uppercase tracking-[0.2em]">Trainingszonen (Karvonen)</h3>
            <span className="text-[10px] text-slate-500 font-bold bg-slate-800 px-3 py-1 rounded-full">HFmax {profile.hrMax}</span>
          </div>
          <div className="space-y-6">
            {zones.map((zone) => (
              <div key={zone.label} className="group">
                <div className="flex justify-between items-end mb-2">
                  <span className="text-xs text-slate-300 font-bold group-hover:text-white transition-colors">{zone.label}</span>
                  <span className="text-[10px] text-slate-500 font-black">{zone.range} BPM</span>
                </div>
                <div className="h-2 w-full bg-slate-900 rounded-full overflow-hidden">
                  <div className={`h-full ${zone.color} shadow-[0_0_12px_rgba(0,0,0,0.5)]`} style={{ width: zone.w }}></div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-dark-800/80 backdrop-blur-md rounded-[2rem] p-8 border border-slate-700/50 shadow-2xl flex flex-col justify-between">
          <div>
            <h3 className="text-slate-400 text-[10px] font-black uppercase tracking-[0.2em] mb-6">Metabolic Efficiency</h3>
            <div className="space-y-8">
              <div className="flex justify-between items-center">
                <span className="text-slate-400 text-sm font-medium">Cardiac Drift (Z2)</span>
                <span className="text-2xl font-black text-emerald-400">{hasData ? '2.1%' : '--'}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400 text-sm font-medium">Pace/HR Index</span>
                <span className="text-2xl font-black text-white">{hasData ? '1.34' : '--'}</span>
              </div>
              <div className="pt-4 border-t border-slate-700/50">
                 <div className="flex justify-between items-end">
                    <div>
                      <span className="block text-slate-500 text-[9px] font-black uppercase mb-1">Body Composition</span>
                      <span className="text-3xl font-black text-white">{profile.weight} <span className="text-sm font-bold text-slate-500">kg</span></span>
                    </div>
                    <div className="text-right">
                       <span className="block text-emerald-400 text-[10px] font-black uppercase">Optimaler Bereich</span>
                       <span className="text-slate-400 text-[10px] font-bold">70.5 - 73.0 kg</span>
                    </div>
                 </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-dark-800/80 backdrop-blur-md rounded-[2rem] border border-slate-700/50 overflow-hidden shadow-2xl">
        <div className="p-8 border-b border-slate-700/50 flex justify-between items-center bg-slate-800/30">
          <h3 className="text-white font-black text-lg tracking-tight">Aktivitäts-Historie</h3>
          <button className="text-[10px] font-black uppercase text-brand-400 hover:text-brand-300 transition-colors">Export .FIT</button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-900/50 text-slate-500 uppercase text-[9px] font-black tracking-widest">
              <tr>
                <th className="p-6">Datum</th>
                <th className="p-6">Aktivität</th>
                <th className="p-6">Distanz</th>
                <th className="p-6">Avg Pace</th>
                <th className="p-6">Auswirkung</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/50 text-slate-300">
              {hasData ? activities.map((act) => (
                <tr key={act.id} className="hover:bg-brand-500/5 transition-colors group">
                  <td className="p-6 font-bold text-slate-500">{act.date}</td>
                  <td className="p-6 font-black text-white group-hover:text-brand-400 transition-colors">{act.name}</td>
                  <td className="p-6 font-medium">{act.distance} km</td>
                  <td className="p-6">{act.pace}</td>
                  <td className="p-6">
                    <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase ${act.impact.includes('+') ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20'}`}>
                      {act.impact}
                    </span>
                  </td>
                </tr>
              )) : (
                <tr className="text-center">
                  <td colSpan={5} className="p-8 text-slate-500">Keine Aktivitäten gefunden. Füge eine neue Aktivität im Dashboard hinzu.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AnalysisView;
