import React, { useState } from 'react';
import { UserProfile } from '../types';
import StravaConnect from './StravaConnect';

interface OnboardingModalProps {
  onComplete: (data: UserProfile) => void;
}

type Step = 'strava' | 'goal' | 'profile' | 'benchmark';

const OnboardingModal: React.FC<OnboardingModalProps> = ({ onComplete }) => {
  const [step, setStep] = useState<Step>('strava');
  const [stravaConnected, setStravaConnected] = useState(false);
  const [formData, setFormData] = useState<UserProfile>({
    name: '',
    raceName: 'Berlin Marathon 2026',
    raceDate: '2026-09-27',
    goalTime: '3:59:00',
    hrMax: 185,
    hrRest: 55,
    weight: 70,
    benchmarkDistance: '10',
    benchmarkTime: '48:30',
    benchmarkDate: '2026-01-05',
    stravaConnected: false
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'number' ? parseFloat(value) : value
    }));
  };

  const handleStravaConnect = () => {
    setStravaConnected(true);
    setFormData(prev => ({ ...prev, name: 'Strava Athlete', stravaConnected: true }));
    setStep('goal');
  };

  const handleSkipStrava = () => {
    setStep('goal');
  };

  const nextStep = () => {
    if (step === 'goal') setStep('profile');
    else if (step === 'profile') setStep('benchmark');
  };

  const prevStep = () => {
    if (step === 'goal') setStep('strava');
    else if (step === 'profile') setStep('goal');
    else if (step === 'benchmark') setStep('profile');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onComplete({ ...formData, stravaConnected });
  };

  const steps: Step[] = ['strava', 'goal', 'profile', 'benchmark'];
  const currentIndex = steps.indexOf(step);

  return (
    <div className="fixed inset-0 bg-dark-900/95 backdrop-blur-xl z-[100] flex items-start justify-center p-4 overflow-y-auto">
      <div className="bg-dark-800 rounded-[2.5rem] p-6 md:p-10 max-w-2xl w-full border border-slate-700/50 shadow-[0_32px_64px_-16px_rgba(0,0,0,0.5)] relative overflow-hidden my-4 md:my-8">
        {/* Decorative BG */}
        <div className="absolute top-0 right-0 p-24 opacity-20 bg-brand-500 blur-[100px] rounded-full translate-x-12 -translate-y-12"></div>

        <div className="relative z-10">
          {/* Progress Steps */}
          <div className="flex items-center justify-center gap-2 mb-8">
            {steps.map((s, i) => (
              <div key={s} className="flex items-center">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all ${
                  i < currentIndex ? 'bg-emerald-500 text-white' :
                  i === currentIndex ? 'bg-brand-500 text-white' :
                  'bg-slate-700 text-slate-400'
                }`}>
                  {i < currentIndex ? (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                    </svg>
                  ) : (
                    i + 1
                  )}
                </div>
                {i < steps.length - 1 && (
                  <div className={`w-8 h-1 mx-1 rounded ${i < currentIndex ? 'bg-emerald-500' : 'bg-slate-700'}`} />
                )}
              </div>
            ))}
          </div>

          {/* Step 1: Strava Connection */}
          {step === 'strava' && (
            <div className="space-y-6">
              <header className="text-center mb-8">
                <h2 className="text-3xl font-black text-white mb-2 tracking-tight">Willkommen!</h2>
                <p className="text-slate-400 text-sm">Verbinde dich mit Strava für personalisierte Trainingsempfehlungen.</p>
              </header>
              <StravaConnect
                onConnect={handleStravaConnect}
                onSkip={handleSkipStrava}
                isConnected={stravaConnected}
              />
            </div>
          )}

          {/* Step 2: Marathon Goal */}
          {step === 'goal' && (
            <div className="space-y-6">
              <header className="mb-6">
                <div className="w-14 h-14 bg-gradient-to-tr from-brand-600 to-brand-400 text-white rounded-2xl flex items-center justify-center mb-6 shadow-lg shadow-brand-500/20">
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
                  </svg>
                </div>
                <h2 className="text-3xl font-black text-white mb-2 tracking-tight">Dein Marathonziel</h2>
                <p className="text-slate-400 text-sm">Welchen Marathon möchtest du laufen?</p>
              </header>

              <div className="space-y-4">
                <div>
                  <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Dein Name</label>
                  <input
                    name="name"
                    type="text"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Max Mustermann"
                    className="w-full bg-dark-900/50 border border-slate-700 rounded-xl px-4 py-3 text-white focus:ring-2 focus:ring-brand-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Wettkampf</label>
                  <input
                    name="raceName"
                    type="text"
                    value={formData.raceName}
                    onChange={handleChange}
                    className="w-full bg-dark-900/50 border border-slate-700 rounded-xl px-4 py-3 text-white focus:ring-2 focus:ring-brand-500 outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Datum</label>
                    <input
                      name="raceDate"
                      type="date"
                      value={formData.raceDate}
                      onChange={handleChange}
                      className="w-full bg-dark-900/50 border border-slate-700 rounded-xl px-4 py-3 text-white focus:ring-2 focus:ring-brand-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Zielzeit</label>
                    <input
                      name="goalTime"
                      type="text"
                      value={formData.goalTime}
                      onChange={handleChange}
                      placeholder="3:59:00"
                      className="w-full bg-dark-900/50 border border-slate-700 rounded-xl px-4 py-3 text-white focus:ring-2 focus:ring-brand-500 outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="flex gap-4 pt-4">
                <button onClick={prevStep} className="flex-1 py-3 border border-slate-700 rounded-xl text-slate-400 hover:text-white hover:border-slate-600 transition-colors">
                  Zurück
                </button>
                <button onClick={nextStep} className="flex-1 py-3 bg-brand-600 hover:bg-brand-500 text-white font-bold rounded-xl transition-colors">
                  Weiter
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Physiological Profile */}
          {step === 'profile' && (
            <div className="space-y-6">
              <header className="mb-6">
                <div className="w-14 h-14 bg-gradient-to-tr from-purple-600 to-purple-400 text-white rounded-2xl flex items-center justify-center mb-6 shadow-lg shadow-purple-500/20">
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                  </svg>
                </div>
                <h2 className="text-3xl font-black text-white mb-2 tracking-tight">Dein Profil</h2>
                <p className="text-slate-400 text-sm">Für präzise Trainingszonen und Empfehlungen.</p>
              </header>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Max. HF</label>
                  <input
                    name="hrMax"
                    type="number"
                    value={formData.hrMax}
                    onChange={handleChange}
                    className="w-full bg-dark-900/50 border border-slate-700 rounded-xl px-4 py-3 text-white text-center focus:ring-2 focus:ring-brand-500 outline-none"
                  />
                  <p className="text-[9px] text-slate-500 mt-1 text-center">BPM</p>
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Ruhe-HF</label>
                  <input
                    name="hrRest"
                    type="number"
                    value={formData.hrRest}
                    onChange={handleChange}
                    className="w-full bg-dark-900/50 border border-slate-700 rounded-xl px-4 py-3 text-white text-center focus:ring-2 focus:ring-brand-500 outline-none"
                  />
                  <p className="text-[9px] text-slate-500 mt-1 text-center">BPM</p>
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Gewicht</label>
                  <input
                    name="weight"
                    type="number"
                    value={formData.weight}
                    onChange={handleChange}
                    className="w-full bg-dark-900/50 border border-slate-700 rounded-xl px-4 py-3 text-white text-center focus:ring-2 focus:ring-brand-500 outline-none"
                  />
                  <p className="text-[9px] text-slate-500 mt-1 text-center">kg</p>
                </div>
              </div>

              <div className="bg-slate-800/50 rounded-xl p-4 text-sm text-slate-400">
                <p className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-brand-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  Schätzung: HF Max = 220 - Alter
                </p>
              </div>

              <div className="flex gap-4 pt-4">
                <button onClick={prevStep} className="flex-1 py-3 border border-slate-700 rounded-xl text-slate-400 hover:text-white hover:border-slate-600 transition-colors">
                  Zurück
                </button>
                <button onClick={nextStep} className="flex-1 py-3 bg-brand-600 hover:bg-brand-500 text-white font-bold rounded-xl transition-colors">
                  Weiter
                </button>
              </div>
            </div>
          )}

          {/* Step 4: Benchmark */}
          {step === 'benchmark' && (
            <form onSubmit={handleSubmit} className="space-y-6">
              <header className="mb-6">
                <div className="w-14 h-14 bg-gradient-to-tr from-emerald-600 to-emerald-400 text-white rounded-2xl flex items-center justify-center mb-6 shadow-lg shadow-emerald-500/20">
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                </div>
                <h2 className="text-3xl font-black text-white mb-2 tracking-tight">Kalibrierung</h2>
                <p className="text-slate-400 text-sm">Ein aktueller Wettkampf oder Testlauf für die Trainingsplanung.</p>
              </header>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Distanz</label>
                  <select
                    name="benchmarkDistance"
                    value={formData.benchmarkDistance}
                    onChange={handleChange}
                    className="w-full bg-dark-900/50 border border-slate-700 rounded-xl px-4 py-3 text-white focus:ring-2 focus:ring-brand-500 outline-none appearance-none"
                  >
                    <option value="5">5 km</option>
                    <option value="10">10 km</option>
                    <option value="21.1">Halbmarathon</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Zeit</label>
                  <input
                    name="benchmarkTime"
                    type="text"
                    value={formData.benchmarkTime}
                    onChange={handleChange}
                    placeholder="48:30"
                    className="w-full bg-dark-900/50 border border-slate-700 rounded-xl px-4 py-3 text-white text-center focus:ring-2 focus:ring-brand-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Datum</label>
                  <input
                    name="benchmarkDate"
                    type="date"
                    value={formData.benchmarkDate}
                    onChange={handleChange}
                    className="w-full bg-dark-900/50 border border-slate-700 rounded-xl px-4 py-3 text-white focus:ring-2 focus:ring-brand-500 outline-none"
                  />
                </div>
              </div>

              {stravaConnected && (
                <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-4 flex items-center gap-3">
                  <svg className="w-5 h-5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                  </svg>
                  <span className="text-sm text-emerald-300">Strava verbunden - wir analysieren automatisch deine letzten Läufe!</span>
                </div>
              )}

              <div className="flex gap-4 pt-4">
                <button type="button" onClick={prevStep} className="flex-1 py-3 border border-slate-700 rounded-xl text-slate-400 hover:text-white hover:border-slate-600 transition-colors">
                  Zurück
                </button>
                <button
                  type="submit"
                  className="flex-1 py-4 bg-gradient-to-r from-brand-600 to-brand-500 hover:from-brand-500 hover:to-brand-400 text-white font-black rounded-xl shadow-lg shadow-brand-500/20 hover:shadow-brand-500/40 transition-all flex items-center justify-center gap-2"
                >
                  <span>Plan erstellen</span>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default OnboardingModal;
