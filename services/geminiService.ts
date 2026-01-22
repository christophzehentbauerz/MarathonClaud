
import { UserProfile, Message, Activity } from "../types";

// Lazy-loaded AI instance to prevent crash without API key
let ai: any = null;

const getAI = async () => {
  if (ai) return ai;
  try {
    const { GoogleGenAI } = await import("@google/genai");
    const apiKey = typeof process !== 'undefined' && process.env?.API_KEY
      ? process.env.API_KEY
      : (window as any).process?.env?.API_KEY || '';

    if (!apiKey) {
      console.warn("No Gemini API key configured");
      return null;
    }

    ai = new GoogleGenAI({ apiKey });
    return ai;
  } catch (error) {
    console.warn("Failed to initialize Gemini:", error);
    return null;
  }
};

export const getCoachInsight = async (profile: UserProfile): Promise<string> => {
  try {
    const client = await getAI();
    if (!client) return "Konsistenz ist der Schlüssel. Halte das Volumen hoch, aber achte auf deinen Ruhepuls.";

    const response = await client.models.generateContent({
      model: 'gemini-2.0-flash',
      contents: `Generate a single, elite coaching insight for:
      Athlete: ${profile.name}
      Goal: ${profile.raceName} (${profile.goalTime})
      Stats: HR Max ${profile.hrMax}, Rest ${profile.hrRest}, Weight ${profile.weight}kg.
      Calibration: Recent ${profile.benchmarkDistance}km run in ${profile.benchmarkTime}.

      Regeln:
      1. Sprich ${profile.name} direkt an (Du).
      2. Max 25 Wörter. Extrem kurz.
      3. Fokus: VDOT, Threshold oder Tapering.
      4. Ausgabe auf Deutsch.`,
      config: {
        systemInstruction: "You are a professional marathon coach. Be concise, data-driven, and direct. No fluff.",
      }
    });
    return response.text || "Dein aerober Basisaufbau ist solide. Fokus jetzt: Laktatschwelle stabilisieren.";
  } catch (error) {
    console.warn("Gemini Service Error:", error);
    return "Konsistenz ist der Schlüssel. Halte das Volumen hoch, aber achte auf deinen Ruhepuls.";
  }
};

export const getRacePrediction = async (profile: UserProfile, activities: Activity[]): Promise<string> => {
    try {
        const client = await getAI();
        if (!client) return profile.goalTime;

        const completedRuns = activities.filter(a => a.completed);
        const lastRuns = completedRuns.slice(-5).map(r => `${r.distance}km in ${r.pace}, HR: ${r.heartRate || 'N/A'}`).join('\n');

        const response = await client.models.generateContent({
          model: 'gemini-2.0-flash',
          contents: `Du bist ein Marathon-Algorithmus.

          ZIEL: ${profile.goalTime}

          LETZTE LÄUFE:
          ${lastRuns}

          AUFGABE:
          Berechne eine realistische aktuelle Marathon-Prognose basierend auf diesen Daten.
          Gib NUR die Zeit im Format HH:MM:SS zurück. Nichts anderes.
          Wenn Daten fehlen oder schlecht sind, schätze konservativ.`,
          config: {
            temperature: 0.2,
          }
        });

        const text = response.text?.trim() || "";
        if (text.match(/^\d{1,2}:\d{2}:\d{2}$/)) {
            return text;
        }
        return profile.goalTime;
    } catch (e) {
        console.warn("Prediction Error", e);
        return profile.goalTime;
    }
};

