import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding CrewHub semi-real demo accounts and events...");

  // 1. Primary Demo Volunteer (WORKER)
  const volPasswordHash = await bcrypt.hash("Volunteer@123", 12);
  const vol = await prisma.user.upsert({
    where: { email: "volunteer@crewhub.demo" },
    update: { passwordHash: volPasswordHash, name: "Arjun Karthik" },
    create: {
      email: "volunteer@crewhub.demo",
      name: "Arjun Karthik",
      role: "WORKER",
      passwordHash: volPasswordHash,
      workerProfile: {
        create: {
          phone: "9876543210",
          upi: "arjun.k@oksbi",
          address: "14B, 2nd Cross Street, T. Nagar",
          area: "T. Nagar",
          city: "Chennai",
          pincode: "600017",
          latitude: 13.0418,
          longitude: 80.2341,
          radiusKm: 25,
          skills: ["Crowd Control", "Registration", "Hospitality", "First Aid", "Stage Setup"],
          experience: "Worked 12+ college fests, music concerts, and trade exhibitions across Chennai and Coimbatore.",
          preferredCategories: ["Crowd management", "Registration", "Guest management"],
          emailNotif: true,
          pushNotif: true,
          remindNotif: true,
        },
      },
    },
  });

  await prisma.workerProfile.upsert({
    where: { userId: vol.id },
    create: {
      userId: vol.id,
      phone: "9876543210",
      upi: "arjun.k@oksbi",
      address: "14B, 2nd Cross Street, T. Nagar",
      area: "T. Nagar",
      city: "Chennai",
      pincode: "600017",
      latitude: 13.0418,
      longitude: 80.2341,
      radiusKm: 25,
      skills: ["Crowd Control", "Registration", "Hospitality", "First Aid", "Stage Setup"],
      experience: "Worked 12+ college fests, music concerts, and trade exhibitions across Chennai and Coimbatore.",
      preferredCategories: ["Crowd management", "Registration", "Guest management"],
      emailNotif: true,
      pushNotif: true,
      remindNotif: true,
    },
    update: {
      upi: "arjun.k@oksbi",
      city: "Chennai",
      latitude: 13.0418,
      longitude: 80.2341,
      preferredCategories: ["Crowd management", "Registration", "Guest management"],
    },
  });

  // Additional realistic demo volunteers
  const extraVolunteersSeed = [
    {
      email: "priya.r@crewhub.demo",
      name: "Priya Ramesh",
      phone: "9842211201",
      upi: "priya.r@okicici",
      city: "Coimbatore",
      area: "RS Puram",
      skills: ["Registration", "Guest management", "Hospitality", "English"],
      experience: "Hospitality & registration lead for academic conferences and exhibitions.",
    },
    {
      email: "vikram.s@crewhub.demo",
      name: "Vikram Selvam",
      phone: "9842744112",
      upi: "vikram.s@okaxis",
      city: "Erode",
      area: "Perundurai Road",
      skills: ["Crowd Control", "Stage Setup", "Physical Stamina"],
      experience: "Stage crew & crowd marshal at Erode concerts and city marathons.",
    },
    {
      email: "sneha.v@crewhub.demo",
      name: "Sneha Venkat",
      phone: "9894155220",
      upi: "sneha.v@ybl",
      city: "Salem",
      area: "Fairlands",
      skills: ["Social media support", "Registration", "Photography", "Tamil"],
      experience: "Gallery coordination and live social updates for cultural exhibitions.",
    },
    {
      email: "karthik.m@crewhub.demo",
      name: "Karthik Murugan",
      phone: "9789033445",
      upi: "karthik.m@oksbi",
      city: "Chennai",
      area: "Adyar",
      skills: ["Backstage support", "Crowd Control", "Tech-savvy", "Punctual"],
      experience: "Backstage & AV desk assistant for conferences and live music shows.",
    },
  ];

  const extraVolunteers: Array<{ id: string; name: string }> = [];
  for (const ev of extraVolunteersSeed) {
    const u = await prisma.user.upsert({
      where: { email: ev.email },
      update: { name: ev.name },
      create: {
        email: ev.email,
        name: ev.name,
        role: "WORKER",
        passwordHash: volPasswordHash,
        workerProfile: {
          create: {
            phone: ev.phone,
            upi: ev.upi,
            area: ev.area,
            city: ev.city,
            skills: ev.skills,
            experience: ev.experience,
            preferredCategories: ["Crowd management", "Registration", "Guest management"],
          },
        },
      },
    });
    extraVolunteers.push({ id: u.id, name: u.name });
  }

  // 2. Primary Demo Organizer (ORGANIZER)
  const orgPasswordHash = await bcrypt.hash("Organizer@123", 12);
  const org = await prisma.user.upsert({
    where: { email: "organizer@crewhub.demo" },
    update: { passwordHash: orgPasswordHash, name: "Kavya Sundaram" },
    create: {
      email: "organizer@crewhub.demo",
      name: "Kavya Sundaram",
      role: "ORGANIZER",
      passwordHash: orgPasswordHash,
      organizerProfile: {
        create: {
          orgName: "Stage Works & Expo Hub",
          phone: "9876500000",
          upi: "mathangi1367@oksbi",
          description:
            "We are a Tamil Nadu-based live events and exhibition management team running concerts, art shows, food festivals, city marathons, and conferences across Chennai, Coimbatore, Erode, and Salem. Every shift includes clear reporting guidelines, on-site meals, and timely payouts via CrewHub.",
          logoUrl: "/icon-192.png",
          website: "https://stageworks-events.in",
          instagram: "https://instagram.com/stageworksevents",
          facebook: "https://facebook.com/stageworksevents",
          linkedin: "https://linkedin.com/company/stageworks-expo-hub",
          verified: true,
        },
      },
    },
  });

  await prisma.organizerProfile.upsert({
    where: { userId: org.id },
    create: {
      userId: org.id,
      orgName: "Stage Works & Expo Hub",
      phone: "9876500000",
      upi: "mathangi1367@oksbi",
      description:
        "We are a Tamil Nadu-based live events and exhibition management team running concerts, art shows, food festivals, city marathons, and conferences across Chennai, Coimbatore, Erode, and Salem. Every shift includes clear reporting guidelines, on-site meals, and timely payouts via CrewHub.",
      logoUrl: "/icon-192.png",
      website: "https://stageworks-events.in",
      instagram: "https://instagram.com/stageworksevents",
      facebook: "https://facebook.com/stageworksevents",
      linkedin: "https://linkedin.com/company/stageworks-expo-hub",
      verified: true,
    },
    update: {
      orgName: "Stage Works & Expo Hub",
      upi: "mathangi1367@oksbi",
      description:
        "We are a Tamil Nadu-based live events and exhibition management team running concerts, art shows, food festivals, city marathons, and conferences across Chennai, Coimbatore, Erode, and Salem. Every shift includes clear reporting guidelines, on-site meals, and timely payouts via CrewHub.",
      logoUrl: "/icon-192.png",
      website: "https://stageworks-events.in",
      instagram: "https://instagram.com/stageworksevents",
      facebook: "https://facebook.com/stageworksevents",
      linkedin: "https://linkedin.com/company/stageworks-expo-hub",
      verified: true,
    },
  });

  // Secondary organizer pending admin verification (realistic Admin queue)
  await prisma.user.upsert({
    where: { email: "rohan@meenakshicrew.demo" },
    update: {},
    create: {
      email: "rohan@meenakshicrew.demo",
      name: "Rohan Narayanan",
      role: "ORGANIZER",
      passwordHash: orgPasswordHash,
      organizerProfile: {
        create: {
          orgName: "Meenakshi Cultural Guild",
          phone: "9843198765",
          description: "College cultural fests, book fairs, and heritage shows across Madurai and Trichy.",
          website: "https://meenakshiguild.in",
          instagram: "https://instagram.com/meenakshiguild",
          verified: false,
        },
      },
    },
  });

  // 3. Admin (ADMIN)
  const adminPasswordHash = await bcrypt.hash("Admin@123", 12);
  await prisma.user.upsert({
    where: { email: "admin@crewhub.demo" },
    update: { passwordHash: adminPasswordHash },
    create: {
      email: "admin@crewhub.demo",
      name: "CrewHub Admin",
      role: "ADMIN",
      passwordHash: adminPasswordHash,
    },
  });

  // Remove old blank-poster placeholder events with 0 applications so event cards stay crisp
  const staleTitles = [
    "Chennai Music Festival 2026",
    "Tech Expo & Hackathon",
    "Trade Expo",
    "Comedy Night",
    "Neon Nights Electro Fest",
    "Festival of Lights 2026",
    "trade fair",
  ];
  for (const staleTitle of staleTitles) {
    const stale = await prisma.event.findFirst({
      where: { title: staleTitle },
      include: { _count: { select: { applications: true } } },
    });
    if (stale && stale._count.applications === 0) {
      await prisma.platformFee.deleteMany({ where: { eventId: stale.id } });
      await prisma.event.delete({ where: { id: stale.id } });
    }
  }

  // 4. Seven Poster-Backed Tamil Nadu Events
  const eventsSpec = [
    {
      matchTitles: ["Music Concert"],
      title: "Music Concert",
      category: "Concert",
      venue: "Reliance Mall",
      city: "Erode",
      latitude: 11.341,
      longitude: 77.7172,
      posterUrl: "/posters/music-concert.jpg",
      startsAt: new Date("2026-12-12T12:30:00Z"), // 6:00 PM IST
      endsAt: new Date("2026-12-12T16:30:00Z"), // 10:00 PM IST
      applicationDeadline: new Date("2026-12-10T18:29:59Z"),
      description:
        "Live Music • Good Vibes • Unforgettable Night. Expected crowd of 2,000+ fans at Reliance Mall, Erode for an evening of live bands and stage performances.\n\nCrew will handle entry queues, VIP seating guidance, and backstage lighting/sound coordination. Dinner box and drinking water provided on site.\n\n--- Coordinator & Contact Info ---\nCoordinator: Kavya Sundaram\nPhone: 9876500000\nEmail: organizer@crewhub.demo\nOn-site note: Report at Reliance Mall Gate 2 Crew Desk 1 hour before showtime.",
      jobs: [
        { name: "Crowd management", vacancies: 10, substituteCount: 2, wageType: "DAILY" as const, wage: "650.00", requiredSkills: ["Crowd Control", "Punctual"], eligibility: "Calm under pressure. Comfortable managing live show queues." },
        { name: "Guest management", vacancies: 4, substituteCount: 1, wageType: "DAILY" as const, wage: "550.00", requiredSkills: ["Good Communication", "Tamil"], eligibility: "Fluent in Tamil and English. Smart black attire." },
        { name: "Stage & Sound Helper", vacancies: 3, substituteCount: 1, wageType: "DAILY" as const, wage: "750.00", requiredSkills: ["Physical Stamina", "Tech-savvy"], eligibility: "Assist sound engineers and artist changeover cues." },
      ],
    },
    {
      matchTitles: ["Kreya Art Exhibition"],
      title: "Kreya Art Exhibition",
      category: "Exhibition",
      venue: "Sri Varalakshmi Mahaal",
      city: "Salem",
      latitude: 11.6643,
      longitude: 78.146,
      posterUrl: "/posters/kreya-art-exhibition.jpg",
      startsAt: new Date("2026-12-19T03:30:00Z"), // 9:00 AM IST
      endsAt: new Date("2026-12-19T15:30:00Z"), // 9:00 PM IST
      applicationDeadline: new Date("2026-12-17T18:29:59Z"),
      description:
        "Art Inspires • Art Connects • Art Lives. Kreya Art Exhibition brings paintings, sculptures, and local artists together at Sri Varalakshmi Mahaal, Salem (200+ expected audience).\n\nVolunteers guide art lovers across gallery rooms, help at the visitor welcome desk, and protect artwork displays. Lunch and evening tea provided.\n\n--- Coordinator & Contact Info ---\nCoordinator: Kavya Sundaram\nPhone: 9876500000\nEmail: organizer@crewhub.demo\nOn-site note: Wear smart casuals; gallery orientation starts at 8:15 AM.",
      jobs: [
        { name: "Gallery Usher", vacancies: 5, substituteCount: 1, wageType: "DAILY" as const, wage: "600.00", requiredSkills: ["Hospitality", "Punctual"], eligibility: "Polite gallery etiquette and full-day availability." },
        { name: "Registration", vacancies: 4, substituteCount: 1, wageType: "DAILY" as const, wage: "550.00", requiredSkills: ["Good Communication", "English"], eligibility: "Handle entry pass check-in and visitor badges." },
        { name: "Artwork Desk Support", vacancies: 3, substituteCount: 1, wageType: "DAILY" as const, wage: "650.00", requiredSkills: ["Crowd Control", "Tamil"], eligibility: "Support artists with inquiries and display care." },
      ],
    },
    {
      matchTitles: ["Foodishh Food Festival"],
      title: "Foodishh Food Festival",
      category: "Festival",
      venue: "Codissia E Hall",
      city: "Coimbatore",
      latitude: 11.0454,
      longitude: 77.0434,
      posterUrl: "/posters/foodishh-food-festival.jpg",
      startsAt: new Date("2026-12-23T04:30:00Z"), // 10:00 AM IST
      endsAt: new Date("2026-12-23T15:30:00Z"), // 9:00 PM IST
      applicationDeadline: new Date("2026-12-21T18:29:59Z"),
      description:
        "Good Food • Great Vibes • Together. Foodishh Food Festival welcomes 500+ foodies to Codissia E Hall, Coimbatore with street food counters, live music, and family seating.\n\nCrew assist stall vendors, manage coupon desks, and keep queues moving smoothly. Meals, festival tee, and hydration provided.\n\n--- Coordinator & Contact Info ---\nCoordinator: Kavya Sundaram\nPhone: 9876500000\nEmail: organizer@crewhub.demo\nOn-site note: Assemble at Codissia Hall E Service Entry at 9:00 AM.",
      jobs: [
        { name: "Stall Support Crew", vacancies: 8, substituteCount: 2, wageType: "DAILY" as const, wage: "600.00", requiredSkills: ["Hospitality", "Physical Stamina"], eligibility: "Energetic team players supporting food counters." },
        { name: "Crowd management", vacancies: 6, substituteCount: 1, wageType: "DAILY" as const, wage: "600.00", requiredSkills: ["Crowd Control", "Tamil"], eligibility: "Manage entry lanes and seating zones." },
        { name: "Token Counter Desk", vacancies: 4, substituteCount: 1, wageType: "DAILY" as const, wage: "650.00", requiredSkills: ["Good Communication", "Tech-savvy"], eligibility: "Fast and accurate QR/coupon handling." },
      ],
    },
    {
      matchTitles: ["XV Katcheri Concert", "XV Katcheri"],
      title: "XV Katcheri Concert",
      category: "Concert",
      venue: "G Square Seven Hill City",
      city: "Coimbatore",
      latitude: 11.0168,
      longitude: 76.9558,
      posterUrl: "/posters/xv-katcheri.jpg",
      startsAt: new Date("2026-12-27T13:30:00Z"), // 7:00 PM IST
      endsAt: new Date("2026-12-27T17:30:00Z"), // 11:00 PM IST
      applicationDeadline: new Date("2026-12-25T18:29:59Z"),
      description:
        "Music Brings People Together. XV Katcheri is an open-air acoustic & band concert hosting 500+ attendees at G Square Seven Hill City, Coimbatore.\n\nWear black attire. Dinner, bottled water, and official crew passes are provided to all checked-in helpers.\n\n--- Coordinator & Contact Info ---\nCoordinator: Kavya Sundaram\nPhone: 9876500000\nEmail: organizer@crewhub.demo\nOn-site note: Arrive by 6:00 PM at Main Stage Gate.",
      jobs: [
        { name: "Registration & Ticketing", vacancies: 4, substituteCount: 1, wageType: "DAILY" as const, wage: "600.00", requiredSkills: ["Good Communication", "English"], eligibility: "Report 1 hour before event start in black attire." },
        { name: "Crowd management", vacancies: 5, substituteCount: 2, wageType: "DAILY" as const, wage: "550.00", requiredSkills: ["Punctual", "Crowd Control"], eligibility: "Active and polite crowd guidance." },
        { name: "Backstage support", vacancies: 2, substituteCount: 1, wageType: "DAILY" as const, wage: "700.00", requiredSkills: ["Physical Stamina", "Punctual"], eligibility: "Assist performers and green room hospitality." },
      ],
    },
    {
      matchTitles: ["Yellow Marathon"],
      title: "Yellow Marathon",
      category: "Sports",
      venue: "VOC Stadium",
      city: "Erode",
      latitude: 11.3396,
      longitude: 77.7219,
      posterUrl: "/posters/yellow-marathon.jpg",
      startsAt: new Date("2027-01-03T00:30:00Z"), // 6:00 AM IST
      endsAt: new Date("2027-01-03T02:30:00Z"), // 8:00 AM IST
      applicationDeadline: new Date("2027-01-01T18:29:59Z"),
      description:
        "Run • Connect • Stronger, Healthier, Happier. Yellow Marathon brings 800+ runners to VOC Stadium, Erode for a morning fitness run.\n\nCrew handle bib collection, water & electrolyte stops along the track, route marshaling, and finisher medal distribution. Breakfast and event tee provided.\n\n--- Coordinator & Contact Info ---\nCoordinator: Kavya Sundaram\nPhone: 9876500000\nEmail: organizer@crewhub.demo\nOn-site note: Morning reporting at 5:00 AM sharp inside VOC Stadium.",
      jobs: [
        { name: "Hydration Point Crew", vacancies: 12, substituteCount: 2, wageType: "DAILY" as const, wage: "500.00", requiredSkills: ["Physical Stamina", "Punctual"], eligibility: "Early morning availability from 5:00 AM." },
        { name: "Route Marshal", vacancies: 10, substituteCount: 2, wageType: "DAILY" as const, wage: "550.00", requiredSkills: ["Crowd Control", "Tamil"], eligibility: "Guide runners clearly at course junctions." },
        { name: "Registration", vacancies: 6, substituteCount: 1, wageType: "DAILY" as const, wage: "500.00", requiredSkills: ["Good Communication", "Tech-savvy"], eligibility: "Quick bib check-in and kit distribution." },
      ],
    },
    {
      matchTitles: ["Book Exhibition"],
      title: "Book Exhibition",
      category: "Exhibition",
      venue: "KSR College",
      city: "Tiruchengode",
      latitude: 11.3633,
      longitude: 77.8286,
      posterUrl: "/posters/book-exhibition.jpg",
      startsAt: new Date("2027-01-10T04:30:00Z"), // 10:00 AM IST
      endsAt: new Date("2027-01-10T16:30:00Z"), // 10:00 PM IST
      applicationDeadline: new Date("2027-01-08T18:29:59Z"),
      description:
        "Discover • Read • Be Inspired. A lively festival for book lovers at KSR College, Tiruchengode featuring publishers, author talks, and student reading zones.\n\nVolunteers help set up book tables, manage reading hall seating, and assist visitors with stall directions. Lunch, snacks, and crew certificate included.\n\n--- Coordinator & Contact Info ---\nCoordinator: Kavya Sundaram\nPhone: 9876500000\nEmail: organizer@crewhub.demo\nOn-site note: Assemble at KSR College Exhibition Lawn at 9:00 AM.",
      jobs: [
        { name: "Registration", vacancies: 5, substituteCount: 1, wageType: "DAILY" as const, wage: "550.00", requiredSkills: ["Good Communication", "English"], eligibility: "Welcome students, families, and guest authors." },
        { name: "Stall Helper", vacancies: 8, substituteCount: 2, wageType: "DAILY" as const, wage: "500.00", requiredSkills: ["Hospitality", "Tamil"], eligibility: "Assist publisher stalls with display and billing queues." },
        { name: "Guest management", vacancies: 4, substituteCount: 1, wageType: "DAILY" as const, wage: "550.00", requiredSkills: ["Good Communication", "Punctual"], eligibility: "Coordinate author stage seating and microphone Q&A." },
      ],
    },
    {
      matchTitles: ["International Conference"],
      title: "International Conference",
      category: "Conference",
      venue: "Anna University Conference Hall",
      city: "Chennai",
      latitude: 13.0108,
      longitude: 80.2354,
      posterUrl: "/posters/international-conference.jpg",
      startsAt: new Date("2027-04-17T07:30:00Z"), // 1:00 PM IST
      endsAt: new Date("2027-04-17T11:30:00Z"), // 5:00 PM IST
      applicationDeadline: new Date("2027-04-14T18:29:59Z"),
      description:
        "Ideas • Innovation • Global Impact. International Conference hosting 500 members, speakers, and delegates at Anna University Conference Hall, Chennai.\n\nHelpers manage badge registration, speaker hospitality, Q&A mic passing, and auditorium hall seating. Formal dress code required; refreshments provided.\n\n--- Coordinator & Contact Info ---\nCoordinator: Kavya Sundaram\nPhone: 9876500000\nEmail: organizer@crewhub.demo\nOn-site note: Report in formal attire at Conference Hall Foyer by 12:00 PM.",
      jobs: [
        { name: "Registration", vacancies: 6, substituteCount: 1, wageType: "DAILY" as const, wage: "650.00", requiredSkills: ["Good Communication", "English"], eligibility: "Check in delegates and hand over conference kits." },
        { name: "Guest management", vacancies: 5, substituteCount: 1, wageType: "DAILY" as const, wage: "600.00", requiredSkills: ["Hospitality", "English"], eligibility: "Escort keynote speakers and VIP guests." },
        { name: "Stage & Mic Support", vacancies: 4, substituteCount: 1, wageType: "DAILY" as const, wage: "700.00", requiredSkills: ["Tech-savvy", "Punctual"], eligibility: "Handle presentation cues and audience Q&A mics." },
      ],
    },
  ];

  const createdEvents: Array<{ id: string; title: string; jobs: Array<{ id: string; name: string; wage: number }> }> = [];

  for (const spec of eventsSpec) {
    let existing = await prisma.event.findFirst({
      where: { title: { in: spec.matchTitles } },
      include: { jobs: true },
    });

    if (existing) {
      await prisma.event.update({
        where: { id: existing.id },
        data: {
          organizerId: org.id,
          title: spec.title,
          category: spec.category,
          venue: spec.venue,
          city: spec.city,
          latitude: spec.latitude,
          longitude: spec.longitude,
          posterUrl: spec.posterUrl,
          startsAt: spec.startsAt,
          endsAt: spec.endsAt,
          applicationDeadline: spec.applicationDeadline,
          description: spec.description,
          status: "PUBLISHED",
        },
      });

      // Ensure each role exists (update matching names, add missing ones)
      for (const j of spec.jobs) {
        const foundJob = existing.jobs.find((ej) => ej.name.toLowerCase() === j.name.toLowerCase());
        if (foundJob) {
          await prisma.eventJob.update({
            where: { id: foundJob.id },
            data: {
              vacancies: j.vacancies,
              substituteCount: j.substituteCount,
              wageType: j.wageType,
              wage: j.wage,
              requiredSkills: j.requiredSkills,
              eligibility: j.eligibility,
            },
          });
        } else {
          await prisma.eventJob.create({
            data: {
              eventId: existing.id,
              ...j,
            },
          });
        }
      }

      const refreshed = await prisma.event.findUniqueOrThrow({
        where: { id: existing.id },
        include: { jobs: true },
      });
      existing = refreshed;
    } else {
      existing = await prisma.event.create({
        data: {
          organizerId: org.id,
          title: spec.title,
          category: spec.category,
          venue: spec.venue,
          city: spec.city,
          latitude: spec.latitude,
          longitude: spec.longitude,
          posterUrl: spec.posterUrl,
          startsAt: spec.startsAt,
          endsAt: spec.endsAt,
          applicationDeadline: spec.applicationDeadline,
          description: spec.description,
          status: "PUBLISHED",
          jobs: { create: spec.jobs },
        },
        include: { jobs: true },
      });
    }

    // Ensure upfront PlatformFee is recorded as PAID (matches Publish & Pay Admin flow)
    const baseWages = existing.jobs.reduce((sum, j) => sum + j.vacancies * Number(j.wage), 0);
    const feeAmount = Math.round(baseWages * 0.1);
    await prisma.platformFee.upsert({
      where: { eventId: existing.id },
      create: {
        eventId: existing.id,
        baseAmount: baseWages,
        rate: 0.1,
        feeAmount,
        status: "PAID",
        receiptRef: `UTR-${existing.id.slice(-8).toUpperCase()}`,
        paidAt: new Date(),
      },
      update: {
        baseAmount: baseWages,
        feeAmount,
        status: "PAID",
      },
    });

    createdEvents.push({
      id: existing.id,
      title: existing.title,
      jobs: existing.jobs.map((j) => ({ id: j.id, name: j.name, wage: Number(j.wage) })),
    });
  }

  // 5. Realistic Applications & Payments for Crew, Attendance, and Admin Payouts
  const musicEv = createdEvents.find((e) => e.title === "Music Concert");
  const kreyaEv = createdEvents.find((e) => e.title === "Kreya Art Exhibition");
  const foodEv = createdEvents.find((e) => e.title === "Foodishh Food Festival");
  const katcheriEv = createdEvents.find((e) => e.title === "XV Katcheri Concert");
  const marathonEv = createdEvents.find((e) => e.title === "Yellow Marathon");

  const upsertApp = async (
    eventId: string,
    eventJobId: string,
    workerId: string,
    status: "CONFIRMED" | "WAITLISTED",
    attendance?: "CHECKED_IN" | "CHECKED_OUT",
    paymentStatus?: "PENDING" | "RECORDED" | "CONFIRMED",
    wageAmount?: number,
    upiRef?: string
  ) => {
    const app = await prisma.application.upsert({
      where: { workerId_eventId: { workerId, eventId } },
      create: { eventId, eventJobId, workerId, status },
      update: { eventJobId, status },
    });

    if (attendance) {
      await prisma.attendance.upsert({
        where: { applicationId: app.id },
        create: {
          applicationId: app.id,
          status: attendance,
          checkInAt: new Date(Date.now() - 4 * 3600 * 1000),
          checkOutAt: attendance === "CHECKED_OUT" ? new Date(Date.now() - 3600 * 1000) : null,
        },
        update: { status: attendance },
      });
    }

    if (paymentStatus && wageAmount) {
      await prisma.workerPayment.upsert({
        where: { applicationId: app.id },
        create: {
          applicationId: app.id,
          amount: wageAmount,
          status: paymentStatus,
          upiReference: paymentStatus !== "PENDING" ? (upiRef || `UTR${app.id.slice(-8).toUpperCase()}`) : null,
          paidAt: paymentStatus !== "PENDING" ? new Date() : null,
          confirmedAt: paymentStatus === "CONFIRMED" ? new Date() : null,
        },
        update: {
          amount: wageAmount,
          status: paymentStatus,
        },
      });
    }
  };

  // Demo Volunteer (Arjun) confirmed on Music Concert & XV Katcheri
  if (musicEv && musicEv.jobs[0]) {
    await upsertApp(musicEv.id, musicEv.jobs[0].id, vol.id, "CONFIRMED", "CHECKED_OUT", "RECORDED", musicEv.jobs[0].wage, "UPI9921001834");
  }
  if (katcheriEv && katcheriEv.jobs[0]) {
    await upsertApp(katcheriEv.id, katcheriEv.jobs[0].id, vol.id, "CONFIRMED");
  }

  // Spread extra volunteers across events so crew lists & fill bars look vibrant
  const [priya, vikram, sneha, karthik] = extraVolunteers;
  if (musicEv && priya && vikram) {
    await upsertApp(musicEv.id, musicEv.jobs[1]?.id || musicEv.jobs[0].id, priya.id, "CONFIRMED");
    await upsertApp(musicEv.id, musicEv.jobs[0].id, vikram.id, "CONFIRMED", "CHECKED_OUT", "PENDING", musicEv.jobs[0].wage);
  }
  if (kreyaEv && sneha && priya) {
    await upsertApp(kreyaEv.id, kreyaEv.jobs[0].id, sneha.id, "CONFIRMED");
    await upsertApp(kreyaEv.id, kreyaEv.jobs[1]?.id || kreyaEv.jobs[0].id, priya.id, "CONFIRMED");
  }
  if (foodEv && priya && karthik) {
    await upsertApp(foodEv.id, foodEv.jobs[0].id, priya.id, "CONFIRMED");
    await upsertApp(foodEv.id, foodEv.jobs[1]?.id || foodEv.jobs[0].id, karthik.id, "CONFIRMED");
  }
  if (marathonEv && vikram && karthik) {
    await upsertApp(marathonEv.id, marathonEv.jobs[0].id, vikram.id, "CONFIRMED");
    await upsertApp(marathonEv.id, marathonEv.jobs[1]?.id || marathonEv.jobs[0].id, karthik.id, "WAITLISTED");
  }

  // 6. Seed notifications for primary volunteer
  const noticeCount = await prisma.notification.count({ where: { userId: vol.id } });
  if (noticeCount === 0) {
    await prisma.notification.createMany({
      data: [
        {
          userId: vol.id,
          type: "PAYMENT_RECORDED",
          title: "Payout sent by CrewHub Admin",
          body: "Music Concert: ₹650 sent by CrewHub Admin. Confirm if you received it.",
          link: "/worker/payments",
        },
        {
          userId: vol.id,
          type: "APPLICATION_CONFIRMED",
          title: "Application confirmed",
          body: "XV Katcheri Concert: you are confirmed for Registration & Ticketing.",
          link: "/worker/applications",
          readAt: new Date(),
        },
      ],
    });
  }

  console.log("SUCCESS: Seeded 7 poster events, 2 organizers, 5 volunteers, and live crew assignments!");
}

main()
  .catch((e) => {
    console.error("Seeding failed:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
