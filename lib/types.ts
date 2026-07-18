export type Role = "fan" | "staff" | "accessibility" | "command";
export type Language = "en" | "es" | "fr";
export type Scenario =
  | "normal"
  | "lift-failure"
  | "gate-surge"
  | "full-demo";

export type Severity = "info" | "medium" | "high" | "critical";
export type AssistantMode = "on-device" | "fallback";
export type AssistantAvailability =
  | "available"
  | "downloadable"
  | "downloading"
  | "unavailable";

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
  | {
      type: "MODIFY_RECOMMENDATION";
      summary: string;
      actions: string[];
      now: string;
    }
  | { type: "UPDATE_TASK"; taskId: string; now: string }
  | { type: "PUBLISH_ACCESSIBLE_ROUTE"; now: string }
  | { type: "CONTACT_VOLUNTEER"; now: string }
  | { type: "RESOLVE_LIFT_INCIDENT"; now: string }
  | { type: "RESET"; now: string };

export interface AssistantReply {
  intent: string;
  text: string;
  sourceIds: string[];
  confidence: number;
  actions: string[];
  mode: AssistantMode;
  situation: string;
  expectedOutcome: string;
  limitations: string;
}

export interface SanitizedOperationalContext {
  scenario: Scenario;
  matchPhase: string;
  liftL2: "available" | "unavailable";
  northGateOccupancy: number;
  activeIncidentCount: number;
  recommendationStatus: Recommendation["status"] | "none";
}

export interface AssistantRequest {
  role: Role;
  language: Language;
  question: string;
  context: SanitizedOperationalContext;
  simpleLanguage?: boolean;
}

export interface IncidentDraft {
  category:
    | "Accessibility obstruction"
    | "Crowd congestion"
    | "Volunteer support request";
  location: "Lift L2 · West Concourse" | "Gate C";
  priority: Extract<Severity, "medium" | "high">;
  accessibilityImpact: boolean;
  assignedRole: "Accessibility-trained volunteer" | "Venue volunteer";
  procedure:
    | "PRO-03 · Lift failure and accessible-route disruption"
    | "PRO-01 · Crowd congestion response";
}

export interface AssistantProvider {
  readonly kind: AssistantMode;
  availability(): Promise<AssistantAvailability>;
  respond(
    request: AssistantRequest,
    signal?: AbortSignal,
  ): Promise<AssistantReply>;
  classifyIncident(
    description: string,
    context: SanitizedOperationalContext,
    signal?: AbortSignal,
  ): Promise<IncidentDraft>;
}

export type CaptureKind = "audio" | "video" | "photo" | "location";

export interface CaptureRecord {
  id: string;
  kind: CaptureKind;
  label: string;
  mimeType: string;
  size: number;
  createdAt: string;
  description?: string;
  blob: Blob;
}

export interface AccessibilityPreferences {
  highContrast: boolean;
  largeText: boolean;
  reducedMotion: boolean;
  simpleLanguage: boolean;
}
