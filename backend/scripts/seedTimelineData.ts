import dotenv from "dotenv";
import mongoose from "mongoose";
import ProgramTimeline from "../models/ProgramTimeline.js";

dotenv.config();

const seedTimelineData = async () => {
  try {
    // Connect to MongoDB
    const mongoUri = process.env.MONGO_URI;
    if (!mongoUri) {
      throw new Error("MONGO_URI environment variable is not set");
    }

    await mongoose.connect(mongoUri);
    console.log("✅ Connected to MongoDB");

    // Timeline data for 2025 based on official sources
    // Sources:
    // GSoC: https://developers.google.com/open-source/gsoc/timeline
    // LFX: https://docs.linuxfoundation.org/lfx/mentorship/mentorship-program-timelines
    // ESoC: https://www.esoc.dev/#timeline
    const timelines = [
      {
        program: "GSoC" as const,
        year: 2026,
        is_active: false, // Will be calculated dynamically based on phase dates
        application_url: "https://summerofcode.withgoogle.com/",
        official_url: "https://summerofcode.withgoogle.com/",
        phases: [
          {
            name: "Organization Application Period",
            start_date: new Date("2026-01-19T18:00:00Z"),
            end_date: new Date("2026-02-03T18:00:00Z"),
            description: "Mentoring organizations can submit applications to Google",
          },
          {
            name: "Organization Review Period",
            start_date: new Date("2026-02-03"),
            end_date: new Date("2026-02-18"),
            description: "Google program administrators review organization applications",
          },
          {
            name: "Accepted Organizations Announced",
            start_date: new Date("2026-02-19T18:00:00Z"),
            end_date: new Date("2026-02-19T18:00:00Z"),
            description: "List of accepted mentoring organizations published",
          },
          {
            name: "Discussion Period",
            start_date: new Date("2026-02-19"),
            end_date: new Date("2026-03-15"),
            description:
              "Potential GSoC contributors discuss application ideas with mentoring organizations",
          },
          {
            name: "Contributor Application Period",
            start_date: new Date("2026-03-16T18:00:00Z"),
            end_date: new Date("2026-03-31T18:00:00Z"),
            description: "GSoC contributor application period",
          },
          {
            name: "Proposal Review Period",
            start_date: new Date("2026-04-01"),
            end_date: new Date("2026-04-21T18:00:00Z"),
            description: "Org Admins review and rank contributor proposals",
          },
          {
            name: "Accepted Contributors Announced",
            start_date: new Date("2026-04-30T18:00:00Z"),
            end_date: new Date("2026-04-30T18:00:00Z"),
            description: "Accepted GSoC contributor projects announced",
          },
          {
            name: "Community Bonding Period",
            start_date: new Date("2026-05-01"),
            end_date: new Date("2026-05-24"),
            description:
              "GSoC contributors get to know mentors, read documentation, get up to speed",
          },
          {
            name: "Coding Period (Standard)",
            start_date: new Date("2026-05-25"),
            end_date: new Date("2026-08-24"),
            description: "Coding officially begins! (Standard 12 week coding projects)",
          },
          {
            name: "Midterm Evaluations",
            start_date: new Date("2026-07-06T18:00:00Z"),
            end_date: new Date("2026-07-10T18:00:00Z"),
            description: "Mentors and GSoC contributors submit midterm evaluations",
          },
          {
            name: "Final Evaluations (Standard)",
            start_date: new Date("2026-08-17T18:00:00Z"),
            end_date: new Date("2026-08-31T18:00:00Z"),
            description:
              "Final week: Contributors and Mentors submit final work and evaluations",
          },
          {
            name: "Extended Projects Period",
            start_date: new Date("2026-08-24"),
            end_date: new Date("2026-11-02"),
            description:
              "GSoC contributors with extended timelines continue coding",
          },
          {
            name: "Final Deadline (Extended)",
            start_date: new Date("2026-11-02T18:00:00Z"),
            end_date: new Date("2026-11-09T18:00:00Z"),
            description: "Final date for extended projects and mentor evaluations",
          },
        ],
      },
      {
        program: "LFX" as const,
        year: 2026,
        is_active: false, // Will be calculated dynamically based on phase dates
        application_url: "https://lfx.linuxfoundation.org/tools/mentorship/",
        official_url: "https://lfx.linuxfoundation.org/tools/mentorship/",
        phases: [
          {
            name: "Spring Term - Applications Open",
            start_date: new Date("2026-01-15"),
            end_date: new Date("2026-02-15"),
            description:
              "Mentorships available on LFX Mentorship (mid-January), mentee applications open (~4 weeks)",
          },
          {
            name: "Spring Term - Mentorship Period",
            start_date: new Date("2026-03-01"),
            end_date: new Date("2026-05-31"),
            description: "Spring Term: Full-time (12 weeks) or Part-time (24 weeks) mentorship",
          },
          {
            name: "Summer Term - Applications Open",
            start_date: new Date("2026-04-15"),
            end_date: new Date("2026-05-15"),
            description:
              "Mentorships available on LFX Mentorship (mid-April), mentee applications open (~4 weeks)",
          },
          {
            name: "Summer Term - Mentorship Period",
            start_date: new Date("2026-06-01"),
            end_date: new Date("2026-08-31"),
            description: "Summer Term: Full-time (12 weeks) or Part-time (24 weeks) mentorship",
          },
          {
            name: "Fall Term - Applications Open",
            start_date: new Date("2026-07-15"),
            end_date: new Date("2026-08-15"),
            description:
              "Mentorships available on LFX Mentorship (mid-July), mentee applications open (~4 weeks)",
          },
          {
            name: "Fall Term - Mentorship Period",
            start_date: new Date("2026-09-01"),
            end_date: new Date("2026-11-30"),
            description: "Fall Term: Full-time (12 weeks) or Part-time (24 weeks) mentorship",
          },
        ],
      },
      {
        program: "SoB" as const,
        year: 2025,
        is_active: false,
        application_url: "https://www.summerofbitcoin.org/",
        official_url: "https://www.summerofbitcoin.org/",
        phases: [
          {
            name: "Organization Applications",
            start_date: new Date("2024-10-01"),
            end_date: new Date("2024-11-30"),
            description: "Organizations apply to participate in Summer of Bitcoin",
          },
          {
            name: "Student Application Period",
            start_date: new Date("2025-01-15"),
            end_date: new Date("2025-03-15"),
            description: "Students submit proposals for Bitcoin-related projects",
          },
          {
            name: "Coding Period",
            start_date: new Date("2025-06-01"),
            end_date: new Date("2025-08-31"),
            description: "Main development phase for Bitcoin projects",
          },
        ],
      },
      {
        program: "ESoC" as const,
        year: 2025,
        is_active: false, // Will be calculated dynamically based on phase dates
        application_url: "https://www.esoc.dev/",
        official_url: "https://www.esoc.dev/",
        phases: [
          {
            name: "Project Release - Batch 1",
            start_date: new Date("2025-03-27"),
            end_date: new Date("2025-03-27"),
            description: "First batch of 2025 projects released",
          },
          {
            name: "Project Release - Batch 2",
            start_date: new Date("2025-04-10"),
            end_date: new Date("2025-04-10"),
            description: "Second batch of 2025 projects released",
          },
          {
            name: "Project Release - Batch 3",
            start_date: new Date("2025-04-25"),
            end_date: new Date("2025-04-25"),
            description: "Third batch of 2025 projects released",
          },
          {
            name: "Application Period",
            start_date: new Date("2025-03-27"),
            end_date: new Date("2025-05-15"),
            description:
              "Applicants register for ESoC and follow project-specific application steps. Results announced no later than 6 weeks after application deadline",
          },
          {
            name: "Coding Period",
            start_date: new Date("2025-06-01"),
            end_date: new Date("2025-08-31"),
            description: "Main development phase for European Summer of Code projects",
          },
        ],
      },
    ];

    // Clear existing data for these programs/years
    for (const timeline of timelines) {
      await ProgramTimeline.deleteOne({
        program: timeline.program,
        year: timeline.year,
      });
    }

    // Insert new timeline data
    for (const timeline of timelines) {
      await ProgramTimeline.create(timeline);
      console.log(`✅ Created timeline for ${timeline.program} ${timeline.year}`);
    }

    console.log("\n✅ Timeline data seeded successfully!");
    process.exit(0);
  } catch (error) {
    console.error("❌ Error seeding timeline data:", error);
    process.exit(1);
  }
};

seedTimelineData();
