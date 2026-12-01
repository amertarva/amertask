import { t, type Static } from "elysia";

export const AcceptTriageBody = t.Optional(
  t.Object({
    priority: t.Optional(t.String()),
    assigneeId: t.Optional(t.String()),
    labels: t.Optional(t.Array(t.String())),
    reason: t.Optional(t.String()),
    triageReason: t.Optional(t.String()),
  }),
);

export const DeclineTriageBody = t.Optional(
  t.Object({
    reason: t.Optional(t.String()),
  }),
);

export type AcceptTriagePayload = Static<typeof AcceptTriageBody>;
export type DeclineTriagePayload = Static<typeof DeclineTriageBody>;
