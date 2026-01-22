
import React, { useState, useMemo } from 'react';
import { Activity, UserProfile } from '../types';

interface PlanViewProps {
  activities: Activity[];
  profile: UserProfile;
  onRescheduleActivity?: (activityId: string, newDate: string) => void;
}

// Static details helper for the modal popup
const getWorkoutDetails = (activity: Activity | null) => {
    if (!activity) return null;

    switch (activity.type) {
        case 'interval':
            return {
                title: 'VO2 Max Speed',
                warmup: '3km Easy + ABC',
                main: '8x 400m @ 3:45/km (90s Pause)',
                cooldown: '2km Auslaufen',
                focus: 'Hohe Kniehub, Armarbeit',
                intensity: 'high'
            };
        case 'long':
            return {
                title: 'Progressive Long Run',
                warmup: '5km Easy Start',
                main: '12km @ 5:15 -> 5km @ 4:55',
                cooldown: 'Kein Cooldown nötig',
                focus: 'Ernährung testen (Gel bei km 10)',
                intensity: 'medium'
            };
        case 'tempo':
            return {
                title: 'Threshold Repeats',
                warmup: '3km Einlaufen',
                main: '3x 3km @ Schwellenpace (168 bpm)',
                cooldown: '2km Trab',
                focus: 'Laktattoleranz',
                intensity: 'high'
            };
        case 'easy':
            return {
                title: 'Aerobic Base',
                warmup: '-',
                main: `${activity.distance}km konstant @ Zone 2`,
                cooldown: '-',
                focus: 'Puls niedrig halten',
                intensity: 'low'
            };
        case 'recovery':
             return {
                title: 'Active Recovery',
                warmup: '-',
                main: `${activity.distance}km sehr locker`,
                cooldown: '-',
                focus: 'Durchblutung fördern',
                intensity: 'low'
            };
        default:
            return { title: 'Training', warmup: '', main: '', cooldown: '', focus: '', intensity: 'none' };
    }
};

// Helper to format date for comparison
const formatDateStr = (date: Date) => {
    return date.toLocaleDateString('de-DE', { day: '2-digit', month: 'short' });
};

