import { handle, json, requireUser } from "@/lib/api";
import { adminRecordWorkerPayout } from "@/lib/admin/service";

export const dynamic = "force-dynamic";

export const POST = handle(async (req, { params }) => {
  const admin = await requireUser(["ADMIN"]);
  const { id } = await (params as any);
  const body = await req.json();
  const payment = await adminRecordWorkerPayout(id, body.upiReference, admin.id);
  return json({ success: true, payment });
});
