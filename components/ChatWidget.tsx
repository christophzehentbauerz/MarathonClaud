
import React, { useState, useRef, useEffect } from 'react';
import { UserProfile, Message } from '../types';
import { chatWithCoach } from '../services/geminiService';

interface ChatWidgetProps {
  profile: UserProfile;
  onUpdateSchedule: (availableDays: number[], longRunDay: number) => void;
}

const ChatWidget: React.FC<ChatWidgetProps> = ({ profile, onUpdateSchedule }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false); // State for window size
  const [messages, setMessages] = useState<Message[]>([
    { role: 'model', text: `Hi ${profile.name}! Wie läuft das Training? Ich kann deinen Plan jederzeit anpassen. Sag mir einfach Bescheid (z.B. "Ich kann nur Di und Fr laufen").` }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping, isOpen, isExpanded]);

  // Enhanced Intent Detection for Schedule Changes
  const detectIntent = (text: string): boolean => {
    const lower = text.toLowerCase();
    
    // Day mappings
    const dayMap: Record<string, number> = {
        'so': 0, 'son': 0, 'sonntag': 0, 'sunday': 0,
        'mo': 1, 'mon': 1, 'montag': 1, 'monday': 1,
        'di': 2, 'die': 2, 'dienstag': 2, 'tuesday': 2,
        'mi': 3, 'mit': 3, 'mittwoch': 3, 'wednesday': 3,
        'do': 4, 'don': 4, 'donnerstag': 4, 'thursday': 4,
        'fr': 5, 'fre': 5, 'freitag': 5, 'friday': 5,
        'sa': 6, 'sam': 6, 'samstag': 6, 'saturday': 6,
    };

    // 1. Detect "Long Run" rescheduling
    if (lower.includes('long run') || lower.includes('langer lauf')) {
        for (const [key, val] of Object.entries(dayMap)) {
            if (lower.includes(key)) {
                // Default others to common running days, just shift Long Run
                onUpdateSchedule([1, 2, 3, 4, 6, 0], val);
                
                const confirmMsg: Message = { 
                    role: 'model', 
                    text: `Verstanden! Dein **Long Run** ist jetzt am **${key.charAt(0).toUpperCase() + key.slice(1)}**. Ich habe den Rest der Woche angepasst.` 
                };
                setMessages(prev => [...prev, confirmMsg]);
                return true; 
            }
        }
    }

    // 2. Detect "Availability" / "Only run on X and Y"
    if (lower.includes('nur') || lower.includes('only') || lower.includes('kann') || lower.includes('can')) {
        const foundDays = new Set<number>();
        
        // Split by words to avoid matching substrings incorrectly
        const words = lower.replace(/[,.]/g, ' ').split(/\s+/);
        
        words.forEach(word => {
            if (dayMap[word] !== undefined) {
                foundDays.add(dayMap[word]);
            }
        });

        if (foundDays.size > 0) {
            const daysArr = Array.from(foundDays);
            // Heuristic: If user specifies days, assume the last one or Sunday is Long Run, 
            // unless specified otherwise. Let's just pick the last available day as Long Run for simplicity.
            const newLongRun = daysArr.includes(0) ? 0 : daysArr[daysArr.length - 1];
            
            onUpdateSchedule(daysArr, newLongRun);

            const dayNames = daysArr.map(d => Object.keys(dayMap).find(key => dayMap[key] === d)).filter(Boolean);
            
            const confirmMsg: Message = { 
                role: 'model', 
                text: `Alles klar. Ich habe deinen Plan komplett umgebaut. Trainingstage: **${daysArr.length} pro Woche**. Viel Erfolg!` 
            };
            setMessages(prev => [...prev, confirmMsg]);
            return true;
        }
    }

    return false;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isTyping) return;

    const userText = input;
    const userMsg: Message = { role: 'user', text: userText };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    const handled = detectIntent(userText);

    if (!handled) {
        const response = await chatWithCoach(profile, messages, userText);
        setMessages(prev => [...prev, { role: 'model', text: response }]);
    }
    
    setIsTyping(false);
  };

  // Helper to format text with bolding and newlines
  const renderFormattedText = (text: string) => {
    return text.split('\n').map((line, i) => {
      // Handle simple bolding with **text**
      const parts = line.split(/(\*\*.*?\*\*)/g);
      return (
        <p key={i} className={`min-h-[1em] ${i > 0 ? 'mt-2' : ''}`}>
          {parts.map((part, j) => {
            if (part.startsWith('**') && part.endsWith('**')) {
              return <strong key={j} className="font-bold text-white">{part.slice(2, -2)}</strong>;
            }
            return part;
          })}
        </p>
      );
    });
  };

  // Close chat when clicking outside
  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      setIsOpen(false);
      setIsExpanded(false);
    }
  };

  return (
    <>
      {/* Backdrop for non-expanded state - closes chat on click */}
      {isOpen && !isExpanded && (
        <div
          className="fixed inset-0 z-[140]"
          onClick={() => setIsOpen(false)}
        />
      )}

      <div
        className={`fixed z-[150] flex flex-col items-end transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${isExpanded ? 'inset-0 p-4 md:p-10 flex justify-center items-center bg-black/60 backdrop-blur-sm' : 'bottom-6 right-6 pointer-events-none'}`}
        onClick={isExpanded ? handleBackdropClick : undefined}
      >

      {/* Chat Window */}
      <div
        className={`
            pointer-events-auto bg-dark-900/95 backdrop-blur-xl border border-slate-700/50 rounded-[2rem] shadow-2xl flex flex-col overflow-hidden transition-all duration-500 cubic-bezier(0.16, 1, 0.3, 1) origin-bottom-right
            ${isOpen ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-90 translate-y-8 pointer-events-none'}
            ${isExpanded
                ? 'w-full h-full md:w-[900px] md:h-[85vh] max-h-[95vh] rounded-[1.5rem]'
                : 'w-[95vw] md:w-[450px] h-[70vh] max-h-[600px] mb-4'
            }
        `}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-dark-800 to-dark-900 p-6 border-b border-slate-700/50 flex items-center justify-between shrink-0 cursor-pointer" onClick={() => !isExpanded && setIsExpanded(true)}>
          <div className="flex items-center gap-4">
            <div className="relative">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center text-white shadow-lg shadow-brand-500/20">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.384-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" /></svg>
                </div>
                <div className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-emerald-500 border-2 border-dark-900 rounded-full"></div>
            </div>
            <div>
                <h3 className="font-black text-white text-lg leading-tight">Coach AI</h3>
                <p className="text-xs font-bold text-brand-400 uppercase tracking-widest">Online</p>
            </div>
          </div>
          
          <div className="flex gap-2">
            {/* Expand / Collapse Button */}
            <button 
                onClick={(e) => { e.stopPropagation(); setIsExpanded(!isExpanded); }}
                className="w-8 h-8 rounded-full bg-slate-800/50 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition-colors"
                title={isExpanded ? "Verkleinern" : "Vergrößern"}
            >
                {isExpanded ? (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 9L4 4m0 0l5 0m-5 0l0 5M15 15l5 5m0 0l-5 0m5 0l0-5" /></svg>
                ) : (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" /></svg>
                )}
            </button>
            {/* Close Button */}
            <button 
                onClick={(e) => { e.stopPropagation(); setIsOpen(false); setIsExpanded(false); }} 
                className="w-8 h-8 rounded-full bg-slate-800/50 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition-colors"
            >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>
        </div>

        {/* Messages Area */}
        <div ref={scrollRef} className="flex-1 p-6 overflow-y-auto space-y-6 bg-dark-900/50 scroll-smooth">
          {/* Intro Timestamp */}
          <div className="text-center">
            <span className="text-[10px] font-bold text-slate-600 uppercase tracking-widest bg-dark-800 px-3 py-1 rounded-full">Heute</span>
          </div>

          {messages.map((m, i) => (
            <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div 
                className={`max-w-[85%] p-5 rounded-3xl text-[15px] leading-relaxed shadow-sm ${
                    m.role === 'model' 
                    ? 'bg-dark-800 border border-slate-700/50 text-slate-300 rounded-tl-none' 
                    : 'bg-brand-600 text-white rounded-tr-none font-medium'
                }`}
              >
                {renderFormattedText(m.text)}
              </div>
            </div>
          ))}
          
          {isTyping && (
             <div className="flex justify-start">
                <div className="bg-dark-800 border border-slate-700/50 rounded-3xl rounded-tl-none p-5 flex gap-1.5 items-center">
                    <div className="w-1.5 h-1.5 bg-slate-500 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                    <div className="w-1.5 h-1.5 bg-slate-500 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                    <div className="w-1.5 h-1.5 bg-slate-500 rounded-full animate-bounce"></div>
                </div>
             </div>
          )}
        </div>

        {/* Input Area */}
        <form onSubmit={handleSubmit} className="p-4 bg-dark-900 border-t border-slate-800 shrink-0">
          <div className="relative flex items-center gap-2">
            <input 
              type="text" 
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="flex-1 bg-dark-800 border border-slate-700 rounded-xl px-5 py-4 text-sm text-white focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 placeholder-slate-500 transition-all shadow-inner" 
              placeholder="z.B. 'Ich kann nur Di und Fr laufen'..." 
            />
            <button 
                type="submit" 
                disabled={!input.trim() || isTyping}
                className="p-4 bg-brand-600 hover:bg-brand-500 disabled:bg-slate-800 disabled:text-slate-600 text-white rounded-xl transition-all shadow-lg shadow-brand-600/20 active:scale-95 flex items-center justify-center"
            >
              <svg className="w-5 h-5 transform rotate-90" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>
            </button>
          </div>
        </form>
      </div>

      {/* Floating Toggle Button (Hidden when expanded) */}
      {!isExpanded && (
          <button 
            onClick={() => setIsOpen(!isOpen)}
            className={`pointer-events-auto group flex items-center gap-3 pr-2 transition-all duration-300 ${isOpen ? '' : 'hover:-translate-y-1'}`}
          >
            <span className={`bg-dark-800 text-white text-xs font-bold px-3 py-1.5 rounded-lg border border-slate-700 shadow-xl transition-all duration-300 ${isOpen ? 'opacity-0 translate-x-4' : 'opacity-100 translate-x-0'}`}>
                Frag den Coach
            </span>
            <div className="w-16 h-16 bg-brand-600 hover:bg-brand-500 text-white rounded-full shadow-2xl shadow-brand-600/40 flex items-center justify-center transition-all hover:scale-105 active:scale-95 border-4 border-dark-900">
                {isOpen ? (
                    <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
                ) : (
                    <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" /></svg>
                )}
            </div>
          </button>
      )}
    </div>
    </>
  );
};

export default ChatWidget;
