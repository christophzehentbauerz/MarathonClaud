
import { Activity } from '../types';

// Strava API Configuration
// In production, these would be environment variables
const STRAVA_CLIENT_ID = import.meta.env.VITE_STRAVA_CLIENT_ID || '';
const STRAVA_CLIENT_SECRET = import.meta.env.VITE_STRAVA_CLIENT_SECRET || '';
const STRAVA_REDIRECT_URI = import.meta.env.VITE_STRAVA_REDIRECT_URI || window.location.origin;

// OAuth URLs
const STRAVA_AUTH_URL = 'https://www.strava.com/oauth/authorize';
const STRAVA_TOKEN_URL = 'https://www.strava.com/oauth/token';
const STRAVA_API_URL = 'https://www.strava.com/api/v3';

// Storage keys
const TOKEN_KEY = 'strava_access_token';
const REFRESH_KEY = 'strava_refresh_token';
const EXPIRY_KEY = 'strava_token_expiry';
const ATHLETE_KEY = 'strava_athlete';

export interface StravaAthlete {
  id: number;
  firstname: string;
  lastname: string;
  profile: string;
  city?: string;
  country?: string;
}

export interface StravaActivity {
  id: number;
  name: string;
  distance: number;
  moving_time: number;
  elapsed_time: number;
  type: string;
  sport_type: string;
  start_date_local: string;
  average_heartrate?: number;
  max_heartrate?: number;
  suffer_score?: number;
}

/**
 * Get Strava OAuth URL
 */
export const getStravaAuthUrl = (): string | null => {
  if (!STRAVA_CLIENT_ID) {
    console.warn('Strava Client ID not configured');
    return null;
  }

  const params = new URLSearchParams({
    client_id: STRAVA_CLIENT_ID,
    redirect_uri: STRAVA_REDIRECT_URI,
    response_type: 'code',
    scope: 'read,activity:read_all',
    approval_prompt: 'auto'
  });

  return `${STRAVA_AUTH_URL}?${params.toString()}`;
};

/**
 * Initiates Strava OAuth flow (alias for getStravaAuthUrl)
 */
export const initiateStravaAuth = getStravaAuthUrl;

/**
 * Exchange authorization code for access token
 */
export const exchangeCodeForToken = async (code: string): Promise<{
  access_token: string;
  refresh_token: string;
  expires_at: number;
  athlete: StravaAthlete;
} | null> => {
  try {
    const response = await fetch(STRAVA_TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_id: STRAVA_CLIENT_ID,
        client_secret: STRAVA_CLIENT_SECRET,
        code,
        grant_type: 'authorization_code'
      })
    });

    if (!response.ok) throw new Error('Token exchange failed');

    const data = await response.json();

    // Store tokens
    localStorage.setItem(TOKEN_KEY, data.access_token);
    localStorage.setItem(REFRESH_KEY, data.refresh_token);
    localStorage.setItem(EXPIRY_KEY, data.expires_at.toString());
    localStorage.setItem(ATHLETE_KEY, JSON.stringify(data.athlete));

    return data;
  } catch (error) {
    console.error('Strava token exchange error:', error);
    return null;
  }
};

/**
 * Refresh expired access token
 */
export const refreshAccessToken = async (): Promise<string | null> => {
  const refreshToken = localStorage.getItem(REFRESH_KEY);
  if (!refreshToken) return null;

  try {
    const response = await fetch(STRAVA_TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_id: STRAVA_CLIENT_ID,
        client_secret: STRAVA_CLIENT_SECRET,
        refresh_token: refreshToken,
        grant_type: 'refresh_token'
      })
    });

    if (!response.ok) throw new Error('Token refresh failed');

    const data = await response.json();
    localStorage.setItem(TOKEN_KEY, data.access_token);
    localStorage.setItem(REFRESH_KEY, data.refresh_token);
    localStorage.setItem(EXPIRY_KEY, data.expires_at.toString());

    return data.access_token;
  } catch (error) {
    console.error('Strava token refresh error:', error);
    return null;
  }
};

/**
 * Get valid access token (refresh if needed)
 */
export const getAccessToken = async (): Promise<string | null> => {
  const token = localStorage.getItem(TOKEN_KEY);
  const expiry = localStorage.getItem(EXPIRY_KEY);

  if (!token || !expiry) return null;

  // Check if token is expired (with 5 min buffer)
  const expiryTime = parseInt(expiry) * 1000;
  if (Date.now() > expiryTime - 300000) {
    return refreshAccessToken();
  }

  return token;
};

/**
 * Check if user is connected to Strava
 */
export const isStravaConnected = (): boolean => {
  return !!localStorage.getItem(TOKEN_KEY);
};

/**
 * Get stored athlete info
 */
