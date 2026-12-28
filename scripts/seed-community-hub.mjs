/**
 * Seeds Full Community Experience tables (Pulse SOS, Circles, Resources,
 * Arena Challenges & Entries, Meetups, RSVPs/Passes, and CERA Insights Polls).
 *
 * Called directly by `scripts/seed-demo-data.mjs` or standalone via:
 *   node scripts/seed-community-hub.mjs
 */

import fs from "node:fs";
import path from "node:path";
import { Pool } from "@neondatabase/serverless";

if (fs.existsSync(".env.local")) {
  process.loadEnvFile(".env.local");
}

const SEED_PUBLIC_DIR = path.resolve("public/images/seed");
function pickImg(fileName, fallback) {
  return fs.existsSync(path.join(SEED_PUBLIC_DIR, fileName))
    ? `/images/seed/${fileName}`
    : fallback;
}

export async function clearCommunityHubSeed(client) {
  await client.query(`DELETE FROM circle_polls WHERE id LIKE 'seed_%'`);
  await client.query(`DELETE FROM circle_meetup_rsvps WHERE id LIKE 'seed_%'`);
  await client.query(`DELETE FROM circle_meetups WHERE id LIKE 'seed_%'`);
  await client.query(`DELETE FROM arena_entries WHERE id LIKE 'seed_%'`);
  await client.query(`DELETE FROM arena_challenges WHERE id LIKE 'seed_%'`);
  await client.query(`DELETE FROM circle_group_resources WHERE id LIKE 'seed_%'`);
  await client.query(`DELETE FROM circle_group_members WHERE id LIKE 'seed_%'`);
  await client.query(`DELETE FROM circle_groups WHERE id LIKE 'seed_%'`);
  await client.query(`DELETE FROM circle_sos_replies WHERE id LIKE 'seed_%'`);
  await client.query(`DELETE FROM circle_sos_requests WHERE id LIKE 'seed_%'`);
}

