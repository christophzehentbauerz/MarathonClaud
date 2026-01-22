
import React, { useState, useEffect, useCallback } from 'react';
import { View, UserProfile, Message, Activity } from './types';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Dashboard from './components/Dashboard';
import PlanView from './components/PlanView';
import AnalysisView from './components/AnalysisView';
import ChatWidget from './components/ChatWidget';
import OnboardingModal from './components/OnboardingModal';
import Confetti from './components/Confetti';
import { getCoachInsight, evaluateActivity, getRacePrediction } from './services/geminiService';
import { getStravaAuthUrl, fetchStravaActivities } from './services/stravaService';

// --- HELPER: Consistent Date Formatting ---
const formatDate = (date: Date) => {
    return date.toLocaleDateString('de-DE', { day: '2-digit', month: 'short' });
};

// --- PLAN GENERATOR UTILS ---
const generateWorkout = (dateObj: Date, type: 'easy' | 'interval' | 'long' | 'tempo' | 'recovery', isCompleted = false) => {
    let distance = 0;
    let pace = '5:30 /km';
    let name = '';
    let impact = '';

    switch (type) {
        case 'interval':
            distance = 12;
            pace = '4:15 /km';
            name = 'Speed Intervals';
            impact = 'VO2 Max +';
            break;
        case 'long':
            distance = 22;
            pace = '5:45 /km';
            name = 'Long Run';
            impact = 'Endurance +';
            break;
        case 'tempo':
            distance = 10;
            pace = '4:50 /km';
            name = 'Threshold Run';
            impact = 'Threshold +';
            break;
        case 'recovery':
            distance = 6;
            pace = '6:30 /km';
            name = 'Recovery Shakeout';
            impact = 'Recovery';
            break;
        default: // easy
            distance = 10;
            pace = '5:30 /km';
            name = 'Easy Aerobic';
            impact = 'Base +';
            break;
    }

    const dateStr = formatDate(dateObj);

    return {
        id: `gen-${dateObj.getTime()}-${Math.random().toString(36).substr(2, 9)}`, // Unique ID
        date: dateStr,
        name,
        distance,
        pace,
        type,
        impact,
        completed: isCompleted,
        heartRate: isCompleted ? 145 + Math.floor(Math.random() * 20) : undefined,
        userReadiness: isCompleted ? 7 : undefined
    } as Activity;
};

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<View>(View.DASHBOARD);
  const [isSyncing, setIsSyncing] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(true);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [aiPrediction, setAiPrediction] = useState<string>("--:--:--");
  
  // State for Schedule Constraints
  const [schedulePreferences, setSchedulePreferences] = useState<{
      availableDays: number[];
      longRunDay: number;
  }>({
      availableDays: [1, 2, 3, 4, 6, 0],
      longRunDay: 0 // Sunday
  });

  const [activities, setActivities] = useState<Activity[]>([]);
  
  const [coachInsight, setCoachInsight] = useState<string>("");
  const [toast, setToast] = useState<{ title: string; desc: string } | null>(null);
  const [showCelebration, setShowCelebration] = useState(false);
  const [celebrationMessage, setCelebrationMessage] = useState("");

  // --- PLAN GENERATION LOGIC ---
  const regeneratePlan = useCallback((prefs: typeof schedulePreferences, keepCompleted = true) => {
      const today = new Date();
      today.setHours(0,0,0,0);
      
      const currentYear = today.getFullYear();
      const currentMonth = today.getMonth();
      
      const newActivities: Activity[] = [];
      const daysToGenerate = 60;

      // Start from 1st of CURRENT month
      const startDate = new Date(currentYear, currentMonth, 1);
      startDate.setHours(0,0,0,0);

      // 1. Keep History: Filter ALL completed activities (preserve multiple per day)
      const historicalActivities = keepCompleted ? activities.filter(a => a.completed) : [];
      // Create a set of dates that have completed runs, to avoid scheduling new runs on those days (unless we want double days)
      const completedDates = new Set(historicalActivities.map(a => a.date));

      for (let i = 0; i < daysToGenerate; i++) {
          const d = new Date(startDate);
          d.setDate(startDate.getDate() + i);
          
          const dateStr = formatDate(d);
          const dayOfWeek = d.getDay();
          
          const isPast = d < today;
          const isToday = d.getTime() === today.getTime();

          // If we already have a completed run today or in past, do NOT generate a 'planned' one.
          // This allows multiple manual adds, but prevents the plan from suggesting a run if you already did one.
          if (completedDates.has(dateStr)) {
              continue;
          }

          // Schedule Logic
          let type: 'easy' | 'interval' | 'long' | 'tempo' | 'recovery' | null = null;

          if (dayOfWeek === prefs.longRunDay) {
              type = 'long';
          } else if (prefs.availableDays.includes(dayOfWeek)) {
             const dayBeforeLong = (prefs.longRunDay - 1 + 7) % 7;
             if (dayOfWeek !== dayBeforeLong) {
                 if (dayOfWeek === 2 || dayOfWeek === 4) {
                    type = Math.random() > 0.5 ? 'interval' : 'tempo';
                 } else {
                    type = 'easy';
                 }
             }
          }

          if (type) {
             // Only add future/today activities - past activities should only exist if completed
             if (!isPast || isToday) {
                 newActivities.push(generateWorkout(d, type, false));
             }
          } else if (isToday && !completedDates.has(dateStr)) {
             // FORCE a run today if empty and no completed run exists
             newActivities.push(generateWorkout(d, 'easy', false));
          }
      }

      // Merge: History + New Future Plan
      // We sort by date roughly by relying on order or just sorting
      const all = [...historicalActivities, ...newActivities];
      // Optional: Sort by ID or Date if needed, but PlanView handles date matching
      setActivities(all);

  }, [activities]);

  useEffect(() => {
      if (userProfile && activities.length <= 1) {
          regeneratePlan(schedulePreferences, false);
      }
  }, [userProfile, schedulePreferences]);


  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const code = urlParams.get('code');
    if (code && !userProfile) {
      handleStravaCallback(code);
    }
  }, []);

  useEffect(() => {
    if (userProfile && activities.filter(a => a.completed).length > 0) {
      if (coachInsight === "") fetchInsight();
      if (aiPrediction === "--:--:--") setAiPrediction(userProfile.goalTime);
    }
  }, [userProfile, activities]);

  const triggerCelebration = (msg: string) => {
      setCelebrationMessage(msg);
      setShowCelebration(true);
      setTimeout(() => setShowCelebration(false), 5000);
  };

  const adaptPlanToPerformance = async (activity: Activity) => {
      setToast({ title: "Analysiere Lauf...", desc: "Sende Daten an Coach AI..." });
      let aiFeedback = "";
      try {
          if (userProfile) {
            const [evalText, predTime] = await Promise.all([
                evaluateActivity(userProfile, activity),
                getRacePrediction(userProfile, [...activities, activity])
            ]);
            aiFeedback = evalText;
            setAiPrediction(predTime);
          } else {
            aiFeedback = "Profil nicht gefunden.";
          }
      } catch (e) {
          console.error(e);
          aiFeedback = "Konnte Lauf nicht bewerten.";
      }

      setCoachInsight(aiFeedback);
      setToast({ title: "Analyse abgeschlossen", desc: "Dein Feedback ist bereit." });
      setTimeout(() => setToast(null), 4000);
  };

  const handleStravaCallback = async (code: string) => {
    setIsSyncing(true);
    try {
      const syncedActivities = await fetchStravaActivities(code);
      const updatedActivities = [...activities];

      syncedActivities.forEach(stravaAct => {
          // Find planned run to update
          const plannedIndex = updatedActivities.findIndex(p => !p.completed && p.date === stravaAct.date);
          if (plannedIndex >= 0) {
              updatedActivities[plannedIndex] = {
                  ...updatedActivities[plannedIndex],
                  ...stravaAct,
                  completed: true,
                  name: `${stravaAct.name} (Plan erfüllt)`,
                  impact: stravaAct.impact
              };
          } else {
              updatedActivities.push(stravaAct);
          }
      });

      setActivities(updatedActivities);
      setToast({ title: "Strava verbunden", desc: "Daten werden analysiert..." });
      triggerCelebration("Strava Sync erfolgreich!");
      
      if (syncedActivities.length > 0) {
          adaptPlanToPerformance(syncedActivities[0]);
      }
      window.history.replaceState({}, document.title, window.location.pathname);
    } catch (e) {
      setToast({ title: "Sync Fehler", desc: "Verbindung fehlgeschlagen." });
    } finally {
      setIsSyncing(false);
    }
  };

  const handleAddManualActivity = (activity: Activity) => {
    if (!activity || !activity.id) return;

    setActivities(prev => {
        // 1. Try to find by ID (Specific "Complete Unit" action)
        const idMatchIndex = prev.findIndex(p => p.id === activity.id);
        
        if (idMatchIndex >= 0) {
            // Update existing
            const updated = [...prev];
            updated[idMatchIndex] = { 
                ...prev[idMatchIndex], // Keep original props
                ...activity,           // Overwrite with new data
                completed: true 
            };
            return updated;
        }

        // 2. Fallback (New Entry): Just add it.
        // Even if there is a completed run on this day, we allow adding another (Multiple runs support)
        return [...prev, activity];
    });

    setToast({ title: "Aktivität gespeichert", desc: "Daten werden in den Plan integriert..." });
    triggerCelebration("Stark durchgezogen!");
    adaptPlanToPerformance(activity);
  };

  const fetchInsight = async () => {
    if (!userProfile) return;
    const insight = await getCoachInsight(userProfile);
    setCoachInsight(insight);
  };

  const handleSyncStrava = () => {
    const url = getStravaAuthUrl();
    window.location.href = url;
  };

  const handleOnboarding = (data: UserProfile) => {
    setUserProfile(data);
    setAiPrediction(data.goalTime); 
    setShowOnboarding(false);
    regeneratePlan({ availableDays: [1,2,3,4,6,0], longRunDay: 0 }, false);
    
    if (data.stravaConnected) handleSyncStrava();
    else {
      setToast({ title: "Profil erstellt", desc: "Dein Plan für heute steht bereit!" });
      setTimeout(() => setToast(null), 5000);
    }
  };

  const openSettings = () => {
    setShowOnboarding(true);
  };

  const handleUpdateSchedule = (availableDays: number[], longRunDay: number) => {
      const newPrefs = { availableDays, longRunDay };
      setSchedulePreferences(newPrefs);
      regeneratePlan(newPrefs, true);
      setToast({ title: "Plan aktualisiert", desc: "Dein Kalender wurde neu berechnet." });
      setTimeout(() => setToast(null), 3000);
  };

  const handleRescheduleActivity = (activityId: string, newDate: string) => {
      setActivities(prev => {
          const updated = prev.map(a => {
              if (a.id === activityId) {
                  return { ...a, date: newDate };
              }
              return a;
          });
          return updated;
      });
      setToast({ title: "Einheit verschoben", desc: `Training wurde auf ${newDate} verlegt.` });
      setTimeout(() => setToast(null), 3000);
  };

  return (
    <div className="flex h-screen overflow-hidden bg-dark-900 text-slate-100 font-sans selection:bg-brand-500/30">
      {showCelebration && <Confetti />}
      
      {showCelebration && (
          <div className="fixed inset-0 z-[9999] flex items-center justify-center pointer-events-none">
              <div className="bg-dark-800/90 backdrop-blur-xl border border-brand-500/50 p-8 rounded-[2rem] shadow-[0_0_100px_rgba(14,165,233,0.4)] text-center animate-bounce-in pointer-events-auto transform transition-all">
                  <div className="w-20 h-20 bg-brand-500 rounded-full flex items-center justify-center mx-auto mb-4 text-white shadow-lg shadow-brand-500/40">
                    <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" /></svg>
                  </div>
                  <h2 className="text-3xl font-black text-white mb-2">Starke Leistung!</h2>
                  <p className="text-brand-300 font-bold text-lg">{celebrationMessage}</p>
              </div>
          </div>
      )}

      {userProfile && (
        <Sidebar 
          currentView={currentView} 
          setView={setCurrentView} 
          userProfile={userProfile}
          activities={activities} 
        />
      )}

      <main className="flex-1 overflow-y-auto relative bg-[#0a0f1a] min-h-screen">
        {userProfile && (
          <Header 
            userProfile={userProfile} 
            isSyncing={isSyncing} 
            onSync={handleSyncStrava} 
            onOpenSettings={openSettings}
            activities={activities}
            aiPrediction={aiPrediction}
          />
        )}

        <div className="p-6 md:p-10 pb-40 max-w-7xl mx-auto space-y-10">
          {userProfile ? (
            <>
              {currentView === View.DASHBOARD && (
                <Dashboard 
                  activities={activities} 
                  profile={userProfile} 
                  onAddActivity={handleAddManualActivity}
                  lastAnalysis={coachInsight}
                />
              )}
              {currentView === View.PLAN && (
                <PlanView
                  activities={activities}
                  profile={userProfile}
                  onRescheduleActivity={handleRescheduleActivity}
                />
              )}
              {currentView === View.ANALYSIS && (
                <AnalysisView 
                  insight={coachInsight} 
                  activities={activities} 
                  profile={userProfile} 
                />
              )}
            </>
          ) : !showOnboarding && (
            <div className="flex flex-col items-center justify-center h-[60vh] text-center px-6">
              <div className="w-20 h-20 bg-brand-500/10 rounded-full flex items-center justify-center mb-6 text-brand-500">
                <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
              </div>
              <h2 className="text-3xl font-black mb-4">Bereit für den Start?</h2>
              <p className="text-slate-400 max-w-md mb-8">Konfiguriere dein Marathonziel, um deinen personalisierten Trainingsplan zu erhalten.</p>
              <button onClick={() => setShowOnboarding(true)} className="bg-brand-500 hover:bg-brand-400 px-8 py-4 rounded-2xl font-black transition-all shadow-xl shadow-brand-500/20 active:scale-95">Setup starten</button>
            </div>
          )}
        </div>

        {toast && (
          <div className="fixed top-24 right-8 bg-dark-800 border-l-4 border-emerald-500 text-white p-5 rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.5)] z-[100] flex items-center gap-5 max-w-sm transition-all duration-300">
            <div className="w-10 h-10 bg-emerald-500/20 rounded-full flex items-center justify-center text-emerald-400 shrink-0">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <h4 className="font-black text-sm tracking-tight">{toast.title}</h4>
              <p className="text-xs text-slate-400 font-medium leading-relaxed mt-0.5">{toast.desc}</p>
            </div>
          </div>
        )}

        {userProfile && (
          <ChatWidget 
            profile={userProfile} 
            onUpdateSchedule={handleUpdateSchedule}
          />
        )}
      </main>

      {showOnboarding && <OnboardingModal onComplete={handleOnboarding} />}
    </div>
  );
};

export default App;