export const getStoredAthlete = (): StravaAthlete | null => {
  const data = localStorage.getItem(ATHLETE_KEY);
  return data ? JSON.parse(data) : null;
};

/**
 * Disconnect from Strava
 */
export const disconnectStrava = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REFRESH_KEY);
  localStorage.removeItem(EXPIRY_KEY);
  localStorage.removeItem(ATHLETE_KEY);
};

/**
 * Fetch activities from Strava API
 */
export const fetchStravaActivities = async (
  perPage: number = 30,
  page: number = 1
): Promise<StravaActivity[]> => {
  const token = await getAccessToken();
  if (!token) return [];

  try {
    const response = await fetch(
      `${STRAVA_API_URL}/athlete/activities?per_page=${perPage}&page=${page}`,
      {
        headers: { Authorization: `Bearer ${token}` }
      }
    );

    if (!response.ok) throw new Error('Failed to fetch activities');

    return response.json();
  } catch (error) {
    console.error('Strava activities fetch error:', error);
    return [];
  }
};

/**
 * Convert Strava activity to our Activity format
 */
export const convertStravaActivity = (strava: StravaActivity): Activity => {
  const distanceKm = strava.distance / 1000;
  const paceSeconds = strava.moving_time / distanceKm;
  const paceMin = Math.floor(paceSeconds / 60);
  const paceSec = Math.round(paceSeconds % 60);

  // Determine activity type based on name and metrics
  let type: Activity['type'] = 'easy';
  const nameLower = strava.name.toLowerCase();

  if (nameLower.includes('long') || distanceKm > 18) {
    type = 'long';
  } else if (nameLower.includes('interval') || nameLower.includes('speed')) {
    type = 'interval';
  } else if (nameLower.includes('tempo') || nameLower.includes('threshold')) {
    type = 'tempo';
  } else if (nameLower.includes('recovery') || nameLower.includes('easy')) {
    type = 'recovery';
  }

  // Calculate impact based on distance and intensity
  let impact = 'Normal';
  if (distanceKm > 15) impact = `Volumen +${(distanceKm / 10).toFixed(1)}%`;
  if (strava.suffer_score && strava.suffer_score > 100) impact = 'Hoch Intensiv';
  if (type === 'recovery') impact = 'Optimal Z2';

  const date = new Date(strava.start_date_local);
  const dateStr = date.toLocaleDateString('de-DE', { month: 'short', day: 'numeric' });

  return {
    id: strava.id.toString(),
    date: dateStr,
    name: strava.name,
    distance: Math.round(distanceKm * 10) / 10,
    pace: `${paceMin}:${paceSec.toString().padStart(2, '0')} /km`,
    type,
    impact,
    completed: true,
    heartRate: strava.average_heartrate
  };
};

/**
 * Fetch and convert all running activities
 */
export const syncStravaActivities = async (): Promise<Activity[]> => {
  const stravaActivities = await fetchStravaActivities(50);

  // Filter for running activities only
  const runningActivities = stravaActivities.filter(
    a => a.type === 'Run' || a.sport_type === 'Run'
  );

  return runningActivities.map(convertStravaActivity);
};

// Demo data for testing without Strava connection
export const getDemoActivities = (): Activity[] => [
  { id: '1', date: 'Jan 19', name: 'Sunday Long Run', distance: 22.5, pace: '5:15 /km', type: 'long', impact: 'Volumen +2.3%', completed: true, heartRate: 145 },
  { id: '2', date: 'Jan 17', name: 'Tempo Intervals', distance: 10.0, pace: '4:40 /km', type: 'interval', impact: 'VO2max Stimulus', completed: true, heartRate: 168 },
  { id: '3', date: 'Jan 15', name: 'Easy Recovery', distance: 8.2, pace: '6:10 /km', type: 'recovery', impact: 'Optimal Z2', completed: true, heartRate: 128 },
  { id: '4', date: 'Jan 13', name: 'Threshold Run', distance: 12.0, pace: '4:50 /km', type: 'tempo', impact: 'LT Entwicklung', completed: true, heartRate: 162 },
  { id: '5', date: 'Jan 12', name: 'Easy Shake-out', distance: 5.5, pace: '5:45 /km', type: 'easy', impact: 'Recovery', completed: true, heartRate: 125 },
  { id: '6', date: 'Jan 10', name: 'Hill Repeats', distance: 8.0, pace: '5:20 /km', type: 'interval', impact: 'Kraft +', completed: true, heartRate: 158 },
  { id: '7', date: 'Jan 21', name: 'Threshold Session', distance: 14.0, pace: '4:45 /km', type: 'tempo', impact: 'Key Workout', completed: false },
  { id: '8', date: 'Jan 22', name: 'Recovery Jog', distance: 6.0, pace: '6:00 /km', type: 'easy', impact: 'Active Recovery', completed: false },
];