export async function seedCommunityHub(client, adminUser) {
  const nehaId = "seed_usr_neha";
  const aditiId = "seed_usr_aditi";
  const amanId = "seed_usr_aman";
  const riyaId = "seed_usr_riya";
  const kunalId = "seed_usr_kunal";
  const rohanId = "seed_usr_rohan";

  // -----------------------------------------------------------------
  // 1. CIRCLES (Screens 06-11)
  // -----------------------------------------------------------------
  const groups = [
    {
      id: "seed_grp_indore_crew",
      name: "Indore Event Crew",
      slug: "indore-event-crew",
      industry: "Events & Experiences",
      city: "Indore",
      visibility: "public",
      description: "Local crews to share advice, jobs, technical checklists, and weekend meetups.",
      hostName: "Neha Joshi",
      hostUserId: nehaId,
      hostAvatarUrl: pickImg("avatar-neha-joshi.jpg", "/images/explore/demo-anchor.jpg"),
      coverUrl: pickImg("cover-indore-crew.jpg", "/images/cera/hero-skyline.jpg"),
      memberCount: 1248,
      rituals: [
        {
          title: "10 PM Adda",
          cadence: "Daily Q&A thread",
          imageUrl: pickImg("post-rain-show.jpg", "/images/cera/hero-skyline.jpg"),
        },
        {
          title: "Sunday Poha Meet",
          cadence: "First Sunday • 9 AM",
          imageUrl: pickImg("meetup-poha-meet.jpg", "/images/cera/hero-skyline.jpg"),
        },
      ],
      rules: "Ask before sharing client files. Respect crew quotes & private SOS replies.",
      subGroups: [
        {
          name: "Stage Designers",
          imageUrl: pickImg("arena-folded-light.jpg", "/images/cera/portfolio-wave.jpg"),
          memberCount: 312,
        },
        {
          name: "AV Crew",
          imageUrl: pickImg("meetup-lighting-lab.jpg", "/images/cera/hero-skyline.jpg"),
          memberCount: 418,
        },
        {
          name: "Local Production",
          imageUrl: pickImg("cover-indore-crew.jpg", "/images/cera/hero-skyline.jpg"),
          memberCount: 518,
        },
      ],
      approvalRequired: false,
      isAiDrafted: false,
    },
    {
      id: "seed_grp_stage_india",
      name: "Stage Designers India",
      slug: "stage-designers-india",
      industry: "Events & Experiences",
      city: "Indore",
      visibility: "private",
      description: "Private community of spatial designers, CAD artists, and scenic fabricators.",
      hostName: "Aditi Sen",
      hostUserId: aditiId,
      hostAvatarUrl: pickImg("avatar-aditi-sen.jpg", "/images/explore/demo-anchor.jpg"),
      coverUrl: pickImg("arena-folded-light.jpg", "/images/cera/portfolio-wave.jpg"),
      memberCount: 842,
      rituals: [
        {
          title: "Render Critique",
          cadence: "Wednesdays • 8 PM",
          imageUrl: pickImg("arena-folded-light.jpg", "/images/cera/portfolio-wave.jpg"),
        },
      ],
      rules: "Portfolio check required. Creator IP stays strictly with the artist.",
      subGroups: [
        {
          name: "Festival Arches",
          imageUrl: pickImg("arena-folded-light.jpg", "/images/cera/portfolio-wave.jpg"),
          memberCount: 280,
        },
        {
          name: "CAD & Rigging",
          imageUrl: pickImg("explore-dots-av.jpg", "/images/cera/hero-skyline.jpg"),
          memberCount: 194,
        },
      ],
      approvalRequired: true,
      isAiDrafted: false,
    },
    {
      id: "seed_grp_event_tech",
      name: "Event Tech & AI Builders",
      slug: "event-tech-ai-builders",
      industry: "Technology",
      city: "Bengaluru",
      visibility: "public",
      description: "Interactive activations, QR check-in stacks, AR/VR, and CERA workflow builders.",
      hostName: "Rohan Kapoor",
      hostUserId: rohanId,
      hostAvatarUrl: pickImg("avatar-rohan-kapoor.jpg", "/images/cera/hero-skyline.jpg"),
      coverUrl: pickImg("explore-dots-av.jpg", "/images/cera/hero-skyline.jpg"),
      memberCount: 416,
      rituals: [
        {
          title: "Demo Friday",
          cadence: "Fridays • 6 PM",
          imageUrl: pickImg("explore-dots-av.jpg", "/images/cera/hero-skyline.jpg"),
        },
      ],
      rules: "Share real benchmarks, live demos, and open integration recipes.",
      subGroups: [
        {
          name: "AR / Interactive",
          imageUrl: pickImg("explore-dots-av.jpg", "/images/cera/hero-skyline.jpg"),
          memberCount: 165,
        },
      ],
      approvalRequired: false,
      isAiDrafted: true,
    },
  ];

  for (const g of groups) {
    await client.query(
      `INSERT INTO circle_groups (
        id, name, slug, industry, city, visibility, description, host_name,
        host_user_id, host_avatar_url, cover_url, member_count, rituals_json,
        rules, sub_groups_json, approval_required, discussions_enabled,
        resources_enabled, is_ai_drafted, is_sample_demo
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13::jsonb,$14,$15::jsonb,$16,true,true,$17,true)
      ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name, cover_url = EXCLUDED.cover_url, host_avatar_url = EXCLUDED.host_avatar_url,
        rituals_json = EXCLUDED.rituals_json, sub_groups_json = EXCLUDED.sub_groups_json,
        member_count = EXCLUDED.member_count`,
      [
        g.id, g.name, g.slug, g.industry, g.city, g.visibility, g.description, g.hostName,
        g.hostUserId, g.hostAvatarUrl, g.coverUrl, g.memberCount, JSON.stringify(g.rituals),
        g.rules, JSON.stringify(g.subGroups), g.approvalRequired, g.isAiDrafted,
      ]
    );
  }

  // Group memberships
  const members = [
    ["seed_gm_1", "seed_grp_indore_crew", nehaId, "owner", "joined"],
    ["seed_gm_2", "seed_grp_indore_crew", aditiId, "member", "joined"],
    ["seed_gm_3", "seed_grp_indore_crew", amanId, "member", "joined"],
    ["seed_gm_4", "seed_grp_indore_crew", riyaId, "member", "joined"],
    ["seed_gm_5", "seed_grp_indore_crew", kunalId, "host", "joined"],
    ["seed_gm_6", "seed_grp_stage_india", aditiId, "owner", "joined"],
    ["seed_gm_7", "seed_grp_stage_india", nehaId, "member", "joined"],
    ["seed_gm_8", "seed_grp_event_tech", rohanId, "owner", "joined"],
    ["seed_gm_9", "seed_grp_event_tech", kunalId, "member", "joined"],
  ];
  if (adminUser) {
    members.push(["seed_gm_admin_1", "seed_grp_indore_crew", adminUser.id, "member", "joined"]);
  }
  for (const [id, gid, uid, role, status] of members) {
    await client.query(
      `INSERT INTO circle_group_members (id, group_id, user_id, role, status)
       VALUES ($1,$2,$3,$4,$5) ON CONFLICT (id) DO NOTHING`,
      [id, gid, uid, role, status]
    );
  }

  // Shared resources inside Indore Event Crew (Screen 10)
  const resources = [
    ["seed_res_1", "seed_grp_indore_crew", "Venue layouts.dwg", "DWG", "4.2 MB", "/docs/seed/doc-lighting-checklist.pdf", "Stage Designers", true, "Aditi Sen"],
    ["seed_res_2", "seed_grp_indore_crew", "Lighting checklist.pdf", "PDF", "185 KB", "/docs/seed/doc-lighting-checklist.pdf", "AV Crew", true, "Kunal Verma"],
    ["seed_res_3", "seed_grp_indore_crew", "Vendor brief.xlsx", "XLSX", "42 KB", "/docs/seed/doc-vendor-brief.xlsx", "Local Production", true, "Neha Joshi"],
    ["seed_res_4", "seed_grp_stage_india", "Festival Arch BOQ Template.xlsx", "XLSX", "48 KB", "/docs/seed/doc-vendor-brief.xlsx", "Festival Arches", true, "Aditi Sen"],
  ];
  for (const [id, gid, name, ftype, fsize, url, sg, mo, by] of resources) {
    await client.query(
      `INSERT INTO circle_group_resources (id, group_id, file_name, file_type, file_size, download_url, sub_group, members_only, uploaded_by_name)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT (id) DO NOTHING`,
      [id, gid, name, ftype, fsize, url, sg, mo, by]
    );
  }

  // -----------------------------------------------------------------
  // 2. QUICK HELP / SOS REQUESTS (Screens 03 & 05)
  // -----------------------------------------------------------------
  const sosList = [
    {
      id: "seed_sos_generator",
      authorUserId: amanId,
      authorName: "Aman Sharma",
      authorAvatarUrl: pickImg("avatar-aman-sharma.jpg", "/images/cera/hero-skyline.jpg"),
      categoryLabel: "URGENT",
      title: "Need a 40 kVA silent generator",
      description: "Primary backup tripped during stage rehearsal near Vijay Nagar. Need silent canopy unit + operator immediately with 3-phase cabling.",
      city: "Indore",
      area: "Vijay Nagar",
      timeWindow: "Within 2 hours",
      industry: "Events & Experiences",
      mediaUrl: pickImg("explore-generator.jpg", "/images/cera/hero-skyline.jpg"),
      radiusScope: "Nearby opted-in equipment providers (15 km)",
      privateRepliesOnly: true,
    },
    {
      id: "seed_sos_sound",
      authorUserId: nehaId,
      authorName: "Neha Joshi",
      authorAvatarUrl: pickImg("avatar-neha-joshi.jpg", "/images/explore/demo-anchor.jpg"),
      categoryLabel: "AV TECHNICIANS",
      title: "Need a sound engineer",
      description: "Line-array FOH mixer + wireless mic check for a 600 pax corporate townhall tomorrow afternoon.",
      city: "Indore",
      area: "Scheme 54",
      timeWindow: "Tomorrow • 4 PM",
      industry: "Events & Experiences",
      mediaUrl: pickImg("meetup-lighting-lab.jpg", "/images/cera/hero-skyline.jpg"),
      radiusScope: "Verified Indore AV specialists",
      privateRepliesOnly: true,
    },
  ];

  for (const s of sosList) {
    await client.query(
      `INSERT INTO circle_sos_requests (
        id, author_user_id, author_name, author_avatar_url, category_label, title,
        description, city, area, time_window, industry, media_url, radius_scope,
        private_replies_only, status, is_sample_demo
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,'open',true)
      ON CONFLICT (id) DO UPDATE SET
        media_url = EXCLUDED.media_url, author_avatar_url = EXCLUDED.author_avatar_url`,
      [
        s.id, s.authorUserId, s.authorName, s.authorAvatarUrl, s.categoryLabel, s.title,
        s.description, s.city, s.area, s.timeWindow, s.industry, s.mediaUrl, s.radiusScope,
        s.privateRepliesOnly,
      ]
    );
  }

  await client.query(
    `INSERT INTO circle_sos_replies (id, sos_id, author_user_id, author_name, author_role, message, is_private)
     VALUES ($1,$2,$3,$4,$5,$6,true) ON CONFLICT (id) DO NOTHING`,
    [
      "seed_sos_rep_1",
      "seed_sos_generator",
      kunalId,
      "Kunal Verma",
      "Dots Production • AV Director",
      "We have a 40 kVA silent canopy unit on trailer 20 min from Vijay Nagar. Operator + cable ramps ready — ₹14,500/shift.",
    ]
  );

  // -----------------------------------------------------------------
  // 3. ARENA CHALLENGES & ENTRIES (Screens 12-16)
  // -----------------------------------------------------------------
  const challenges = [
    {
      id: "seed_chal_folded_light",
      circleGroupId: "seed_grp_indore_crew",
      type: "challenge",
      badgeLabel: "DESIGN CHALLENGE",
      title: "Design a festival entrance",
      subtitle: "Indore Design Festival • Sculptural illuminated gateway concept",
      orgName: "Indore Event Crew",
      prizeLabel: "₹25,000 prize",
      deadlineLabel: "12 Jan 6 pm IST",
      city: "Indore",
      industry: "Events & Experiences",
      coverUrl: pickImg("arena-folded-light.jpg", "/images/cera/portfolio-wave.jpg"),
      deliverables: ["2 renders and a concept PDF", "Fabrication feasibility notes", "Lighting wash specification"],
      eligibility: "Open to designers",
      evaluationMode: "Jury review",
      ipTerms: "Rights retained by creator, separate production agreement",
      totalEntriesCount: 24,
      linkedProjectId: "seed_proj_folded_light",
      linkedRfqId: "seed_rfq_folded",
      status: "awarded",
    },
    {
      id: "seed_chal_fashion_photo",
      circleGroupId: "seed_grp_indore_crew",
      type: "gig",
      badgeLabel: "PAID GIG",
      title: "Photographers for a fashion show",
      subtitle: "Autumn Couture Week • Backstage + runway editorial coverage",
      orgName: "Frame Works",
      prizeLabel: "Paid gig • ₹18,000/day",
      deadlineLabel: "Closes 8 Jan",
      city: "Indore",
      industry: "Fashion",
      coverUrl: pickImg("explore-fashion-photo.jpg", "/images/cera/portfolio-wave.jpg"),
      deliverables: ["120+ color-graded stills", "Same-day 15 social highlights"],
      eligibility: "Fashion & runway photographers",
      evaluationMode: "Portfolio shortlist",
      ipTerms: "Joint editorial credit • Commercial usage license",
      totalEntriesCount: 11,
      linkedProjectId: null,
      linkedRfqId: null,
      status: "open",
    },
  ];

  for (const c of challenges) {
    await client.query(
      `INSERT INTO arena_challenges (
        id, circle_group_id, type, badge_label, title, subtitle, org_name,
        prize_label, deadline_label, city, industry, cover_url, deliverables_json,
        eligibility, evaluation_mode, ip_terms, total_entries_count,
        linked_project_id, linked_rfq_id, status, is_sample_demo
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13::jsonb,$14,$15,$16,$17,$18,$19,$20,true)
      ON CONFLICT (id) DO UPDATE SET
        cover_url = EXCLUDED.cover_url, linked_project_id = EXCLUDED.linked_project_id,
        linked_rfq_id = EXCLUDED.linked_rfq_id, status = EXCLUDED.status`,
      [
        c.id, c.circleGroupId, c.type, c.badgeLabel, c.title, c.subtitle, c.orgName,
        c.prizeLabel, c.deadlineLabel, c.city, c.industry, c.coverUrl,
        JSON.stringify(c.deliverables), c.eligibility, c.evaluationMode, c.ipTerms,
        c.totalEntriesCount, c.linkedProjectId, c.linkedRfqId, c.status,
      ]
    );
  }

  const entries = [
    {
      id: "seed_ent_folded_light",
      challengeId: "seed_chal_folded_light",
      authorUserId: aditiId,
      authorName: "Aditi Sen",
      authorAvatarUrl: pickImg("avatar-aditi-sen.jpg", "/images/explore/demo-anchor.jpg"),
      title: "Folded Light",
      summary: "30ft sculptural origami arch with concealed warm amber LED washes and modular steel frame for 8-day build.",
      portfolioUrl: "https://behance.net/aditisen",
      mediaUrl: pickImg("arena-folded-light.jpg", "/images/cera/portfolio-wave.jpg"),
      score: 92,
      status: "winner",
      timeline: [
        { label: "Submitted", date: "10 Jan", done: true },
        { label: "Eligibility checked", date: "12 Jan", done: true },
        { label: "Shortlisted", date: "13 Jan", done: true },
        { label: "Jury selected winner", date: "15 Jan", done: true },
      ],
      juryNote: "Strong architectural silhouette, realistic wind-load geometry, and fastest rigging footprint.",
    },
    {
      id: "seed_ent_amber_wave",
      challengeId: "seed_chal_folded_light",
      authorUserId: amanId,
      authorName: "Aman Sharma",
      authorAvatarUrl: pickImg("avatar-aman-sharma.jpg", "/images/cera/hero-skyline.jpg"),
      title: "Amber Wave",
      summary: "Curved tensile fabric tunnel illuminated with addressable DMX pixel strips.",
      portfolioUrl: "https://behance.net/amansharma",
      mediaUrl: pickImg("explore-dots-av.jpg", "/images/cera/portfolio-wave.jpg"),
      score: 88,
      status: "shortlisted",
      timeline: [
        { label: "Submitted", date: "10 Jan", done: true },
        { label: "Eligibility checked", date: "12 Jan", done: true },
        { label: "Shortlisted", date: "13 Jan", done: true },
        { label: "Jury decision pending", date: "15 Jan", done: false },
      ],
      juryNote: "Clean visual rhythm; slightly higher fabrication lead time than Folded Light.",
    },
    {
      id: "seed_ent_gateway",
      challengeId: "seed_chal_folded_light",
      authorUserId: kunalId,
      authorName: "Kunal Verma",
      authorAvatarUrl: pickImg("avatar-kunal-verma.jpg", "/images/cera/hero-skyline.jpg"),
      title: "Gateway",
      summary: "Twin LED-clad truss pylons framing an interactive audio-reactive welcome corridor.",
      portfolioUrl: "https://dotsproduction.in",
      mediaUrl: pickImg("cover-indore-crew.jpg", "/images/cera/hero-skyline.jpg"),
      score: 84,
      status: "shortlisted",
      timeline: [
        { label: "Submitted", date: "11 Jan", done: true },
        { label: "Eligibility checked", date: "12 Jan", done: true },
        { label: "Shortlisted", date: "13 Jan", done: true },
        { label: "Jury decision pending", date: "15 Jan", done: false },
      ],
      juryNote: "Impressive tech integration; higher power draw.",
    },
  ];

  for (const e of entries) {
    await client.query(
      `INSERT INTO arena_entries (
        id, challenge_id, author_user_id, author_name, author_avatar_url,
        title, summary, portfolio_url, media_url, score, status,
        timeline_json, jury_note, is_sample_demo
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12::jsonb,$13,true)
      ON CONFLICT (id) DO UPDATE SET
        media_url = EXCLUDED.media_url, author_avatar_url = EXCLUDED.author_avatar_url,
        score = EXCLUDED.score, status = EXCLUDED.status`,
      [
        e.id, e.challengeId, e.authorUserId, e.authorName, e.authorAvatarUrl,
        e.title, e.summary, e.portfolioUrl, e.mediaUrl, e.score, e.status,
        JSON.stringify(e.timeline), e.juryNote,
      ]
    );
  }

  // -----------------------------------------------------------------
  // 4. MEETUPS, WORKSHOPS, RSVPs & POLL (Screens 17-21)
  // -----------------------------------------------------------------
  const meetups = [
    {
      id: "seed_meet_poha",
      circleGroupId: "seed_grp_indore_crew",
      kind: "meetup",
      title: "Sunday Poha Meet",
      description: "Free casual morning catch-up for event producers, designers, photographers, and tech builders in Indore.",
      hostName: "Neha Joshi",
      hostUserId: nehaId,
      dateLabel: "Sun, 3 Jan • 9:00 am",
      startIso: "2027-01-03T03:30:00Z",
      endIso: "2027-01-03T05:30:00Z",
      locationLabel: "Vijay Nagar, Indore",
      city: "Indore",
      industry: "Events & Experiences",
      coverUrl: pickImg("meetup-poha-meet.jpg", "/images/cera/hero-skyline.jpg"),
      capacity: 40,
      registeredCount: 18,
      checkedInCount: 0,
      waitlistCount: 0,
      priceLabel: "Free",
      waitlistEnabled: true,
      coHostName: "Aman Sharma",
      runOfShow: [
        { id: "ros_1", label: "Coffee & Poha intros", status: "upcoming" },
        { id: "ros_2", label: "Local gig board & crew swap", status: "upcoming" },
        { id: "ros_3", label: "Group photo & wrap", status: "upcoming" },
      ],
      status: "upcoming",
    },
    {
      id: "seed_meet_lighting",
      circleGroupId: "seed_grp_indore_crew",
      kind: "workshop",
      title: "Stage Lighting Lab",
      description: "Hands-on DMX console programming, IP65 outdoor rigging, and wash balancing session led by Dots Production.",
      hostName: "Kunal Verma",
      hostUserId: kunalId,
      dateLabel: "Sat, 23 Jan • 10:00 am",
      startIso: "2027-01-23T04:30:00Z",
      endIso: "2027-01-23T07:30:00Z",
      locationLabel: "Indore • Studio 2",
      city: "Indore",
      industry: "Events & Experiences",
      coverUrl: pickImg("meetup-lighting-lab.jpg", "/images/cera/hero-skyline.jpg"),
      capacity: 30,
      registeredCount: 30,
      checkedInCount: 24,
      waitlistCount: 4,
      priceLabel: "Free",
      waitlistEnabled: true,
      coHostName: "Riya Mehta",
      runOfShow: [
        { id: "ros_w1", label: "Welcome", status: "complete" },
        { id: "ros_w2", label: "Console demo", status: "live" },
        { id: "ros_w3", label: "Q&A", status: "upcoming" },
      ],
      status: "live",
    },
  ];

  for (const m of meetups) {
    await client.query(
      `INSERT INTO circle_meetups (
        id, circle_group_id, kind, title, description, host_name, host_user_id,
        date_label, start_iso, end_iso, location_label, city, industry, cover_url,
        capacity, registered_count, checked_in_count, waitlist_count, price_label,
        waitlist_enabled, co_host_name, run_of_show_json, status, is_sample_demo
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22::jsonb,$23,true)
      ON CONFLICT (id) DO UPDATE SET
        cover_url = EXCLUDED.cover_url, registered_count = EXCLUDED.registered_count,
        checked_in_count = EXCLUDED.checked_in_count, waitlist_count = EXCLUDED.waitlist_count,
        run_of_show_json = EXCLUDED.run_of_show_json`,
      [
        m.id, m.circleGroupId, m.kind, m.title, m.description, m.hostName, m.hostUserId,
        m.dateLabel, m.startIso, m.endIso, m.locationLabel, m.city, m.industry, m.coverUrl,
        m.capacity, m.registeredCount, m.checkedInCount, m.waitlistCount, m.priceLabel,
        m.waitlistEnabled, m.coHostName, JSON.stringify(m.runOfShow), m.status,
      ]
    );
  }

  // RSVPs for demo attendees + Admin demo pass on Sunday Poha Meet (Screen 18)
  const rsvps = [
    ["seed_rsvp_1", "seed_meet_lighting", aditiId, "Aditi Sen", "Spatial Designer", "CERA-LAB-101", "checked_in"],
    ["seed_rsvp_2", "seed_meet_lighting", amanId, "Aman Sharma", "Event Operations", "CERA-LAB-102", "checked_in"],
    ["seed_rsvp_3", "seed_meet_lighting", riyaId, "Riya Mehta", "Stage Manager", "CERA-LAB-103", "confirmed"],
    ["seed_rsvp_4", "seed_meet_lighting", rohanId, "Rohan Kapoor", "Product Lead", "CERA-LAB-104", "waitlisted"],
    ["seed_rsvp_5", "seed_meet_poha", nehaId, "Neha Joshi", "Event Producer", "CERA-POHA-201", "confirmed"],
    ["seed_rsvp_6", "seed_meet_poha", aditiId, "Aditi Sen", "Spatial Designer", "CERA-POHA-202", "confirmed"],
  ];
  if (adminUser) {
    rsvps.push([
      "seed_rsvp_admin_poha",
      "seed_meet_poha",
      adminUser.id,
      adminUser.name || "Gourav Sharma",
      "CERA Member",
      "CERA-POHA-DEMO",
      "confirmed",
    ]);
  }
  for (const [id, mid, uid, name, role, code, status] of rsvps) {
    await client.query(
      `INSERT INTO circle_meetup_rsvps (id, meetup_id, user_id, attendee_name, attendee_role, pass_code, status, checked_in_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       ON CONFLICT (id) DO NOTHING`,
      [id, mid, uid, name, role, code, status, status === "checked_in" ? new Date() : null]
    );
  }

  // CERA Insights Poll (Screen 19)
  await client.query(
    `INSERT INTO circle_polls (
      id, circle_group_id, org_label, question, options_json, voted_by_json,
      suggested_title, suggested_seats, preferred_time, status, is_sample_demo
    ) VALUES ($1,$2,$3,$4,$5::jsonb,'{}'::jsonb,$6,$7,$8,'open',true)
    ON CONFLICT (id) DO UPDATE SET
      options_json = EXCLUDED.options_json`,
    [
      "seed_poll_lighting",
      "seed_grp_indore_crew",
      "Indore Event Crew",
      "Should we host a lighting lab?",
      JSON.stringify([
        { id: "yes", label: "Yes", votes: 48 },
        { id: "maybe", label: "Maybe", votes: 20 },
        { id: "no", label: "No", votes: 12 },
      ]),
      "Stage Lighting Lab — Pilot Workshop",
      30,
      "Saturday morning",
    ]
  );

  console.log("  Community Hub:     3 circles, 4 resources, 2 SOS, 2 Arena challenges (3 entries), 2 meetups, 1 poll");
}

// Allow standalone execution
if (import.meta.url === `file://${process.argv[1].replace(/\\/g, "/")}`) {
  if (!process.env.DATABASE_URL) {
    console.error("Missing DATABASE_URL");
    process.exit(1);
  }
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await clearCommunityHubSeed(client);
    const adminRes = await client.query(`SELECT id, name, email FROM "user" WHERE email = $1 LIMIT 1`, ["s91999006@gmail.com"]);
    await seedCommunityHub(client, adminRes.rows[0] || null);
    await client.query("COMMIT");
    console.log("Standalone Community Hub seed complete.");
  } catch (e) {
    await client.query("ROLLBACK");
    console.error(e);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}
