import type { Language, OperationalState } from "./types";

export const FAN_PROFILES = [
  {
    id: "sofia",
    name: "Sofia Martinez",
    language: "es" as Language,
    seat: "Section 118",
    gate: "Gate C",
    currentLocation: "East Concourse",
    note: "Vegetarian · arriving by train",
  },
  {
    id: "james",
    name: "James Wilson",
    language: "en" as Language,
    seat: "Section 210",
    gate: "Accessible Gate A",
    currentLocation: "Gate C",
    note: "Wheelchair user · step-free route",
  },
  {
    id: "camille",
    name: "Camille Laurent",
    language: "fr" as Language,
    seat: "Section 105",
    gate: "Gate B",
    currentLocation: "North Gate Zone",
    note: "Sensory-sensitive · quiet route",
  },
] as const;

export const QUICK_PROMPTS: Record<string, string[]> = {
  fan: [
    "Where can I get vegetarian food before kickoff?",
    "Guide me to Section 210 without stairs.",
    "Where is the nearest accessible restroom?",
  ],
  staff: [
    "Lift L2 has stopped working and two wheelchair users are waiting.",
    "What is the approved lift failure procedure?",
    "Translate the fan update into French.",
  ],
  accessibility: [
    "Which accessible routes are affected?",
    "Find a quiet step-free route to Section 210.",
    "Assign an accessibility volunteer.",
  ],
  command: [
    "What requires immediate attention?",
    "How should we respond to the Gate B surge?",
    "Summarize what the next shift should know.",
  ],
};

export const GUIDED_STEPS = [
  {
    title: "Meet Sofia",
    detail: "Find vegetarian food and reach Section 118 before kickoff.",
    role: "fan",
  },
  {
    title: "Plan James's route",
    detail: "Create a wheelchair-accessible route from Gate C.",
    role: "accessibility",
  },
  {
    title: "Trigger Lift L2 failure",
    detail: "Watch one event update every connected role.",
    role: "command",
  },
  {
    title: "File the staff report",
    detail: "Classify the incident and cite the approved procedure.",
    role: "staff",
  },
  {
    title: "Reroute James",
    detail: "Use Lift L3 and explain the four-minute delay.",
    role: "fan",
  },
  {
    title: "Trigger Gate B surge",
    detail: "Simulate a train arrival and 92% gate demand.",
    role: "command",
  },
  {
    title: "Approve the response",
    detail: "Keep the operator in control of a safety-relevant action.",
    role: "command",
  },
  {
    title: "Generate handover",
    detail: "Summarize incidents, actions, and unresolved risks.",
    role: "command",
  },
] as const;

export function createInitialState(now = new Date().toISOString()): OperationalState {
  return {
    scenario: "normal",
    matchPhase: "Pre-match · T−42 min",
    simulatedTime: "17:18",
    zones: {
      north: {
        id: "north",
        name: "North Gate",
        occupancy: 68,
        capacity: 100,
        queueMinutes: 8,
        status: "watch",
      },
      south: {
        id: "south",
        name: "South Gate",
        occupancy: 42,
        capacity: 100,
        queueMinutes: 4,
        status: "normal",
      },
      east: {
        id: "east",
        name: "East Concourse",
        occupancy: 57,
        capacity: 100,
        queueMinutes: 6,
        status: "normal",
      },
      west: {
        id: "west",
        name: "West Concourse",
        occupancy: 51,
        capacity: 100,
        queueMinutes: 5,
        status: "normal",
      },
      transport: {
        id: "transport",
        name: "Transport Hub",
        occupancy: 64,
        capacity: 100,
        queueMinutes: 9,
        status: "watch",
      },
    },
    lifts: {
      L1: "available",
      L2: "available",
      L3: "available",
      L4: "available",
    },
    incidents: [
      {
        id: "INC-1041",
        category: "Signage problem",
        location: "East Concourse",
        description: "Temporary directional sign has rotated away from Gate D.",
        priority: "medium",
        status: "assigned",
        accessibilityImpact: false,
        assignedTo: "Maya Chen",
        procedure: "PRO-18 · Equipment and signage failure",
        createdAt: now,
      },
    ],
    alerts: [],
    tasks: [
      {
        id: "TASK-88",
        title: "Reset Gate D directional sign",
        zone: "East Concourse",
        assignee: "Maya Chen",
        status: "in-progress",
      },
    ],
    recommendation: null,
    audit: [
      {
        id: "AUD-1",
        actor: "Demo simulator",
        action: "Normal Matchday scenario loaded",
        timestamp: now,
      },
    ],
  };
}

export const COPY = {
  en: {
    ask: "Ask OneVenue",
    send: "Send",
    demo: "Demo mode · simulated data",
    route: "Your route",
    alerts: "Alerts",
  },
  es: {
    ask: "Preguntar a OneVenue",
    send: "Enviar",
    demo: "Modo demo · datos simulados",
    route: "Tu ruta",
    alerts: "Alertas",
  },
  fr: {
    ask: "Demander à OneVenue",
    send: "Envoyer",
    demo: "Mode démo · données simulées",
    route: "Votre itinéraire",
    alerts: "Alertes",
  },
} as const;
