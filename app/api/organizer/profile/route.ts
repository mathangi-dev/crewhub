import { z } from "zod";
import { handle, json, readJson, requireUser } from "@/lib/api";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

const organizerProfileSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name (at least 2 characters)").max(80),
  orgName: z.string().trim().min(2, "Enter your organization name (at least 2 characters)").max(120),
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number")
    .optional()
    .or(z.literal("")),
  description: z.string().trim().max(1000).optional().or(z.literal("")),
});

export const GET = handle(async () => {
  const user = await requireUser(["ORGANIZER"]);
  const op = await prisma.organizerProfile.findUnique({
    where: { userId: user.id },
  });

  return json({
    id: user.id,
    name: user.name,
    email: user.email,
    orgName: op?.orgName || user.name,
    phone: op?.phone || "",
    description: op?.description || "",
    verified: op?.verified ?? false,
    hasProfile: Boolean(op),
  });
});

export const PATCH = handle(async (req) => {
  const user = await requireUser(["ORGANIZER"]);
  const input = organizerProfileSchema.parse(await readJson(req));

  await prisma.$transaction([
    prisma.user.update({
      where: { id: user.id },
      data: { name: input.name },
    }),
    prisma.organizerProfile.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        orgName: input.orgName,
        phone: input.phone || null,
        description: input.description || null,
      },
      update: {
        orgName: input.orgName,
        phone: input.phone || null,
        description: input.description || null,
      },
    }),
  ]);

  return json({
    success: true,
    message: "Organizer profile saved successfully",
  });
});
