import { z } from "zod";
import { handle, json, readJson, requireUser } from "@/lib/api";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

function normalizeWebUrl(raw: string, platformHost?: string): string {
  const val = raw.trim();
  if (!val) return "";
  if (val.startsWith("@") && platformHost) {
    return `https://${platformHost}/${val.slice(1).replace(/^\/+/, "")}`;
  }
  if (/^https?:\/\//i.test(val)) return val;
  if (val.includes(".") && !val.includes(" ")) {
    return `https://${val}`;
  }
  if (platformHost && !val.includes(" ")) {
    return `https://${platformHost}/${val.replace(/^\/+/, "")}`;
  }
  return val;
}

const optionalWebUrl = (label: string, platformHost?: string) =>
  z
    .string()
    .trim()
    .max(300, `${label} link is too long`)
    .transform((v) => normalizeWebUrl(v, platformHost))
    .refine((v) => {
      if (!v) return true;
      try {
        const u = new URL(v);
        return u.protocol === "http:" || u.protocol === "https:";
      } catch {
        return false;
      }
    }, `Enter a valid ${label} web address`)
    .optional()
    .or(z.literal(""));

const organizerProfileSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name (at least 2 letters)").max(80),
  orgName: z.string().trim().min(2, "Enter your company or team name (at least 2 letters)").max(120),
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number")
    .optional()
    .or(z.literal("")),
  upi: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9._-]+@[a-zA-Z0-9]+$/, "Enter a valid UPI ID (e.g. name@okaxis)")
    .optional()
    .or(z.literal("")),
  description: z.string().trim().max(2500, "Description must be under 2,500 characters").optional().or(z.literal("")),
  logoUrl: z
    .string()
    .trim()
    .max(2_500_000, "Logo image is too large")
    .refine(
      (v) => !v || v.startsWith("/uploads/") || /^https?:\/\//i.test(v) || v.startsWith("data:image/"),
      "Upload a valid image for your company logo"
    )
    .optional()
    .or(z.literal("")),
  website: optionalWebUrl("website"),
  instagram: optionalWebUrl("Instagram", "instagram.com"),
  facebook: optionalWebUrl("Facebook", "facebook.com"),
  linkedin: optionalWebUrl("LinkedIn", "linkedin.com/company"),
  otherSocial: optionalWebUrl("social"),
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
    upi: op?.upi || "",
    description: op?.description || "",
    logoUrl: op?.logoUrl || "",
    website: op?.website || "",
    instagram: op?.instagram || "",
    facebook: op?.facebook || "",
    linkedin: op?.linkedin || "",
    otherSocial: op?.otherSocial || "",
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
        upi: input.upi || null,
        description: input.description || null,
        logoUrl: input.logoUrl || null,
        website: input.website || null,
        instagram: input.instagram || null,
        facebook: input.facebook || null,
        linkedin: input.linkedin || null,
        otherSocial: input.otherSocial || null,
      },
      update: {
        orgName: input.orgName,
        phone: input.phone || null,
        upi: input.upi || null,
        description: input.description || null,
        logoUrl: input.logoUrl || null,
        website: input.website || null,
        instagram: input.instagram || null,
        facebook: input.facebook || null,
        linkedin: input.linkedin || null,
        otherSocial: input.otherSocial || null,
      },
    }),
  ]);

  return json({
    success: true,
    message: "Organizer profile saved successfully",
  });
});
