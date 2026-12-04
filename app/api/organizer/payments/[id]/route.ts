import { ApiError, handle, requireUser } from "@/lib/api";

export const dynamic = "force-dynamic";

export const POST = handle(async () => {
  await requireUser(["ORGANIZER"]);
  throw new ApiError(
    403,
    "Direct organizer-to-volunteer payments are disabled. CrewHub Admin disburses all volunteer payouts from your funded event escrow.",
    "direct_payment_disabled"
  );
});
