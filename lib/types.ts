export type Role = "fan" | "staff" | "accessibility" | "command";
export type Language = "en" | "es" | "fr";
export type Scenario =
  | "normal"
  | "lift-failure"
  | "gate-surge"
  | "full-demo";

export type Severity = "info" | "medium" | "high" | "critical";

export interface Zone {
  id: string;
  name: string;
  occupancy: number;
  capacity: number;
  queueMinutes: number;
  status: "normal" | "watch" | "congested";
}

export interface Incident {
  id: string;
  category: string;
  location: string;
  description: string;
  priority: Severity;
  status: "open" | "assigned" | "resolved";
  accessibilityImpact: boolean;
  assignedTo?: string;
  procedure: string;
  createdAt: string;
}

export interface Alert {
  id: string;
  severity: Severity;
  audience: string;
  message: Record<Language, string>;
  createdAt: string;
}

export interface StaffTask {
  id: string;
  title: string;
  zone: string;
  assignee: string;
  status: "assigned" | "in-progress" | "complete";
}

export interface Recommendation {
  id: string;
  title: string;
  summary: string;
  confidence: number;
  status: "pending" | "approved" | "rejected";
  actions: string[];
  procedure: string;
}

export interface AuditEntry {
  id: string;
  actor: string;
  action: string;
  timestamp: string;
}

export interface OperationalState {
  scenario: Scenario;
  matchPhase: string;
  simulatedTime: string;
  zones: Record<string, Zone>;
  lifts: Record<string, "available" | "unavailable">;
  incidents: Incident[];
  alerts: Alert[];
  tasks: StaffTask[];
  recommendation: Recommendation | null;
  audit: AuditEntry[];
}

export type StadiumAction =
  | { type: "TRIGGER_LIFT_FAILURE"; now: string }
  | { type: "TRIGGER_GATE_SURGE"; now: string }
  | { type: "REPORT_INCIDENT"; incident: Incident; now: string }
  | { type: "APPROVE_RECOMMENDATION"; now: string }
  | { type: "RESOLVE_LIFT_INCIDENT"; now: string }
  | { type: "RESET"; now: string };

export interface AssistantReply {
  intent: string;
  text: string;
  source: string;
  confidence: number;
  actions: string[];
}

export type CaptureKind = "audio" | "video" | "photo" | "location";

export interface CaptureRecord {
  id: string;
  kind: CaptureKind;
  label: string;
  mimeType: string;
  size: number;
  createdAt: string;
  blob: Blob;
}

export interface AccessibilityPreferences {
  highContrast: boolean;
  largeText: boolean;
  reducedMotion: boolean;
  simpleLanguage: boolean;
}