const PlanView: React.FC<PlanViewProps> = ({ activities, profile, onRescheduleActivity }) => {
  const [selectedActivity, setSelectedActivity] = useState<Activity | null>(null);
  const [currentMonthDate, setCurrentMonthDate] = useState(new Date());
  const [showRescheduleModal, setShowRescheduleModal] = useState(false);
  const [rescheduleTarget, setRescheduleTarget] = useState<string>('');

  const currentMonthName = currentMonthDate.toLocaleString('de-DE', { month: 'long' });
  const currentYear = currentMonthDate.getFullYear();

  const realToday = new Date();
  const todayStr = formatDateStr(realToday);

  // Calculate days in displayed month
  const daysInMonth = useMemo(() => {
    return new Date(currentYear, currentMonthDate.getMonth() + 1, 0).getDate();
  }, [currentYear, currentMonthDate]);

  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const weekdays = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

  const firstDayOfMonthRaw = new Date(currentYear, currentMonthDate.getMonth(), 1).getDay();
  const startOffset = firstDayOfMonthRaw === 0 ? 6 : firstDayOfMonthRaw - 1;
  const placeholders = Array.from({ length: startOffset });

  // Navigation Handlers
  const prevMonth = () => {
      setCurrentMonthDate(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const nextMonth = () => {
      setCurrentMonthDate(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const modalDetails = useMemo(() => {
      return getWorkoutDetails(selectedActivity);
  }, [selectedActivity]);

  // Generate available dates for rescheduling (next 14 days from today)
  const availableDates = useMemo(() => {
      const dates: { date: Date; dateStr: string; label: string }[] = [];
      const today = new Date();
      for (let i = 0; i < 14; i++) {
          const d = new Date(today);
          d.setDate(today.getDate() + i);
          const dateStr = formatDateStr(d);
          const dayName = d.toLocaleDateString('de-DE', { weekday: 'short' });
          dates.push({
              date: d,
              dateStr,
              label: `${dayName}, ${d.getDate()}. ${d.toLocaleDateString('de-DE', { month: 'short' })}`
          });
      }
      return dates;
  }, []);

  const handleReschedule = () => {
      if (selectedActivity && rescheduleTarget && onRescheduleActivity) {
          onRescheduleActivity(selectedActivity.id, rescheduleTarget);
          setShowRescheduleModal(false);
          setSelectedActivity(null);
          setRescheduleTarget('');
      }
  };

  const openRescheduleModal = () => {
      setShowRescheduleModal(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-2xl font-black text-white tracking-tight">{currentMonthName} {currentYear}</h2>
          <p className="text-slate-400 text-sm font-medium mt-1">Klicke auf eine Einheit um Details zu sehen oder zu verschieben</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={prevMonth}
            className="w-10 h-10 bg-dark-800 border border-slate-700 rounded-xl flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-700 transition-all"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" /></svg>
          </button>
          <button
            onClick={nextMonth}
            className="w-10 h-10 bg-dark-800 border border-slate-700 rounded-xl flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-700 transition-all"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" /></svg>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-2 text-center text-[10px] text-slate-500 uppercase font-black tracking-widest">
        {weekdays.map(d => <div key={d}>{d}</div>)}
      </div>

      <div className="grid grid-cols-7 gap-2">
        {/* Placeholder Days */}
        {placeholders.map((_, i) => (
          <div key={`empty-${i}`} className="p-3 bg-slate-900/20 rounded-xl opacity-20 min-h-[90px]"></div>
        ))}

        {/* Actual Days */}
        {days.map(day => {
          const dateObj = new Date(currentYear, currentMonthDate.getMonth(), day);
          const dateStr = formatDateStr(dateObj);
          const isToday = dateStr === todayStr;
          const todayMidnight = new Date();
          todayMidnight.setHours(0,0,0,0);
          const isPast = dateObj < todayMidnight;

          // Find ALL activities for this day
          const dailyActivities = activities.filter(a => a.date === dateStr);
          const primaryActivity = dailyActivities.find(a => a.completed) || dailyActivities[0];
          const hasMultiple = dailyActivities.length > 1;

          return (
            <div
              key={day}
              onClick={() => primaryActivity && setSelectedActivity(primaryActivity)}
              className={`
                p-2 relative rounded-xl transition-all border flex flex-col min-h-[90px]
                ${primaryActivity ? 'cursor-pointer hover:scale-[1.02] hover:shadow-lg' : 'cursor-default'}
                ${isToday ? 'bg-brand-600/20 border-brand-500/40 ring-1 ring-brand-500/30' : 'bg-dark-800/50 border-slate-700/30 hover:bg-slate-800/50'}
                ${isPast && !primaryActivity?.completed ? 'opacity-40' : ''}
              `}
            >
              <div className="flex justify-between items-start mb-1">
                <span className={`text-xs font-bold ${isToday ? 'text-white' : 'text-slate-500'}`}>{day}</span>
                {isToday && <div className="w-1.5 h-1.5 rounded-full bg-brand-400"></div>}
              </div>

              {primaryActivity ? (
                <div className="flex-1 flex flex-col justify-end">
                  <div className={`h-1 w-full rounded-full mb-1 ${primaryActivity.type === 'long' ? 'bg-purple-500' : primaryActivity.type === 'interval' ? 'bg-orange-500' : primaryActivity.type === 'tempo' ? 'bg-red-500' : 'bg-emerald-500'}`}></div>
                  <span className={`text-[8px] font-black uppercase truncate ${primaryActivity.type === 'long' ? 'text-purple-400' : 'text-slate-400'}`}>
                    {primaryActivity.type === 'long' ? 'Long' : primaryActivity.type === 'interval' ? 'Speed' : primaryActivity.type === 'tempo' ? 'Tempo' : 'Run'}
                  </span>
                  <span className="text-[10px] font-bold text-white">{primaryActivity.distance}km</span>

                  {primaryActivity.completed && (
                      <span className="absolute top-1 right-1 text-emerald-500">
                          <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/></svg>
                      </span>
                  )}

                  {hasMultiple && (
                    <div className="absolute bottom-1 right-1 bg-brand-600 text-[7px] font-bold px-1 rounded text-white">
                        +{dailyActivities.length - 1}
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex-1 flex items-center justify-center">
                    <span className="text-[8px] font-bold uppercase text-slate-700">Rest</span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Workout Detail Modal */}
      {selectedActivity && modalDetails && !showRescheduleModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" onClick={() => setSelectedActivity(null)}>
          <div className="bg-dark-800 border border-slate-700 rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>

            {/* Modal Header */}
            <div className={`p-6 ${modalDetails.intensity === 'high' ? 'bg-gradient-to-br from-brand-900/50 to-dark-800' : modalDetails.intensity === 'medium' ? 'bg-gradient-to-br from-purple-900/50 to-dark-800' : 'bg-dark-800'}`}>
                <div className="flex justify-between items-start">
                    <div>
                        <span className="bg-black/30 text-white px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest border border-white/10 mb-2 inline-block">
                            {selectedActivity.type}
                        </span>
                        <h3 className="text-2xl font-black text-white">{modalDetails.title}</h3>
                        <p className="text-white/60 mt-1 font-medium text-sm">{selectedActivity.date} • {selectedActivity.distance}km</p>
                    </div>
                    {selectedActivity.completed && (
                        <span className="bg-emerald-500/20 text-emerald-400 px-2 py-1 rounded-lg text-[9px] font-black uppercase">Erledigt</span>
                    )}
                </div>
            </div>

            {/* Workout Structure */}
            <div className="p-6 space-y-4">
              <div className="space-y-2">
                <div className="flex items-center gap-3 p-3 bg-dark-900/50 rounded-xl border border-slate-700/30">
                    <div className="w-8 h-8 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-400 font-bold text-[9px]">WU</div>
                    <div>
                        <span className="block text-slate-500 text-[8px] font-black uppercase">Warm Up</span>
                        <span className="text-white font-medium text-sm">{modalDetails.warmup}</span>
                    </div>
                </div>

                <div className="flex items-center gap-3 p-4 bg-slate-700/20 rounded-xl border border-slate-600/30 relative">
                     <div className="absolute left-0 top-0 bottom-0 w-1 bg-brand-500 rounded-l-xl"></div>
                     <div className="w-8 h-8 rounded-full bg-brand-500/10 flex items-center justify-center text-brand-400 font-bold text-[9px]">SET</div>
                     <div>
                        <span className="block text-brand-400 text-[8px] font-black uppercase">Main Set</span>
                        <span className="text-white font-bold">{modalDetails.main}</span>
                    </div>
                </div>

                <div className="flex items-center gap-3 p-3 bg-dark-900/50 rounded-xl border border-slate-700/30">
                    <div className="w-8 h-8 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-400 font-bold text-[9px]">CD</div>
                    <div>
                        <span className="block text-slate-500 text-[8px] font-black uppercase">Cool Down</span>
                        <span className="text-white font-medium text-sm">{modalDetails.cooldown}</span>
                    </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-700/50">
                  <h4 className="text-slate-500 font-black text-[9px] uppercase tracking-widest mb-1">Coach Focus</h4>
                  <p className="text-slate-300 text-sm">💡 {modalDetails.focus}</p>
              </div>

              <div className="flex gap-2 pt-2">
                {!selectedActivity.completed && onRescheduleActivity && (
                  <button
                    onClick={openRescheduleModal}
                    className="flex-1 bg-slate-700 hover:bg-slate-600 text-white font-bold py-3 rounded-xl transition-colors flex items-center justify-center gap-2"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                    Verschieben
                  </button>
                )}
                <button onClick={() => setSelectedActivity(null)} className={`${!selectedActivity.completed && onRescheduleActivity ? 'flex-1' : 'w-full'} bg-dark-900 hover:bg-black text-white font-bold py-3 rounded-xl transition-colors border border-slate-700`}>
                  Schließen
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Reschedule Modal */}
      {showRescheduleModal && selectedActivity && (
        <div className="fixed inset-0 z-[210] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" onClick={() => setShowRescheduleModal(false)}>
          <div className="bg-dark-800 border border-slate-700 rounded-2xl max-w-sm w-full shadow-2xl p-6" onClick={e => e.stopPropagation()}>
            <h3 className="text-xl font-black text-white mb-2">Einheit verschieben</h3>
            <p className="text-slate-400 text-sm mb-4">
              <span className="text-white font-bold">{selectedActivity.name}</span> ({selectedActivity.distance}km) auf neuen Tag legen:
            </p>

            <div className="space-y-2 max-h-[300px] overflow-y-auto mb-4">
              {availableDates.map(({ dateStr, label }) => (
                <button
                  key={dateStr}
                  onClick={() => setRescheduleTarget(dateStr)}
                  className={`w-full text-left px-4 py-3 rounded-xl border transition-all ${
                    rescheduleTarget === dateStr
                      ? 'bg-brand-600/20 border-brand-500 text-white'
                      : 'bg-dark-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {label}
                  {dateStr === selectedActivity.date && <span className="text-slate-500 text-xs ml-2">(aktuell)</span>}
                </button>
              ))}
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => setShowRescheduleModal(false)}
                className="flex-1 text-slate-400 font-bold hover:text-white py-2"
              >
                Abbrechen
              </button>
              <button
                onClick={handleReschedule}
                disabled={!rescheduleTarget || rescheduleTarget === selectedActivity.date}
                className="flex-1 bg-brand-600 hover:bg-brand-500 disabled:bg-slate-700 disabled:text-slate-500 text-white font-bold py-2 rounded-xl transition-colors"
              >
                Verschieben
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PlanView;
