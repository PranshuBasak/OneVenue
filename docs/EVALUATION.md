# Challenge evaluation evidence

## Selected vertical

**Smart Stadiums & Tournament Operations — FIFA World Cup 2026**

OneVenue is a privacy-first, GenAI-enabled decision-support prototype for fans,
volunteers, accessibility coordinators, and venue command staff. It uses one
shared simulated matchday state so an operational change is reflected in every
affected role instead of remaining an isolated chatbot answer.

## Genuine GenAI path

The optional generative path uses Gemini Nano through Chrome's built-in Prompt
API. A user must explicitly select **Enable Gemini Nano** before the browser may
prepare the model. OneVenue then sends only:

- the selected role and language;
- a bounded question of at most 500 characters; and
- sanitized, simulated operational context.

The model returns structured JSON constrained to a runtime-validated schema.
Source identifiers and action identifiers are checked against allowlists.
Unknown actions, malformed output, timeouts, aborts, unsupported devices, and
safety-critical language fall back to deterministic guidance. The model cannot
dispatch stadium actions, invent identifiers, inspect raw captures, receive
precise coordinates, or override approved procedures.

## End-to-end challenge workflow

1. Command staff trigger a simulated Lift L2 outage.
2. OneVenue calculates an accessibility incident and responsible role.
3. The accessibility desk publishes a Lift L3 step-free alternative and
   contacts a trained volunteer.
4. Staff receive a linked task and affected fans receive multilingual route
   guidance.
5. The command center sees updated metrics, sources, expected outcome, and
   audit history.
6. A separate train-arrival surge generates a crowd redistribution
   recommendation that cannot be published until a human approves it.
7. Gemini Nano may summarize the bounded situation; deterministic controls
   perform every operational state change.

This demonstrates navigation, crowd management, accessibility, transportation,
multilingual assistance, operational intelligence, and real-time decision
support for the stated tournament setting.

## Sustainability objectives

OneVenue leverages browser-local, client-side model execution to support tournament sustainability goals:
- **Zero server footprint:** Running the optional Gemini Nano model on-device eliminates the energy-intensive processing and cooling cycles of cloud computing datacenters.
- **Congestion-resilient efficiency:** Because the model runs locally, it requires no active internet access to respond, saving device battery and operating reliably even under severe stadium cellular network load.
- **Hardware-free deployment:** The system works entirely on existing fan and staff hardware without requiring the manufacture, shipping, or installation of specialized venue operations servers.

## Evaluator walkthrough

Use **Start 7-minute guided demo** to traverse all four roles and both connected
scenarios. The live prototype remains fully usable through preset fallback on a
browser without Gemini Nano. On compatible Chrome hardware, open any assistant
and select **Enable Gemini Nano** to exercise the local structured-output path.

See [the testing strategy](../TESTING.md), [architecture](ARCHITECTURE.md), and
[security model](../SECURITY.md) for verifiable implementation details.
