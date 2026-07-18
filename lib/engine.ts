import { createInitialState } from "./mock-data";
import type {
  AssistantReply,
  Incident,
  Language,
  OperationalState,
  Role,
  StadiumAction,
} from "./types";

function audit(actor: string, action: string, timestamp: string) {
  return {
    id: `AUD-${timestamp}-${action.slice(0, 8)}`,
    actor,
    action,
    timestamp,
  };
}

export function stadiumReducer(
  state: OperationalState,
  action: StadiumAction,
): OperationalState {
  switch (action.type) {
    case "TRIGGER_LIFT_FAILURE": {
      if (state.lifts.L2 === "unavailable") return state;
      const incident: Incident = {
        id: "INC-1042",
        category: "Accessibility obstruction",
        location: "Lift L2 · West Concourse",
        description:
          "Lift L2 is unavailable. Two wheelchair users are waiting nearby.",
        priority: "high",
        status: "assigned",
        accessibilityImpact: true,
        assignedTo: "Jordan Okafor",
        procedure: "PRO-03 · Lift failure and accessible-route disruption",
        createdAt: action.now,
      };
      return {
        ...state,
        scenario: "lift-failure",
        lifts: { ...state.lifts, L2: "unavailable" },
        incidents: [incident, ...state.incidents],
        tasks: [
          {
            id: "TASK-89",
            title: "Assist waiting fans and verify Lift L3 route",
            zone: "West Concourse",
            assignee: "Jordan Okafor",
            status: "assigned",
          },
          ...state.tasks,
        ],
        alerts: [
          {
            id: "ALT-L2",
            severity: "high",
            audience: "Fans using step-free routes",
            message: {
              en: "Lift L2 is unavailable. Your route now uses Lift L3 and adds about four minutes.",
              es: "El ascensor L2 no está disponible. Su ruta ahora usa el ascensor L3 y añade unos cuatro minutos.",
              fr: "L'ascenseur L2 est indisponible. Votre itinéraire passe par L3 et ajoute environ quatre minutes.",
            },
            createdAt: action.now,
          },
          ...state.alerts,
        ],
        recommendation: {
          id: "REC-L2",
          title: "Protect the accessible route through West Concourse",
          summary:
            "Deploy a trained volunteer to Lift L3, reroute affected fans, and publish a multilingual accessibility notice.",
          confidence: 94,
          status: "pending",
          actions: [
            "Confirm Lift L3 is operational",
            "Deploy one accessibility-trained volunteer",
            "Reroute step-free journeys",
            "Publish English, Spanish, and French notices",
          ],
          procedure: "PRO-03 · Lift failure and accessible-route disruption",
        },
        audit: [
          audit("Demo simulator", "Lift L2 failure triggered", action.now),
          ...state.audit,
        ],
      };
    }
    case "TRIGGER_GATE_SURGE": {
      const gateIncident: Incident = {
        id: "INC-1043",
        category: "Crowd congestion",
        location: "Gate B · North Gate Zone",
        description:
          "Train arrival increased Gate B demand to 92% of operational capacity.",
        priority: "high",
        status: "open",
        accessibilityImpact: false,
        procedure: "PRO-01 · Crowd congestion response",
        createdAt: action.now,
      };
      return {
        ...state,
        scenario: "gate-surge",
        zones: {
          ...state.zones,
          north: {
            ...state.zones.north,
            occupancy: 92,
            queueMinutes: 18,
            status: "congested",
          },
          transport: {
            ...state.zones.transport,
            occupancy: 84,
            queueMinutes: 14,
            status: "congested",
          },
        },
        incidents: [
          gateIncident,
          ...state.incidents.filter((item) => item.id !== gateIncident.id),
        ],
        recommendation: {
          id: "REC-GATE-B",
          title: "Redirect Section 200 arrivals before Gate B exceeds capacity",
          summary:
            "Open Gate C for Section 200 ticket holders, deploy two volunteers to Junction B3, and notify affected fans.",
          confidence: 91,
          status: "pending",
          actions: [
            "Open Gate C for Section 200",
            "Deploy two volunteers to Junction B3",
            "Update wayfinding and fan messages",
            "Review demand again in eight minutes",
          ],
          procedure: "PRO-01 · Crowd congestion response",
        },
        audit: [
          audit("Demo simulator", "Train arrival and Gate B surge triggered", action.now),
          ...state.audit,
        ],
      };
    }
    case "REPORT_INCIDENT":
      return {
        ...state,
        incidents: [
          action.incident,
          ...state.incidents.filter((item) => item.id !== action.incident.id),
        ],
        audit: [
          audit("Volunteer portal", `Incident ${action.incident.id} filed`, action.now),
          ...state.audit,
        ],
      };
    case "APPROVE_RECOMMENDATION":
      if (!state.recommendation) return state;
      return {
        ...state,
        recommendation: { ...state.recommendation, status: "approved" },
        alerts:
          state.recommendation.id === "REC-GATE-B"
            ? [
                {
                  id: "ALT-GATE-B",
                  severity: "medium",
                  audience: "Section 200 ticket holders",
                  message: {
                    en: "Gate B is busy. Please use Gate C for a faster entry.",
                    es: "La Puerta B está concurrida. Use la Puerta C para entrar más rápido.",
                    fr: "La porte B est très fréquentée. Utilisez la porte C pour entrer plus vite.",
                  },
                  createdAt: action.now,
                },
                ...state.alerts,
              ]
            : state.alerts,
        audit: [
          audit("Command operator", "AI recommendation approved", action.now),
          ...state.audit,
        ],
      };
    case "MODIFY_RECOMMENDATION":
      if (!state.recommendation) return state;
      return {
        ...state,
        recommendation: {
          ...state.recommendation,
          summary: action.summary,
          actions: action.actions,
          status: "pending",
        },
        audit: [
          audit(
            "Command operator",
            "Recommendation modified and returned for approval",
            action.now,
          ),
          ...state.audit,
        ],
      };
    case "UPDATE_TASK":
      return {
        ...state,
        tasks: state.tasks.map((task) =>
          task.id === action.taskId
            ? {
                ...task,
                status:
                  task.status === "assigned"
                    ? "in-progress"
                    : task.status === "in-progress"
                      ? "complete"
                      : "complete",
              }
            : task,
        ),
        audit: [
          audit("Venue staff", `Task ${action.taskId} status updated`, action.now),
          ...state.audit,
        ],
      };
    case "PUBLISH_ACCESSIBLE_ROUTE":
      return {
        ...state,
        alerts: state.alerts.some((alert) => alert.id === "ALT-L2")
          ? state.alerts
          : [
              {
                id: "ALT-L2",
                severity: "high",
                audience: "Fans using step-free routes",
                message: {
                  en: "Lift L2 is unavailable. Your route now uses Lift L3 and adds about four minutes.",
                  es: "El ascensor L2 no está disponible. Su ruta ahora usa el ascensor L3 y añade unos cuatro minutos.",
                  fr: "L'ascenseur L2 est indisponible. Votre itinéraire passe par L3 et ajoute environ quatre minutes.",
                },
                createdAt: action.now,
              },
              ...state.alerts,
            ],
        audit: [
          audit("Accessibility desk", "Lift L3 reroute published", action.now),
          ...state.audit,
        ],
      };
    case "CONTACT_VOLUNTEER":
      return {
        ...state,
        tasks: state.tasks.map((task) =>
          task.id === "TASK-89" ? { ...task, status: "in-progress" } : task,
        ),
        audit: [
          audit("Accessibility desk", "Jordan Okafor contacted", action.now),
          ...state.audit,
        ],
      };
    case "RESOLVE_LIFT_INCIDENT":
      return {
        ...state,
        lifts: { ...state.lifts, L2: "available" },
        incidents: state.incidents.map((incident) =>
          incident.id === "INC-1042"
            ? { ...incident, status: "resolved" }
            : incident,
        ),
        alerts: state.alerts.filter((alert) => alert.id !== "ALT-L2"),
        audit: [
          audit("Command operator", "Lift L2 restored and routes recalculated", action.now),
          ...state.audit,
        ],
      };
    case "RESET":
      return createInitialState(action.now);
    default:
      return state;
  }
}