export const evaluateActivity = async (profile: UserProfile, activity: Activity): Promise<string> => {
  try {
    const client = await getAI();
    if (!client) return `**✅ Gut:** Lauf absolviert - ${activity.distance}km geschafft.\n**⚠️ Verbesserung:** Mehr Pulsdaten sammeln für bessere Analyse.\n**🔜 Nächster Fokus:** Leichten Erholungslauf einplanen.\n**📊 Trainingseffekt:** Aerobe Basis gestärkt.`;

    // Calculate training zones for context
    const hrReserve = profile.hrMax - profile.hrRest;
    const zone2Max = Math.round(profile.hrRest + hrReserve * 0.7);
    const zone3Max = Math.round(profile.hrRest + hrReserve * 0.8);
    const zone4Max = Math.round(profile.hrRest + hrReserve * 0.9);

    // Determine intensity zone if HR available
    let intensityZone = "unbekannt";
    if (activity.heartRate) {
      if (activity.heartRate < zone2Max) intensityZone = "Zone 2 (Aerob)";
      else if (activity.heartRate < zone3Max) intensityZone = "Zone 3 (Tempo)";
      else if (activity.heartRate < zone4Max) intensityZone = "Zone 4 (Schwelle)";
      else intensityZone = "Zone 5 (VO2max)";
    }

    const response = await client.models.generateContent({
      model: 'gemini-2.0-flash',
      contents: `DETAILLIERTE LAUFANALYSE:

      ATHLET PROFIL:
      - Name: ${profile.name}
      - MaxHR: ${profile.hrMax} bpm
      - RuheHR: ${profile.hrRest} bpm
      - Ziel: ${profile.raceName} in ${profile.goalTime}

      TRAINING HEUTE:
      - Distanz: ${activity.distance} km
      - Pace: ${activity.pace}
      - Typ: ${activity.type}
      - Herzfrequenz: ${activity.heartRate ? activity.heartRate + ' bpm (' + intensityZone + ')' : 'Nicht erfasst'}
      - Subjektives Gefühl: ${activity.userReadiness ? activity.userReadiness + '/10' : 'Nicht angegeben'}

      TRAININGSZONEN:
      - Zone 2 (Aerob): bis ${zone2Max} bpm
      - Zone 3 (Tempo): ${zone2Max}-${zone3Max} bpm
      - Zone 4 (Schwelle): ${zone3Max}-${zone4Max} bpm
      - Zone 5 (VO2max): über ${zone4Max} bpm

      AUFGABE:
      Erstelle eine ausführliche, professionelle Trainingsanalyse mit genau 5 Punkten.
      Nutze Markdown für Formatierung. Sei präzise aber informativ.

      STRUKTUR (GENAU EINHALTEN):
      **✅ Gut:** [Was lief physiologisch stark? Beziehe dich auf konkrete Zahlen]
      **⚠️ Verbesserung:** [Konstruktive Kritik basierend auf den Daten]
      **🔜 Nächster Fokus:** [Konkrete Anweisung für die nächste Einheit]
      **📊 Trainingseffekt:** [Welche Anpassung wird der Körper vornehmen?]
      **💡 Tipp:** [Ein praktischer Coaching-Tipp passend zum Lauftyp]

      REGELN:
      - Keine erfundenen Details (z.B. keine "Splits" wenn nur Durchschnitt bekannt)
      - Beziehe dich auf die realen Zahlen
      - Sprache: Deutsch, professionell aber motivierend
      - Wenn HR fehlt, sage das und empfehle HR-Tracking`,
      config: {
        temperature: 0.6,
      }
    });
    return response.text || `**✅ Gut:** ${activity.distance}km absolviert - solide Grundlage.\n**⚠️ Verbesserung:** Pulsüberwachung für präzisere Analyse.\n**🔜 Nächster Fokus:** Erholungseinheit morgen.\n**📊 Trainingseffekt:** Aerobe Kapazität gestärkt.\n**💡 Tipp:** Trinke innerhalb von 30min nach dem Lauf.`;
  } catch (error) {
    console.warn("Gemini Evaluation Error:", error);
    return `**✅ Gut:** Lauf absolviert - ${activity.distance}km geschafft.\n**⚠️ Verbesserung:** Mehr Pulsdaten sammeln.\n**🔜 Nächster Fokus:** Regeneration priorisieren.\n**📊 Trainingseffekt:** Aerobe Basis gestärkt.\n**💡 Tipp:** Dehnen nicht vergessen.`;
  }
};

export const chatWithCoach = async (profile: UserProfile, history: Message[], newMessage: string): Promise<string> => {
  try {
    const client = await getAI();
    if (!client) return "Ich kann gerade keine Verbindung zu meinen Servern herstellen. Halte dich an den Basisplan.";

    const chat = client.chats.create({
      model: 'gemini-2.0-flash',
      config: {
        systemInstruction: `Du bist der professionelle, persönliche Marathon-Coach für ${profile.name}.

        DEIN STIL:
        1. **Kurz & Prägnant**: Keine langen Absätze. Komm sofort zum Punkt.
        2. **Strukturiert**: Nutze Aufzählungszeichen (-) und Fettungen (**Wort**) für Übersichtlichkeit.
        3. **Persönlich**: Sprich den Athleten IMMER mit "${profile.name}" an. Nie "Läufer".
        4. **Datenbasiert**: Argumentiere mit physiologischer Last, Erholung und Adaption.

        DEIN WISSEN:
        - Ziel: ${profile.raceName} in ${profile.goalTime}
        - Aktueller Stand: ${profile.benchmarkDistance}km in ${profile.benchmarkTime}
        - HR Max: ${profile.hrMax} bpm

        BEISPIEL ANTWORT:
        "Hey ${profile.name}, gute Frage.

        Deine aktuelle Müdigkeit ist normal für die **Base Phase**.
        - Reduziere die Intensität morgen um 10%.
        - Fokus auf Zone 2 Puls (<${Math.round(profile.hrMax * 0.75)} bpm).

        Bleib dran!"
        `,
      },
    });

    const response = await chat.sendMessage({ message: newMessage });
    return response.text || "Verbindung instabil. Fokus auf Regeneration.";
  } catch (error) {
    console.warn("Gemini Chat Error:", error);
    return "Ich kann gerade keine Verbindung zu meinen Servern herstellen. Halte dich an den Basisplan.";
  }
};
