import { db } from "./db";
export const audit = (actorId: string | null, action: string, entity: string, entityId?: string, meta?: object) =>
  db.auditLog.create({ data: { actorId, action, entity, entityId, meta: meta as object | undefined } });