const RESPONSES = {
  vegetarian: {
    en: "Green Goal Kitchen is your best option. It is a 4-minute walk, the queue is about 6 minutes, and Section 118 is another 7 minutes away. You should arrive with roughly 8 minutes to spare.",
    es: "Green Goal Kitchen es su mejor opción. Está a 4 minutos a pie, la cola es de unos 6 minutos y la Sección 118 está a otros 7 minutos. Llegará con unos 8 minutos de margen.",
    fr: "Green Goal Kitchen est la meilleure option. Il faut 4 minutes pour y aller, environ 6 minutes d'attente, puis 7 minutes jusqu'à la section 118.",
  },
  accessibleRoute: {
    en: "Use the wide corridor toward Accessibility Desk 03, continue to Lift L1, then follow the blue signs to Section 210. The step-free route takes about 12 minutes.",
    es: "Use el pasillo ancho hacia el Punto de Accesibilidad 03, continúe hasta el ascensor L1 y siga las señales azules hacia la Sección 210. La ruta sin escalones dura unos 12 minutos.",
    fr: "Prenez le couloir large vers le bureau d'accessibilité 03, continuez jusqu'à l'ascenseur L1, puis suivez les panneaux bleus vers la section 210. Comptez environ 12 minutes.",
  },
  reroute: {
    en: "Lift L2 is unavailable. I have changed your step-free route to Lift L3 through the quiet corridor. It remains fully accessible and adds about four minutes.",
    es: "El ascensor L2 no está disponible. He cambiado su ruta sin escalones al ascensor L3 por el pasillo tranquilo. Añade unos cuatro minutos.",
    fr: "L'ascenseur L2 est indisponible. Votre itinéraire accessible passe maintenant par L3 et le couloir calme, avec environ quatre minutes supplémentaires.",
  },
  immediate: {
    en: "Immediate attention: the Lift L2 accessibility incident affects two waiting fans. Confirm Lift L3, deploy the trained volunteer, and approve the reroute notice. Gate and transport conditions remain below critical thresholds.",
    es: "Atención inmediata: el incidente del ascensor L2 afecta a dos aficionados. Confirme L3, envíe al voluntario capacitado y apruebe el aviso de nueva ruta.",
    fr: "Priorité immédiate : l'incident de l'ascenseur L2 affecte deux supporters. Confirmez L3, envoyez le bénévole formé et approuvez l'avis de déviation.",
  },
  surge: {
    en: "Gate B is at 92% operational capacity and may exceed its threshold within eight minutes. Open Gate C for Section 200, send two volunteers to Junction B3, and notify affected fans. Expected demand reduction: 20–30%.",
    es: "La Puerta B está al 92 % de su capacidad y podría superar el límite en ocho minutos. Abra la Puerta C para la Sección 200, envíe dos voluntarios y avise a los aficionados.",
    fr: "La porte B atteint 92 % de sa capacité et pourrait dépasser le seuil dans huit minutes. Ouvrez la porte C pour la section 200, déployez deux bénévoles et informez les supporters.",
  },
  summary: {
    en: "Handover: Lift L2 failed and step-free routes moved to Lift L3; one trained volunteer was assigned. A later train arrival pushed Gate B to 92%; the operator approved Gate C redirection. Recheck Lift L2 maintenance and Gate B demand in eight minutes.",
    es: "Relevo: el ascensor L2 falló y las rutas accesibles pasaron a L3; se asignó un voluntario. Una llegada de tren elevó la Puerta B al 92 % y se aprobó la redirección a la Puerta C.",
    fr: "Relève : l'ascenseur L2 est tombé en panne et les itinéraires accessibles passent par L3. L'arrivée d'un train a porté la porte B à 92 % et la redirection vers la porte C a été approuvée.",
  },
  procedure: {
    en: "The approved lift-failure procedure requires you to protect the waiting area, verify an alternative accessible lift, assign trained support, update routes, and publish an approved notice. Escalate if no step-free route remains.",
    es: "El procedimiento aprobado exige proteger la zona de espera, verificar un ascensor alternativo, asignar apoyo capacitado, actualizar las rutas y publicar un aviso aprobado.",
    fr: "La procédure approuvée exige de sécuriser la zone d'attente, vérifier un ascenseur alternatif, affecter du personnel formé, mettre à jour les itinéraires et publier un avis approuvé.",
  },
  fallback: {
    en: "I can help with routes, accessible services, crowd conditions, incidents, procedures, and matchday timing. Choose a suggested question so I can use the current simulated stadium context.",
    es: "Puedo ayudar con rutas, servicios accesibles, afluencia, incidentes, procedimientos y horarios. Elija una pregunta sugerida.",
    fr: "Je peux aider avec les itinéraires, les services accessibles, l'affluence, les incidents, les procédures et les horaires. Choisissez une question suggérée.",
  },
};

