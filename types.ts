
export enum View {
  DASHBOARD = 'dashboard',
  PLAN = 'plan',
  ANALYSIS = 'analysis'
}

export interface UserProfile {
  name: string;
  raceName: string;
  raceDate: string;
  goalTime: string;
  hrMax: number;
  hrRest: number;
  weight: number;
  benchmarkDistance: string;
  benchmarkTime: string;
  benchmarkDate: string;
  stravaConnected: boolean;
}

export interface Activity {
  id: string;
  date: string;
  name: string;
  distance: number;
  pace: string;
  type: 'easy' | 'interval' | 'long' | 'tempo' | 'recovery';
  impact: string;
  completed: boolean;
  heartRate?: number;
  userReadiness?: number; // New field for user input (1-10)
}

export interface Message {
  role: 'user' | 'model';
  text: string;
}
