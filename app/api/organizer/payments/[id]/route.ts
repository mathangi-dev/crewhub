import { ApiError, handle, requireUser } from "@/lib/api";

export const dynamic = "force-dynamic";

export const POST = handle(async () => {
  await requireUser(["ORGANIZER"]);
  throw new ApiError(
    403,
    "Organizers cannot pay volunteers directly. CrewHub Admin pays all volunteers from your saved event payment.",
    "direct_payment_disabled"
  );
});