export function getAssistantReply(
  role: Role,
  input: string,
  state: OperationalState,
  language: Language,
  simpleLanguage = false,
): AssistantReply {
  const normalized = input.toLowerCase();
  let key: keyof typeof RESPONSES = "fallback";
  let source = "OneVenue demo response library";
  let confidence = 76;
  let actions: string[] = [];

  if (/vegetarian|food|comida|restaurant/.test(normalized)) {
    key = "vegetarian";
    source = "POI-07 · Green Goal Kitchen + simulated queue feed";
    confidence = 96;
    actions = ["Open walking directions", "Add to itinerary"];
  } else if (
    /without stairs|step-free|accessible route|section 210|quiet route/.test(
      normalized,
    )
  ) {
    key = state.lifts.L2 === "unavailable" ? "reroute" : "accessibleRoute";
    source = "ROUTE-A11 · Unity Arena accessible route graph";
    confidence = 95;
    actions = ["Show text directions", "Request assistance"];
  } else if (/immediate|attention|priority/.test(normalized)) {
    key = state.lifts.L2 === "unavailable" ? "immediate" : "fallback";
    source = "PRO-03 · Lift failure + current incident queue";
    confidence = 94;
    actions = ["Review incident", "Open recommendation"];
  } else if (/gate b|surge|congest|train arrival/.test(normalized)) {
    key = "surge";
    source = "PRO-01 · Crowd congestion response";
    confidence = 91;
    actions = ["Review plan", "Draft announcement"];
  } else if (/summary|handover|next shift/.test(normalized)) {
    key = "summary";
    source = "Audit history · Current demo session";
    confidence = 93;
    actions = ["Copy handover", "Review audit trail"];
  } else if (/procedure|lift failure|approved/.test(normalized)) {
    key = "procedure";
    source = "PRO-03 · Lift failure and accessible-route disruption";
    confidence = 98;
    actions = ["Open procedure", "Escalate to supervisor"];
  } else if (
    role === "accessibility" &&
    state.lifts.L2 === "unavailable"
  ) {
    key = "reroute";
    source = "ROUTE-A12 · Lift L3 alternative";
    confidence = 94;
    actions = ["Publish reroute", "Assign volunteer"];
  }

  let text = RESPONSES[key][language];
  if (simpleLanguage && language === "en") {
    text = text
      .replace("operational capacity", "safe working limit")
      .replace("approximately", "about")
      .replace("multilingual", "in several languages");
  }

  return {
    intent: key,
    text,
    sourceIds:
      key === "fallback" ? ["OneVenue demo response library"] : [source],
    confidence: key === "fallback" ? 76 : confidence,
    actions: key === "fallback" ? [] : actions,
    mode: "fallback",
    situation:
      key === "fallback"
        ? "No approved preset matched this request."
        : "Response grounded in the current simulated stadium state.",
    expectedOutcome:
      key === "fallback"
        ? "Choose a suggested question for a context-specific answer."
        : "A safer, clearer matchday decision with a human still in control.",
    limitations:
      "Simulated venue data only. Confirm safety-critical information with venue staff.",
  };
}

export function classifyIncident(description: string, now: string): Incident {
  const isLift = /lift|elevator|wheelchair|accessible/i.test(description);
  const isCrowd = /queue|crowd|congestion|gate/i.test(description);
  return {
    id: isLift ? "INC-1042" : `INC-${Math.floor(Date.now() / 1000)}`,
    category: isLift
      ? "Accessibility obstruction"
      : isCrowd
        ? "Crowd congestion"
        : "Volunteer support request",
    location: isLift ? "Lift L2 · West Concourse" : "Gate C",
    description,
    priority: isLift || isCrowd ? "high" : "medium",
    status: "assigned",
    accessibilityImpact: isLift,
    assignedTo: isLift ? "Jordan Okafor" : "Maya Chen",
    procedure: isLift
      ? "PRO-03 · Lift failure and accessible-route disruption"
      : "PRO-01 · Crowd congestion response",
    createdAt: now,
  };
}
