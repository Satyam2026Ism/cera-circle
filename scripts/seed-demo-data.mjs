/**
 * Repeatable Demo Data Seed Script for CERA Circle (Neon Postgres)
 *
 * Usage:
 *   node scripts/seed-demo-data.mjs            # Upsert / seed realistic demo pack (safe for Admin account)
 *   node scripts/seed-demo-data.mjs --reset    # Remove ONLY seeded demo records (keeps real users & Admin safe)
 *
 * Safety:
 *   - NEVER touches or deletes Admin account `s91999006@gmail.com` or real user accounts.
 *   - All seeded users use `@demo.ceracircle.local` emails and `seed_usr_*` IDs.
 *   - All seeded rows use deterministic `seed_*` IDs so re-running is fully idempotent.
 */

import fs from "node:fs";
import path from "node:path";
import { Pool } from "@neondatabase/serverless";
import { clearCommunityHubSeed, seedCommunityHub } from "./seed-community-hub.mjs";

if (fs.existsSync(".env.local")) {
  process.loadEnvFile(".env.local");
}

if (!process.env.DATABASE_URL) {
  console.error("Missing DATABASE_URL in environment / .env.local");
  process.exit(1);
}

const isResetOnly = process.argv.includes("--reset");
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const SEED_PUBLIC_DIR = path.resolve("public/images/seed");

function pickImg(fileName, fallback) {
  return fs.existsSync(path.join(SEED_PUBLIC_DIR, fileName))
    ? `/images/seed/${fileName}`
    : fallback;
}

async function clearSeededData(client) {
  console.log("Cleaning previously seeded demo rows (preserving real & admin users)...");
  await clearCommunityHubSeed(client);
  await client.query(`DELETE FROM circle_comments WHERE id LIKE 'seed_%'`);
  await client.query(`DELETE FROM circle_posts WHERE id LIKE 'seed_%'`);
  await client.query(`DELETE FROM circle_connections WHERE id LIKE 'seed_%'`);
  await client.query(`DELETE FROM task_submissions WHERE id LIKE 'seed_%'`);
  await client.query(`DELETE FROM work_orders WHERE id LIKE 'seed_%'`);
  await client.query(`DELETE FROM vendor_quotations WHERE id LIKE 'seed_%'`);
  await client.query(`DELETE FROM vendor_rfqs WHERE id LIKE 'seed_%'`);
  await client.query(`DELETE FROM project_closures WHERE id LIKE 'seed_%'`);
  await client.query(`DELETE FROM work_tasks WHERE id LIKE 'seed_%'`);
  await client.query(`DELETE FROM work_projects WHERE id LIKE 'seed_%'`);
  await client.query(`DELETE FROM project_briefs WHERE id LIKE 'seed_%'`);
  await client.query(`DELETE FROM work_opportunities WHERE id LIKE 'seed_%'`);
  await client.query(`DELETE FROM explore_interests WHERE id LIKE 'seed_%'`);
  await client.query(`DELETE FROM explore_listings WHERE id LIKE 'seed_%'`);
  await client.query(`DELETE FROM business_roles WHERE id LIKE 'seed_%'`);
  await client.query(`DELETE FROM business_departments WHERE id LIKE 'seed_%'`);
  await client.query(`DELETE FROM business_portfolio_items WHERE id LIKE 'seed_%'`);
  await client.query(`DELETE FROM business_memberships WHERE id LIKE 'seed_%'`);
  await client.query(`DELETE FROM businesses WHERE id LIKE 'seed_%'`);
  await client.query(`DELETE FROM "user" WHERE id LIKE 'seed_usr_%' OR email LIKE '%@demo.ceracircle.local'`);
}

async function runSeed() {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    await clearSeededData(client);
    if (isResetOnly) {
      await client.query("COMMIT");
      console.log("Reset complete — only seeded demo data was removed.");
      return;
    }

    // Detect Admin account safely (never modified or overwritten)
    const adminRes = await client.query(
      `SELECT id, name, email FROM "user" WHERE email = $1 LIMIT 1`,
      ["s91999006@gmail.com"]
    );
    const adminUser = adminRes.rows[0] || null;
    if (adminUser) {
      console.log(`Preserving Admin account: ${adminUser.name} <${adminUser.email}>`);
    }
    const adminBizRes = adminUser
      ? await client.query(
          `SELECT id, name FROM businesses WHERE owner_id = $1 ORDER BY created_at ASC LIMIT 1`,
          [adminUser.id]
        )
      : { rows: [] };
    const adminBiz = adminBizRes.rows[0] || null;

    // -----------------------------------------------------------------
    // 1. PEOPLE / INDIVIDUAL PROFESSIONALS (8 realistic demo profiles)
    // -----------------------------------------------------------------
    const PEOPLE = [
      {
        id: "seed_usr_aditi",
        name: "Aditi Sen",
        email: "aditi.sen@demo.ceracircle.local",
        designation: "Spatial Designer",
        industry: "Events & Experiences",
        industries: ["Events & Experiences", "Real Estate"],
        location: "Indore, India",
        bio: "Designs sculptural festival entrances, stage sets, and experiential brand pavilions across India.",
        availability: "Project-based (~25 hrs/week)",
        pricing: "Per Project",
        avatar: pickImg("avatar-aditi-sen.jpg", "/images/explore/demo-anchor.jpg"),
        verified: "verified",
        skills: [
          ["3D Design", "expert"],
          ["Stage Concepts", "expert"],
          ["AutoCAD", "advanced"],
          ["Spatial Design", "expert"],
        ],
        exp: { company: "Sen Spatial Studio", role: "Principal Designer", start: "2021" },
        portfolio: {
          title: "Folded Light — Festival Entrance",
          summary: "30ft sculptural origami entrance arch shortlisted #1 (92/100) for Indore Design Festival.",
          media: pickImg("arena-folded-light.jpg", "/images/cera/portfolio-wave.jpg"),
        },
      },
      {
        id: "seed_usr_neha",
        name: "Neha Joshi",
        email: "neha.joshi@demo.ceracircle.local",
        designation: "Event Producer & Community Host",
        industry: "Events & Experiences",
        industries: ["Events & Experiences", "Business & Everyday Work"],
        location: "Indore, India",
        bio: "Leads live event production and hosts Indore Event Crew (1,248 members) with weekly 10 PM Adda threads.",
        availability: "Full-time",
        pricing: "Per Project",
        avatar: pickImg("avatar-neha-joshi.jpg", "/images/explore/demo-anchor.jpg"),
        verified: "verified",
        skills: [
          ["Event Management", "expert"],
          ["Show Calling", "expert"],
          ["Client Servicing", "advanced"],
          ["On-Ground Operations", "expert"],
        ],
        exp: { company: "Indore Event Crew", role: "Lead Producer & Host", start: "2020" },
        portfolio: {
          title: "Monsoon Music Fest — Rain-Proof Ops",
          summary: "Zero-downtime outdoor stage execution for 3,500+ attendees during peak monsoon.",
          media: pickImg("post-rain-show.jpg", "/images/cera/hero-skyline.jpg"),
        },
      },
      {
        id: "seed_usr_aman",
        name: "Aman Sharma",
        email: "aman.sharma@demo.ceracircle.local",
        designation: "Event Operations Specialist",
        industry: "Events & Experiences",
        industries: ["Events & Experiences"],
        location: "Indore, India",
        bio: "On-ground venue ops, crew scheduling, silent power backups, and last-mile vendor coordination.",
        availability: "Project-based (~30 hrs/week)",
        pricing: "Per Project",
        avatar: pickImg("avatar-aman-sharma.jpg", "/images/cera/hero-skyline.jpg"),
        verified: "verified",
        skills: [
          ["On-Ground Operations", "expert"],
          ["Vendor Procurement", "advanced"],
          ["Hospitality & Delegate Ops", "advanced"],
          ["Supply Chain & Logistics", "intermediate"],
        ],
        exp: { company: "Indore Event Crew", role: "Operations Lead", start: "2022" },
        portfolio: {
          title: "Vijay Nagar Outdoor Conclave Ops",
          summary: "Coordinated 40 kVA generator backup, traffic marshals, and 180-crew call sheets.",
          media: pickImg("cover-indore-crew.jpg", "/images/cera/hero-skyline.jpg"),
        },
      },
      {
        id: "seed_usr_riya",
        name: "Riya Mehta",
        email: "riya.mehta@demo.ceracircle.local",
        designation: "Stage Manager & Runway Photographer",
        industry: "Fashion",
        industries: ["Fashion", "Events & Experiences"],
        location: "Indore, India",
        bio: "Backstage show caller and editorial runway photographer for fashion weeks and luxury launches.",
        availability: "Project-based (~25 hrs/week)",
        pricing: "Fixed Fee",
        avatar: pickImg("avatar-riya-mehta.jpg", "/images/explore/demo-anchor.jpg"),
        verified: "verified",
        skills: [
          ["Lighting Design", "expert"],
          ["Photography", "expert"],
          ["Stage Tech & Rigging", "advanced"],
          ["Show Calling", "advanced"],
        ],
        exp: { company: "Frame Works Collective", role: "Stage & Runway Lead", start: "2021" },
        portfolio: {
          title: "Autumn Couture Runway Lookbook",
          summary: "Managed backstage cue sheets and captured 120+ editorial shots for 8 designer showcases.",
          media: pickImg("explore-fashion-photo.jpg", "/images/cera/portfolio-wave.jpg"),
        },
      },
      {
        id: "seed_usr_kunal",
        name: "Kunal Verma",
        email: "kunal.verma@demo.ceracircle.local",
        designation: "Production Lead & AV Architect",
        industry: "Events & Experiences",
        industries: ["Events & Experiences", "Technology"],
        location: "Mumbai, India",
        bio: "Specializes in P2.6 curved LED walls, DMX lighting consoles, line arrays, and BOQ fabrication costing.",
        availability: "Full-time",
        pricing: "Per Project",
        avatar: pickImg("avatar-kunal-verma.jpg", "/images/cera/hero-skyline.jpg"),
        verified: "verified",
        skills: [
          ["AV Production", "expert"],
          ["LED Wall Engineering", "expert"],
          ["Budgeting & Costing", "advanced"],
          ["Booth Fabrication", "expert"],
        ],
        exp: { company: "Dots Production", role: "Head of Production", start: "2019" },
        portfolio: {
          title: "Stage Lighting Lab — DMX Console Series",
          summary: "Led hands-on DMX training labs for 30+ emerging lighting technicians in Indore & Mumbai.",
          media: pickImg("meetup-lighting-lab.jpg", "/images/cera/hero-skyline.jpg"),
        },
      },
      {
        id: "seed_usr_rohan",
        name: "Rohan Kapoor",
        email: "rohan.kapoor@demo.ceracircle.local",
        designation: "Full-Stack Product Lead & AI Builder",
        industry: "Technology",
        industries: ["Technology", "Business & Everyday Work"],
        location: "Bengaluru, India",
        bio: "Builds Next.js SaaS platforms, event tech apps, and AI workflow automations for growth-stage startups.",
        availability: "Part-time",
        pricing: "Hourly",
        avatar: pickImg("avatar-rohan-kapoor.jpg", "/images/cera/hero-skyline.jpg"),
        verified: "verified",
        skills: [
          ["Next.js", "expert"],
          ["TypeScript", "expert"],
          ["AI / LLM Integration", "advanced"],
          ["Product Strategy", "advanced"],
        ],
        exp: { company: "OrbitStack Labs", role: "Co-Founder & CTO", start: "2022" },
        portfolio: {
          title: "EventPass Live QR & Check-In SaaS",
          summary: "Built real-time badge printing and QR pass check-in handling 12,000+ scans/day.",
          media: "/images/cera/hero-skyline.jpg",
        },
      },
      {
        id: "seed_usr_vikram",
        name: "Vikram Deshmukh",
        email: "vikram.deshmukh@demo.ceracircle.local",
        designation: "Commercial Architect & Venue Strategist",
        industry: "Real Estate",
        industries: ["Real Estate", "Events & Experiences"],
        location: "Mumbai, India",
        bio: "Advises developers on exhibition halls, pop-up retail media spaces, and mixed-use experience zones.",
        availability: "Project-based (~20 hrs/week)",
        pricing: "Fixed Fee",
        avatar: "/images/cera/portfolio-wave.jpg",
        verified: "unverified",
        skills: [
          ["AutoCAD", "expert"],
          ["Spatial Design", "expert"],
          ["Project Management", "advanced"],
          ["Contract Negotiation", "advanced"],
        ],
        exp: { company: "Skyline Spaces Realty", role: "Senior Architect", start: "2018" },
        portfolio: {
          title: "BKC Expo Atrium (1,500 pax)",
          summary: "Adaptive commercial launch atrium with 3-phase rigging points and acoustic baffling.",
          media: "/images/cera/hero-skyline.jpg",
        },
      },
      {
        id: "seed_usr_meera",
        name: "Meera Nair",
        email: "meera.nair@demo.ceracircle.local",
        designation: "Brand Strategist & Creative Director",
        industry: "Business & Everyday Work",
        industries: ["Business & Everyday Work", "Fashion"],
        location: "New Delhi, India",
        bio: "Crafts corporate launch narratives, exhibition themes, and multi-channel brand campaigns for enterprise clients.",
        availability: "Full-time",
        pricing: "Per Project",
        avatar: "/images/explore/demo-anchor.jpg",
        verified: "verified",
        skills: [
          ["Creative Direction", "expert"],
          ["Brand Strategy", "expert"],
          ["Storyboarding", "advanced"],
          ["Content Strategy", "advanced"],
        ],
        exp: { company: "Creative Era Events & Experiences", role: "Creative Head", start: "2020" },
        portfolio: {
          title: "Energy Transition Conclave Identity",
          summary: "Created key visual language and stage deck for a 2,000-delegate national stakeholder summit.",
          media: "/images/cera/portfolio-wave.jpg",
        },
      },
    ];

    for (const p of PEOPLE) {
      await client.query(
        `INSERT INTO "user" (id, name, email, email_verified, image)
         VALUES ($1, $2, $3, true, $4)`,
        [p.id, p.name, p.email, p.avatar]
      );
      await client.query(
        `INSERT INTO user_profiles (
           user_id, active_context_type, full_name, designation, industry,
           location, avatar_url, cover_url, bio, selected_industries,
           what_brings_you_here, ambitions, onboarding_step, onboarding_completed,
           verification_status, professional_roles, working_style,
           availability_label, pricing_model, profile_views, connections_count
         ) VALUES (
           $1, 'personal', $2, $3, $4,
           $5, $6, $7, $8, $9::jsonb,
           $10::jsonb, $11, 10, true,
           $12, $13::jsonb, $14,
           $15, $16, $17, $18
         )`,
        [
          p.id,
          p.name,
          p.designation,
          p.industry,
          p.location,
          p.avatar,
          pickImg("cover-indore-crew.jpg", "/images/cera/hero-skyline.jpg"),
          p.bio,
          JSON.stringify(p.industries),
          JSON.stringify(["find_projects", "collaborate", "offer_services"]),
          "Collaborate on high-craft live experiences and build verified reputation on CERA Circle.",
          p.verified,
          JSON.stringify(["Independent Professional"]),
          "Structured milestones with clear single-owner accountability.",
          p.availability,
          p.pricing,
          120 + Math.floor(Math.random() * 480),
          14 + Math.floor(Math.random() * 65),
        ]
      );
      await client.query(
        `INSERT INTO user_controls (user_id, profile_visibility) VALUES ($1, 'public')`,
        [p.id]
      );
      for (let i = 0; i < p.skills.length; i++) {
        await client.query(
          `INSERT INTO personal_skills (id, user_id, name, proficiency, sort_order)
           VALUES ($1, $2, $3, $4, $5)`,
          [`seed_skl_${p.id}_${i}`, p.id, p.skills[i][0], p.skills[i][1], i]
        );
      }
      await client.query(
        `INSERT INTO personal_experiences (id, user_id, company, role, location, start_date, is_current, description)
         VALUES ($1, $2, $3, $4, $5, $6, true, $7)`,
        [`seed_exp_${p.id}`, p.id, p.exp.company, p.exp.role, p.location, p.exp.start, p.bio]
      );
      await client.query(
        `INSERT INTO personal_portfolio_items (id, user_id, title, media_type, category, summary, media_url, is_highlight)
         VALUES ($1, $2, $3, 'project', $4, $5, $6, true)`,
        [`seed_port_${p.id}`, p.id, p.portfolio.title, p.industry, p.portfolio.summary, p.portfolio.media]
      );
    }

    // -----------------------------------------------------------------
    // 2. BUSINESSES & AGENCIES (4 realistic companies across industries)
    // -----------------------------------------------------------------
    const BUSINESSES = [
      {
        id: "seed_biz_creative_era",
        ownerId: "seed_usr_meera",
        name: "Creative Era Events & Experiences",
        slug: "creative-era-events",
        industry: "Events & Experiences",
        companyType: "sme",
        location: "New Delhi, India",
        website: "https://creativeera.example",
        desc: "Experience-led company delivering corporate events, exhibitions, launches, and interactive AI/AR/VR brand activations pan-India.",
        services: ["Corporate Events", "Brand Experiences", "Exhibitions", "AR/VR Activations"],
        logo: pickImg("cover-indore-crew.jpg", "/images/cera/hero-skyline.jpg"),
        cover: pickImg("explore-dots-av.jpg", "/images/cera/hero-skyline.jpg"),
        fte: 28,
        clients: 64,
        projects: 142,
        depts: [
          { id: "seed_dept_ce_cr", name: "Creative", desc: "Concepts, 3D Design, Content & Branding", roles: ["Creative Head", "Experience Designer"] },
          { id: "seed_dept_ce_pr", name: "Production", desc: "Stage Fabrication, LED Wall, AV & Tech", roles: ["Production Lead", "AV Engineer"] },
          { id: "seed_dept_ce_op", name: "Operations", desc: "Venue, Hospitality, Logistics & On-Ground Ops", roles: ["Operations Manager"] },
        ],
        members: [
          { userId: "seed_usr_meera", email: "meera.nair@demo.ceracircle.local", name: "Meera Nair", title: "Creative Head", dept: "Creative", role: "owner" },
          { userId: "seed_usr_aditi", email: "aditi.sen@demo.ceracircle.local", name: "Aditi Sen", title: "Lead Spatial Designer", dept: "Creative", role: "member" },
          { userId: "seed_usr_neha", email: "neha.joshi@demo.ceracircle.local", name: "Neha Joshi", title: "Operations Producer", dept: "Operations", role: "admin" },
        ],
        portfolio: {
          title: "IndianOil National Stakeholder Conclave",
          sector: "Energy & PSU",
          summary: "End-to-end 2,000 pax conclave covering main plenary LED wall, breakout zones, and executive hospitality.",
          media: pickImg("explore-dots-av.jpg", "/images/cera/hero-skyline.jpg"),
        },
      },
      {
        id: "seed_biz_dots",
        ownerId: "seed_usr_kunal",
        name: "Dots Production",
        slug: "dots-production-indore",
        industry: "Events & Experiences",
        companyType: "sme",
        location: "Indore, India",
        website: "https://dotsproduction.example",
        desc: "Full-stack AV supplier, curved P2.6 LED wall inventory, DMX lighting consoles, silent power backups, and custom stage fabrication.",
        services: ["LED Wall Rental", "Concert Audio", "Stage Fabrication", "Silent Generator"],
        logo: pickImg("explore-dots-av.jpg", "/images/cera/hero-skyline.jpg"),
        cover: pickImg("meetup-lighting-lab.jpg", "/images/cera/hero-skyline.jpg"),
        fte: 22,
        clients: 49,
        projects: 118,
        depts: [
          { id: "seed_dept_dt_av", name: "AV & Lighting", desc: "LED Walls, Consoles, Moving Heads & Rigging", roles: ["AV Director", "DMX Operator"] },
          { id: "seed_dept_dt_fb", name: "Fabrication", desc: "Festival Arches, Truss & Branding", roles: ["Fabrication Lead"] },
        ],
        members: [
          { userId: "seed_usr_kunal", email: "kunal.verma@demo.ceracircle.local", name: "Kunal Verma", title: "Head of Production", dept: "AV & Lighting", role: "owner" },
          { userId: "seed_usr_aman", email: "aman.sharma@demo.ceracircle.local", name: "Aman Sharma", title: "Logistics Coordinator", dept: "Fabrication", role: "member" },
        ],
        portfolio: {
          title: "Folded Light — Festival Entrance Fabrication",
          sector: "Culture & Festivals",
          summary: "Awarded fabrication package (Rs 3.8L, 8-day build) including concealed LED uplights and dismantling.",
          media: pickImg("arena-folded-light.jpg", "/images/cera/portfolio-wave.jpg"),
        },
      },
      {
        id: "seed_biz_frameworks",
        ownerId: "seed_usr_riya",
        name: "Frame Works",
        slug: "frame-works-indore",
        industry: "Events & Experiences",
        companyType: "startup",
        location: "Indore, India",
        website: "https://frameworks.example",
        desc: "Precision set fabrication, modular trussing, runway staging, and rapid-turnaround exhibition builds across Central India.",
        services: ["Set Fabrication", "Runway Staging", "Exhibition Booths", "Truss Rigging"],
        logo: pickImg("explore-fashion-photo.jpg", "/images/cera/portfolio-wave.jpg"),
        cover: pickImg("explore-fashion-photo.jpg", "/images/cera/portfolio-wave.jpg"),
        fte: 14,
        clients: 29,
        projects: 62,
        depts: [
          { id: "seed_dept_fw_st", name: "Staging", desc: "Modular trusses, decks & backdrops", roles: ["Stage Manager"] },
        ],
        members: [
          { userId: "seed_usr_riya", email: "riya.mehta@demo.ceracircle.local", name: "Riya Mehta", title: "Stage & Operations Lead", dept: "Staging", role: "owner" },
        ],
        portfolio: {
          title: "Central India Couture Week Main Stage",
          sector: "Fashion & Luxury",
          summary: "Delivered 60ft glossy runway, seamless lighting rig, and backstage changing bays in 36 hours.",
          media: pickImg("explore-fashion-photo.jpg", "/images/cera/portfolio-wave.jpg"),
        },
      },
      {
        id: "seed_biz_orbitstack",
        ownerId: "seed_usr_rohan",
        name: "OrbitStack Labs",
        slug: "orbitstack-labs",
        industry: "Technology",
        companyType: "startup",
        location: "Bengaluru, India",
        website: "https://orbitstack.example",
        desc: "Product engineering studio shipping Next.js SaaS platforms, AI agents, and live event registration & QR pass infrastructure.",
        services: ["Full-Stack SaaS", "AI Workflow Agents", "Event Tech APIs", "Design Systems"],
        logo: "/images/cera/hero-skyline.jpg",
        cover: "/images/cera/hero-skyline.jpg",
        fte: 11,
        clients: 19,
        projects: 34,
        depts: [
          { id: "seed_dept_os_eng", name: "Engineering", desc: "Web, Mobile & AI Systems", roles: ["Tech Lead", "AI Engineer"] },
        ],
        members: [
          { userId: "seed_usr_rohan", email: "rohan.kapoor@demo.ceracircle.local", name: "Rohan Kapoor", title: "Co-Founder & CTO", dept: "Engineering", role: "owner" },
        ],
        portfolio: {
          title: "QR Pass & Live Check-In Engine",
          sector: "Event Tech SaaS",
          summary: "Real-time attendance tracking, waitlist auto-promotions, and Slack/WhatsApp webhook notifications.",
          media: "/images/cera/hero-skyline.jpg",
        },
      },
    ];

    for (const biz of BUSINESSES) {
      await client.query(
        `INSERT INTO businesses (
           id, owner_id, name, slug, logo_url, cover_url, industry, company_type,
           location, website, short_description, established_year, team_size_label,
           fte_count, clients_count, projects_count, service_categories,
           service_areas, verification_status, is_draft
         ) VALUES (
           $1, $2, $3, $4, $5, $6, $7, $8,
           $9, $10, $11, '2020', $12,
           $13, $14, $15, $16::jsonb,
           $17::jsonb, 'verified', false
         )`,
        [
          biz.id,
          biz.ownerId,
          biz.name,
          biz.slug,
          biz.logo,
          biz.cover,
          biz.industry,
          biz.companyType,
          biz.location,
          biz.website,
          biz.desc,
          `${biz.fte}+ Crew`,
          biz.fte,
          biz.clients,
          biz.projects,
          JSON.stringify(biz.services),
          JSON.stringify([biz.location.split(",")[0], "Pan-India"]),
        ]
      );
      for (let i = 0; i < biz.depts.length; i++) {
        const d = biz.depts[i];
        await client.query(
          `INSERT INTO business_departments (id, business_id, name, description, sort_order, is_approved)
           VALUES ($1, $2, $3, $4, $5, true)`,
          [d.id, biz.id, d.name, d.desc, i]
        );
        for (let r = 0; r < d.roles.length; r++) {
          await client.query(
            `INSERT INTO business_roles (id, business_id, department_id, title, responsibilities, skills_json)
             VALUES ($1, $2, $3, $4, $5, $6::jsonb)`,
            [
              `seed_role_${d.id}_${r}`,
              biz.id,
              d.id,
              d.roles[r],
              `Core execution ownership inside ${d.name} department.`,
              JSON.stringify(biz.services.slice(0, 2)),
            ]
          );
        }
      }
      for (let m = 0; m < biz.members.length; m++) {
        const mem = biz.members[m];
        await client.query(
          `INSERT INTO business_memberships (
             id, business_id, user_id, invited_email, display_name, title, department, role, permissions, status
           ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, 'active')`,
          [
            `seed_mem_${biz.id}_${m}`,
            biz.id,
            mem.userId,
            mem.email,
            mem.name,
            mem.title,
            mem.dept,
            mem.role,
            JSON.stringify(mem.role === "owner" ? ["full_access", "admin", "projects", "clients"] : ["projects", "clients"]),
          ]
        );
      }
      await client.query(
        `INSERT INTO business_portfolio_items (id, business_id, title, sector, media_type, summary, media_url)
         VALUES ($1, $2, $3, $4, 'project', $5, $6)`,
        [`seed_bport_${biz.id}`, biz.id, biz.portfolio.title, biz.portfolio.sector, biz.portfolio.summary, biz.portfolio.media]
      );
    }

    // -----------------------------------------------------------------
    // 3. EXPLORE LISTINGS (10 rich listings across EX01-EX09)
    // -----------------------------------------------------------------
    const LISTINGS = [
      {
        id: "seed_exp_dots_av",
        owner: "seed_usr_kunal",
        biz: "seed_biz_dots",
        eco: "EX04",
        ctype: "My Products",
        title: "Dots Production — P2.6 Curved LED Wall & AV Rig",
        cat: "AV & LED Displays",
        summary: "Full indoor/outdoor concert AV package including curved P2.6 LED walls, line arrays, DMX consoles, and dedicated on-site tech crew.",
        model: "Project Based",
        price: "₹3,80,000 / pkg",
        area: "Indore • Madhya Pradesh",
        vis: "public",
        tags: ["LED Wall", "AV", "Stage", "DMX", "Indore"],
        img: pickImg("explore-dots-av.jpg", "/images/cera/hero-skyline.jpg"),
      },
      {
        id: "seed_exp_frameworks_truss",
        owner: "seed_usr_riya",
        biz: "seed_biz_frameworks",
        eco: "EX02",
        ctype: "My Services",
        title: "Frame Works — Stage Truss & Modular Fabrication",
        cat: "Manufacturing & Fabrication",
        summary: "Fast-turnaround festival entrance fabrication, aluminium box trussing, custom backdrops, and exhibition booths.",
        model: "Project Based",
        price: "₹4,10,000 / pkg",
        area: "Indore • Bhopal • Ujjain",
        vis: "public",
        tags: ["Fabrication", "Truss", "Exhibition", "Stage"],
        img: pickImg("arena-folded-light.jpg", "/images/cera/portfolio-wave.jpg"),
      },
      {
        id: "seed_exp_generator",
        owner: "seed_usr_kunal",
        biz: "seed_biz_dots",
        eco: "EX04",
        ctype: "My Products",
        title: "40 kVA Silent Generator Rental (Ready Dispatch)",
        cat: "Truss & Infrastructure",
        summary: "Soundproof canopy 40 kVA generator with operator, 3-phase distribution box, and yellow cable ramps for outdoor shows.",
        model: "Rental / Per Day",
        price: "₹14,000 / day",
        area: "Indore • Vijay Nagar",
        vis: "public",
        tags: ["Generator", "40 kVA", "Power Backup", "SOS"],
        img: pickImg("explore-generator.jpg", "/images/cera/hero-skyline.jpg"),
      },
      {
        id: "seed_exp_studio2",
        owner: "seed_usr_neha",
        biz: null,
        eco: "EX03",
        ctype: "My Space or Experience",
        title: "Studio 2 — Rehearsal & Stage Lighting Lab",
        cat: "Studio / Creative Space",
        summary: "Acoustic dark-box studio ideal for DMX lighting console demos, pre-show technical rehearsals, and creator workshops (30–60 pax).",
        model: "Rental / Per Day",
        price: "₹18,000 / day",
        area: "Indore, India",
        vis: "public",
        tags: ["Studio", "DMX Lab", "Rehearsal", "Indore"],
        img: pickImg("meetup-lighting-lab.jpg", "/images/cera/hero-skyline.jpg"),
      },
      {
        id: "seed_exp_fashion_photo",
        owner: "seed_usr_riya",
        biz: "seed_biz_frameworks",
        eco: "EX01",
        ctype: "My Talent",
        title: "Fashion Show Photography & Backstage Crew",
        cat: "Artist / Performer",
        summary: "Dedicated runway photography team delivering calibrated lookbook selects, lighting cues, and next-day press galleries.",
        model: "Daily / Per Slot Rate",
        price: "₹55,000 / event",
        area: "Indore • Mumbai",
        vis: "public",
        tags: ["Fashion", "Photography", "Runway", "Editorial"],
        img: pickImg("explore-fashion-photo.jpg", "/images/cera/portfolio-wave.jpg"),
      },
      {
        id: "seed_exp_creative_era",
        owner: "seed_usr_meera",
        biz: "seed_biz_creative_era",
        eco: "EX02",
        ctype: "My Services",
        title: "Creative Era — Corporate Launches & AR/VR Activations",
        cat: "Event Management Agency",
        summary: "Turnkey national stakeholder conclaves, interactive LED zones, exhibitions, and corporate brand experiences pan-India.",
        model: "Project Based / Retainer",
        price: "On Request",
        area: "New Delhi • Pan-India",
        vis: "public",
        tags: ["Corporate Events", "AR/VR", "New Delhi", "Conclave"],
        img: pickImg("post-rain-show.jpg", "/images/cera/hero-skyline.jpg"),
      },
      {
        id: "seed_exp_idea_ai",
        owner: "seed_usr_aditi",
        biz: null,
        eco: "EX09",
        ctype: "My Idea",
        title: "AI Event Matchmaking & Spatial Layout Engine",
        cat: "Technology Ideas",
        summary: "Automated vendor/crew pairing paired with instant 3D floor-plan validation for large Indian festivals and corporate expos.",
        model: "License / Co-create",
        price: "Co-create / Equity",
        area: "Indore • Pan-India",
        vis: "confidential",
        tags: ["AI", "IP", "Spatial", "Events"],
        img: pickImg("arena-folded-light.jpg", "/images/cera/portfolio-wave.jpg"),
      },
      {
        id: "seed_exp_tech_pod",
        owner: "seed_usr_rohan",
        biz: "seed_biz_orbitstack",
        eco: "EX05",
        ctype: "My Technology",
        title: "Full-Stack SaaS MVP & Event QR Check-In Pod",
        cat: "SaaS Platform",
        summary: "Dedicated Next.js + AI engineering pod delivering QR passes, live check-in dashboards, and Slack/Gmail workflow integrations.",
        model: "SaaS Subscription",
        price: "₹4,50,000 / sprint",
        area: "Bengaluru • Remote",
        vis: "public",
        tags: ["SaaS", "Next.js", "QR Pass", "Bengaluru"],
        img: "/images/cera/hero-skyline.jpg",
      },
      {
        id: "seed_exp_venue_mumbai",
        owner: "seed_usr_vikram",
        biz: null,
        eco: "EX03",
        ctype: "My Space or Experience",
        title: "Commercial Launch Atrium (1,500 pax, BKC)",
        cat: "Hotel / Banquet Venue",
        summary: "Premium 18,000 sq.ft indoor launch atrium with overhead rigging grid, valet bays, and acoustic treatment.",
        model: "Project Based",
        price: "Quote on Request",
        area: "Mumbai • BKC",
        vis: "teaser",
        tags: ["Venue", "Mumbai", "Real Estate", "1500 pax"],
        img: "/images/cera/hero-skyline.jpg",
      },
      {
        id: "seed_exp_sop_pack",
        owner: "seed_usr_neha",
        biz: null,
        eco: "EX06",
        ctype: "My Knowledge",
        title: "Outdoor Rain-Proof Event & Lighting SOP Pack",
        cat: "Operations SOP",
        summary: "Battle-tested checklists covering IP65 fixture specs, FOH rain protection, earthing, and silent generator contingency.",
        model: "Buy / Unit Sale",
        price: "₹2,499",
        area: "India • Digital Download",
        vis: "public",
        tags: ["SOP", "Checklist", "Lighting", "PDF"],
        img: pickImg("post-rain-show.jpg", "/images/cera/portfolio-wave.jpg"),
      },
    ];

    for (const lst of LISTINGS) {
      await client.query(
        `INSERT INTO explore_listings (
           id, context_type, owner_user_id, business_id, ecosystem_id, contribution_type,
           title, category, summary, commercial_model, pricing_label, service_area,
           availability, visibility, status, completeness_percent, specs_json
         ) VALUES (
           $1, $2, $3, $4, $5, $6,
           $7, $8, $9, $10, $11, $12,
           'Available Now', $13, 'ready_for_activation', 92, $14::jsonb
         )`,
        [
          lst.id,
          lst.biz ? "business" : "personal",
          lst.owner,
          lst.biz,
          lst.eco,
          lst.ctype,
          lst.title,
          lst.cat,
          lst.summary,
          lst.model,
          lst.price,
          lst.area,
          lst.vis,
          JSON.stringify({
            subCategory: lst.cat,
            tags: lst.tags,
            media: [{ id: `med_${lst.id}`, url: lst.img, name: lst.title }],
            teaserSummary: lst.summary,
          }),
        ]
      );
    }

    // -----------------------------------------------------------------
    // 4. COMMUNITY FEED POSTS, COMMENTS & CONNECTIONS (is_sample_demo = true)
    // -----------------------------------------------------------------
    const POSTS = [
      {
        id: "seed_post_rain_show",
        authorId: "seed_usr_neha",
        biz: null,
        name: "Neha Joshi",
        handle: "@nehajoshi",
        role: "Indore Event Crew • Event Producer",
        avatar: pickImg("avatar-neha-joshi.jpg", "/images/explore/demo-anchor.jpg"),
        cat: "Events",
        tag: "10 PM Adda",
        title: "How do you keep an outdoor show running in the rain?",
        content: "Dropping tonight's 10 PM Adda prompt for the Indore Event Crew: share your best FOH waterproofing, IP65 fixture rigs, and elevated cable ramp setups when unexpected rain hits mid-soundcheck.",
        tags: ["#10PMAdda", "#OutdoorEvents", "#IndoreEventCrew", "#Safety"],
        img: pickImg("post-rain-show.jpg", "/images/cera/hero-skyline.jpg"),
        likes: 48,
        shares: 9,
        comments: [
          { id: "seed_cmt_r1", uid: "seed_usr_kunal", name: "Kunal Verma", role: "Production Lead", text: "Double-layer clear rain shrouds over FOH DMX consoles + IP65 washes only. Keep a spare UPS elevated off the deck." },
          { id: "seed_cmt_r2", uid: "seed_usr_aman", name: "Aman Sharma", role: "Event Ops", text: "We always route main 3-phase feeders inside sealed yellow cable ramps with sandbags at every joint." },
        ],
      },
      {
        id: "seed_post_sound_eng",
        authorId: "seed_usr_aman",
        biz: null,
        name: "Aman Sharma",
        handle: "@amansharma",
        role: "Indore • Event Operations",
        avatar: pickImg("avatar-aman-sharma.jpg", "/images/cera/hero-skyline.jpg"),
        cat: "Opportunities",
        tag: "Quick Help",
        title: "Need a sound engineer in Indore — Tomorrow 4 PM",
        content: "Looking for an experienced front-of-house sound engineer comfortable on a digital console for a 600-pax evening launch in Vijay Nagar. Paid slot, call sheet ready.",
        tags: ["#QuickHelp", "#SoundEngineer", "#Indore"],
        img: "",
        likes: 19,
        shares: 12,
        comments: [
          { id: "seed_cmt_s1", uid: "seed_usr_riya", name: "Riya Mehta", role: "Stage Manager", text: "Check with Kunal Verma — his Dots Production audio tech is wrapping up early tomorrow." },
          { id: "seed_cmt_s2", uid: "seed_usr_aditi", name: "Aditi Sen", role: "Spatial Designer", text: "Shared two verified referrals via DM!" },
        ],
      },
      {
        id: "seed_post_sos_gen",
        authorId: "seed_usr_aman",
        biz: null,
        name: "Aman Sharma",
        handle: "@amansharma",
        role: "Indore • Vijay Nagar",
        avatar: pickImg("avatar-aman-sharma.jpg", "/images/cera/hero-skyline.jpg"),
        cat: "Opportunities",
        tag: "SOS Urgent",
        title: "Need a 40 kVA silent generator within 2 hours",
        content: "Primary venue backup tripped during rehearsals near Vijay Nagar. Need an opted-in equipment partner with silent canopy 40 kVA generator + operator immediately. Private quotes only.",
        tags: ["#SOS", "#Generator", "#40kVA", "#Indore"],
        img: pickImg("explore-generator.jpg", "/images/cera/hero-skyline.jpg"),
        likes: 27,
        shares: 18,
        comments: [
          { id: "seed_cmt_g1", uid: "seed_usr_kunal", name: "Kunal Verma", role: "Dots Production", text: "Unit ready in warehouse — dispatching quote privately and truck can roll out in 25 mins." },
        ],
      },
      {
        id: "seed_post_folded_light",
        authorId: "seed_usr_aditi",
        biz: null,
        name: "Aditi Sen",
        handle: "@aditisen",
        role: "Spatial Designer • Indore",
        avatar: pickImg("avatar-aditi-sen.jpg", "/images/explore/demo-anchor.jpg"),
        cat: "Ideas",
        tag: "Arena Winner",
        title: "Folded Light shortlisted #1 (92/100) for Festival Entrance!",
        content: "Thrilled to share our origami-inspired illuminated arch concept 'Folded Light' for the Indore Design Festival Challenge. Creator IP retained while production bids move independently to Dots Production & Frame Works.",
        tags: ["#FoldedLight", "#Arena", "#SpatialDesign", "#Indore"],
        img: pickImg("arena-folded-light.jpg", "/images/cera/portfolio-wave.jpg"),
        likes: 92,
        shares: 24,
        comments: [
          { id: "seed_cmt_f1", uid: "seed_usr_neha", name: "Neha Joshi", role: "Event Producer", text: "Stunning warm lighting geometry — well deserved #1 score!" },
          { id: "seed_cmt_f2", uid: "seed_usr_meera", name: "Meera Nair", role: "Creative Head", text: "Would love to collaborate on a similar pavilion for our New Delhi corporate summit." },
        ],
      },
      {
        id: "seed_post_stage_rehearsal",
        authorId: "seed_usr_aditi",
        biz: null,
        name: "Aditi Sen",
        handle: "@aditisen",
        role: "Indore Event Crew",
        avatar: pickImg("avatar-aditi-sen.jpg", "/images/explore/demo-anchor.jpg"),
        cat: "Events",
        tag: "Circle Highlight",
        title: "Our new stage is ready for rehearsals.",
        content: "Shoutout to the entire local production & AV crew for locking rigging safety checks ahead of schedule. Sunday Poha Meet follows this weekend!",
        tags: ["#StageRehearsal", "#IndoreEventCrew", "#CrewLove"],
        img: pickImg("cover-indore-crew.jpg", "/images/cera/hero-skyline.jpg"),
        likes: 67,
        shares: 11,
        comments: [
          { id: "seed_cmt_sr1", uid: "seed_usr_kunal", name: "Kunal Verma", role: "Production Lead", text: "Console patch is locked — soundcheck at 6 PM sharp." },
        ],
      },
      {
        id: "seed_post_poha_meet",
        authorId: "seed_usr_neha",
        biz: null,
        name: "Neha Joshi",
        handle: "@nehajoshi",
        role: "Indore Event Crew • Host",
        avatar: pickImg("avatar-neha-joshi.jpg", "/images/explore/demo-anchor.jpg"),
        cat: "Events",
        tag: "Meetup",
        title: "Sunday Poha Meet — Sun, 3 Jan · 9:00 AM",
        content: "Free casual morning catch-up for event producers, designers, photographers, and tech builders in Vijay Nagar, Indore. 18 already going — grab your QR Demo Pass in Community!",
        tags: ["#SundayPohaMeet", "#Indore", "#Networking"],
        img: pickImg("meetup-poha-meet.jpg", "/images/cera/hero-skyline.jpg"),
        likes: 54,
        shares: 15,
        comments: [
          { id: "seed_cmt_p1", uid: "seed_usr_aditi", name: "Aditi Sen", role: "Spatial Designer", text: "Confirmed! Bringing print concepts for Folded Light." },
        ],
      },
      {
        id: "seed_post_lighting_recap",
        authorId: "seed_usr_kunal",
        biz: "seed_biz_dots",
        name: "Kunal Verma",
        handle: "@kunalverma",
        role: "Dots Production • AV Director",
        avatar: pickImg("avatar-kunal-verma.jpg", "/images/cera/hero-skyline.jpg"),
        cat: "Industry",
        tag: "Workshop Recap",
        title: "Stage Lighting Lab recap — first hands-on console session",
        content: "80 members voted in our demand poll, 30 registered, and 24 checked in live at Studio 2! Shared the Lighting Checklist PDF in Circle Resources for everyone who couldn't grab a seat.",
        tags: ["#StageLightingLab", "#DMX", "#WorkshopRecap"],
        img: pickImg("meetup-lighting-lab.jpg", "/images/cera/hero-skyline.jpg"),
        likes: 76,
        shares: 21,
        comments: [
          { id: "seed_cmt_l1", uid: "seed_usr_riya", name: "Riya Mehta", role: "Stage Manager", text: "Best hands-on DMX lab in Indore — count me in for Batch 2!" },
        ],
      },
      {
        id: "seed_post_tech_checkin",
        authorId: "seed_usr_rohan",
        biz: "seed_biz_orbitstack",
        name: "Rohan Kapoor",
        handle: "@rohankapoor",
        role: "OrbitStack Labs • CTO",
        avatar: pickImg("avatar-rohan-kapoor.jpg", "/images/cera/hero-skyline.jpg"),
        cat: "Industry",
        tag: "Product Insight",
        title: "Lessons from scaling QR entry passes to 12,000+ scans/day",
        content: "Offline-resilient check-in caches, instant waitlist promotion, and single-tap manual fallback saved our last 3 live workshops when venue Wi-Fi dropped.",
        tags: ["#EventTech", "#SaaS", "#NextJS", "#Bengaluru"],
        img: "/images/cera/hero-skyline.jpg",
        likes: 41,
        shares: 8,
        comments: [
          { id: "seed_cmt_t1", uid: "seed_usr_neha", name: "Neha Joshi", role: "Event Producer", text: "Offline fallback is gold for outdoor lawn venues!" },
        ],
      },
    ];

    for (let i = 0; i < POSTS.length; i++) {
      const post = POSTS[i];
      const createdAt = new Date(Date.now() - (i + 1) * 3 * 3600 * 1000);
      await client.query(
        `INSERT INTO circle_posts (
           id, context_type, author_user_id, business_id, author_name, author_handle,
           author_role_label, author_avatar_url, is_verified_author, category, tag,
           title, content, hashtags_json, media_json, liked_by_user_ids,
           likes_count, comments_count, shares_count, is_sample_demo, created_at
         ) VALUES (
           $1, $2, $3, $4, $5, $6,
           $7, $8, true, $9, $10,
           $11, $12, $13::jsonb, $14::jsonb, '[]'::jsonb,
           $15, $16, $17, true, $18
         )`,
        [
          post.id,
          post.biz ? "business" : "personal",
          post.authorId,
          post.biz,
          post.name,
          post.handle,
          post.role,
          post.avatar,
          post.cat,
          post.tag,
          post.title,
          post.content,
          JSON.stringify(post.tags),
          JSON.stringify(post.img ? [{ id: `pm_${post.id}`, url: post.img, caption: post.title }] : []),
          post.likes,
          post.comments.length,
          post.shares,
          createdAt,
        ]
      );
      for (const c of post.comments) {
        await client.query(
          `INSERT INTO circle_comments (id, post_id, author_user_id, author_name, author_role_label, content, likes_count)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [c.id, post.id, c.uid, c.name, c.role, c.text, 2 + Math.floor(Math.random() * 8)]
        );
      }
    }

    // Seed Circle Connections for Admin user (if present) + demo users
    if (adminUser) {
      const conns = [
        { key: "indore-event-crew", type: "community", name: "Indore Event Crew", sub: "Public • 1,248 members", status: "joined" },
        { key: "stage-designers-india", type: "community", name: "Stage Designers India", sub: "Private • 842 members", status: "joined" },
        { key: "seed_usr_neha", type: "person", name: "Neha Joshi", sub: "Event Producer • Indore", status: "connected" },
        { key: "seed_usr_aditi", type: "person", name: "Aditi Sen", sub: "Spatial Designer • Indore", status: "connected" },
        { key: "seed_usr_kunal", type: "person", name: "Kunal Verma", sub: "Production Lead • Mumbai", status: "connected" },
      ];
      for (let i = 0; i < conns.length; i++) {
        await client.query(
          `INSERT INTO circle_connections (id, user_id, target_key, target_type, target_name, target_subtitle, status)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [`seed_conn_admin_${i}`, adminUser.id, conns[i].key, conns[i].type, conns[i].name, conns[i].sub, conns[i].status]
        );
      }
    }

    // -----------------------------------------------------------------
    // 5. LIVE WORK & EVENT EXECUTION PROJECTS (seeded into Admin Business if available)
    // -----------------------------------------------------------------
    const workOwnerId = adminUser ? adminUser.id : "seed_usr_meera";
    const workCtxType = adminBiz ? "business" : "personal";
    const workBizId = adminBiz ? adminBiz.id : null;

    await client.query(
      `INSERT INTO work_opportunities (
         id, context_type, owner_user_id, business_id, client_name, title,
         event_type, tentative_date, location, summary, deliverables_json,
         internal_owner_name, ai_evaluation_json, status, is_sample_demo
       ) VALUES (
         'seed_opp_indianoil', $1, $2, $3, 'IndianOil Corporation',
         'IndianOil Annual Brand Experience Event',
         'National Stakeholder Event', '15–17 Mar 2026', 'Pragati Maidan, New Delhi',
         'End-to-end corporate event for ~2,000 attendees across main plenary, 2 breakout zones, and interactive LED showcase.',
         $4::jsonb, 'Gourav Sharma', $5::jsonb, 'converted', true
       )`,
      [
        workCtxType,
        workOwnerId,
        workBizId,
        JSON.stringify(["3D Stage Renders", "P2.6 LED Wall & AV Rig", "Delegate Hospitality", "Branding & Signage"]),
        JSON.stringify({
          probableScope: ["National Stakeholder Conclave (~2,000 pax)", "Curved LED Wall & AV", "On-ground ops + multi-team coordination"],
          recommendation: "Convert into a Tracked Project with Creative, Production & Procurement workstreams.",
          nextSteps: ["Approve v1.0 brief", "Compare Dots Production vs Frame Works quotes", "Lock client review portal"],
        }),
      ]
    );

    await client.query(
      `INSERT INTO project_briefs (
         id, context_type, owner_user_id, business_id, opportunity_id, title,
         client_name, objective, deliverables_json, audience, venue_needs,
         version_label, status, is_sample_demo
       ) VALUES (
         'seed_brief_indianoil', $1, $2, $3, 'seed_opp_indianoil',
         'IndianOil Leadership Conclave — Brief (v1.0)',
         'IndianOil Corporation',
         'Deliver a flagship Energy Transition & Sustainability brand experience with zero AV downtime and rapid client approvals.',
         $4::jsonb, '~2,000 delegates & partners', 'Main plenary + 2 breakout zones + foyer showcase',
         'v1.0', 'approved', true
       )`,
      [
        workCtxType,
        workOwnerId,
        workBizId,
        JSON.stringify(["3D Stage Concept Deck", "Fabrication & Truss Drawings", "AV & LED Wall Production", "Show-Day Run Sheet"]),
      ]
    );

    await client.query(
      `INSERT INTO work_projects (
         id, context_type, owner_user_id, business_id, brief_id, name,
         client_name, owner_name, team_label, timeline_label, location,
         health_status, progress_percent, phases_json, workstreams_json,
         execution_mode, client_portal_token, vendor_portal_token,
         live_ops_updates_json, is_sample_demo
       ) VALUES (
         'seed_proj_folded_light', $1, $2, $3, 'seed_brief_indianoil',
         'Folded Light • Festival Entrance',
         'Indore Design Festival Committee', 'Gourav Sharma', 'Indore Event Crew + Dots Production',
         'Jan 2026', 'Indore, India', 'on_track', 72, $4::jsonb, $5::jsonb,
         'plan', 'seed-client-folded-light', 'seed-vendor-folded-light',
         $6::jsonb, true
       )`,
      [
        workCtxType,
        workOwnerId,
        workBizId,
        JSON.stringify([
          { code: "01", name: "Concept & Selection", window: "Jan 1–12", status: "Done", taskCount: 3, ownerCount: 2 },
          { code: "02", name: "Production & Bids", window: "Jan 13–16", status: "On Track", taskCount: 2, ownerCount: 2 },
          { code: "03", name: "Fabrication & Prototype", window: "Jan 17–24", status: "In Progress", taskCount: 2, ownerCount: 3 },
        ]),
        JSON.stringify([
          { name: "Creative & Design", subtitle: "Folded Light 3D geometry & lighting spec", status: "On Track", progressPercent: 95 },
          { name: "Production & Technical", subtitle: "Dots Production fabrication & safety inspection", status: "In Progress", progressPercent: 60 },
          { name: "Procurement & BOQ", subtitle: "Vendor quotes approved & WO issued", status: "On Track", progressPercent: 85 },
        ]),
        JSON.stringify([
          { id: "seed_upd_1", message: "Structural drawings approved by venue safety officer.", timestamp: "Today • 11:20 AM", visibleToClient: true, kind: "milestone" },
        ]),
      ]
    );

    const SEED_TASKS = [
      {
        id: "seed_task_1",
        projectId: "seed_proj_folded_light",
        projectName: "Folded Light • Festival Entrance",
        workstream: "Creative & Design",
        title: "Stage Concept & Experience Design",
        expected: "Client-approved 3D renders & lighting plot",
        deadline: "Tomorrow",
        mode: "ask_cera",
        status: "today",
        approval: "pending_approval",
        owner: "Aditi Sen",
        fit: 95,
        stage: "sent_to_client",
        deliverables: [
          { id: "d1", label: "3D Folded Light Renders", done: true },
          { id: "d2", label: "Warm Amber Uplight Spec", done: true },
          { id: "d3", label: "Safety Clearance Deck", done: false },
        ],
      },
      {
        id: "seed_task_2",
        projectId: "seed_proj_folded_light",
        projectName: "Folded Light • Festival Entrance",
        workstream: "Production & Technical",
        title: "Build Entrance Prototype (30ft Arch)",
        expected: "Completed dry-fit inspection at warehouse",
        deadline: "Jan 22",
        mode: "source_externally",
        status: "today",
        approval: "approved",
        owner: "Kunal Verma",
        fit: 92,
        stage: "approved",
        deliverables: [
          { id: "d4", label: "Fabrication Drawings Signed", done: true },
          { id: "d5", label: "Structural Load Check", done: false },
        ],
      },
      {
        id: "seed_task_3",
        projectId: "seed_proj_folded_light",
        projectName: "Folded Light • Festival Entrance",
        workstream: "Operations",
        title: "Audio & Lighting Cue-to-Cue Setup",
        expected: "Full DMX & soundcheck sign-off",
        deadline: "Show Day",
        mode: "do_myself",
        status: "upcoming",
        approval: "none",
        owner: "Riya Mehta",
        fit: 90,
        stage: "work_in_progress",
        deliverables: [
          { id: "d6", label: "DMX Patch Sheet", done: true },
          { id: "d7", label: "Backup Silent 40 kVA Hookup", done: false },
        ],
      },
      {
        id: "seed_task_4",
        projectId: "seed_proj_folded_light",
        projectName: "Folded Light • Festival Entrance",
        workstream: "Procurement",
        title: "Release Dots Production Work Order",
        expected: "Signed PO (₹3,80,000) & delivery schedule",
        deadline: "Today",
        mode: "use_tool",
        status: "completed",
        approval: "approved",
        owner: "Gourav Sharma",
        fit: 88,
        stage: "approved",
        deliverables: [{ id: "d8", label: "BOQ Comparison Approved", done: true }],
      },
    ];

    for (const t of SEED_TASKS) {
      await client.query(
        `INSERT INTO work_tasks (
           id, context_type, owner_user_id, business_id, project_id, workstream,
           phase_name, title, expected_result, deadline, execution_method,
           status, approval_status, project_name, deliverables_json,
           assigned_to_name, fit_score, submission_stage
         ) VALUES (
           $1, $2, $3, $4, $5, $6,
           'Execution', $7, $8, $9, $10,
           $11, $12, $13, $14::jsonb,
           $15, $16, $17
         )`,
        [
          t.id,
          workCtxType,
          workOwnerId,
          workBizId,
          t.projectId,
          t.workstream,
          t.title,
          t.expected,
          t.deadline,
          t.mode,
          t.status,
          t.approval,
          t.projectName,
          JSON.stringify(t.deliverables),
          t.owner,
          t.fit,
          t.stage,
        ]
      );
    }

    await client.query(
      `INSERT INTO task_submissions (id, project_id, task_id, author_name, author_role, stage, title, comment, concept_boards_json)
       VALUES (
         'seed_sub_folded_1', 'seed_proj_folded_light', 'seed_task_1',
         'Aditi Sen', 'coordinator', 'sent_to_client',
         'Folded Light — Rev 2 Final Elevation',
         'Updated amber ground uplight spacing and wind-load bracing details per safety review.',
         $1::jsonb
       )`,
      [
        JSON.stringify([
          {
            id: "seed_cb_1",
            label: "Folded Light Dusk Render",
            imageUrl: pickImg("arena-folded-light.jpg", "/images/cera/portfolio-wave.jpg"),
            caption: "30ft sculptural arch with warm LED wash",
          },
        ]),
      ]
    );

    await client.query(
      `INSERT INTO vendor_rfqs (
         id, context_type, owner_user_id, business_id, project_id, title,
         client_label, requirements_json, event_dates, venue, estimated_pax, status, is_sample_demo
       ) VALUES (
         'seed_rfq_folded', $1, $2, $3, 'seed_proj_folded_light',
         'Folded Light Fabrication & LED Lighting Rig',
         'Indore Design Festival Committee',
         $4::jsonb, '23–25 Jan 2026', 'Indore Festival Grounds', '30ft Main Entrance Span',
         'awarded', true
       )`,
      [
        workCtxType,
        workOwnerId,
        workBizId,
        JSON.stringify(["30ft Origami Arch Fabrication", "Concealed Amber LED Uplights", "Transport & Dismantling"]),
      ]
    );

    await client.query(
      `INSERT INTO vendor_quotations (
         id, rfq_id, vendor_name, rating, reviews_count, verified_sample,
         total_quote_label, total_quote_numeric, scope_coverage, delivery_timeline,
         commercial_terms, warranty_support, is_shortlisted, is_selected
       ) VALUES
         ('seed_q_dots', 'seed_rfq_folded', 'Dots Production', '4.9', 64, true,
          '₹3,80,000', 380000, 'Full arch fabrication + lighting mounts + transport & dismantling', '8 days',
          '50% advance / 50% post-inspection', 'Full festival duration', true, true),
         ('seed_q_frameworks', 'seed_rfq_folded', 'Frame Works', '4.7', 38, true,
          '₹4,10,000', 410000, 'Structural fabrication only (lighting rig billed separately)', '7 days',
          '40% advance / 60% delivery', '48h on-call support', true, false)`
    );

    await client.query(
      `INSERT INTO work_orders (
         id, rfq_id, project_id, quotation_id, order_number, vendor_name,
         scope_summary, amount_label, delivery_deadline, status, vendor_progress_notes
       ) VALUES (
         'seed_wo_dots', 'seed_rfq_folded', 'seed_proj_folded_light', 'seed_q_dots',
         'WO-2026-014', 'Dots Production',
         'Fabricate 30ft Folded Light arch with warm LED lighting rig & dismantling.',
         '₹3,80,000', '22 Jan 2026', 'in_progress',
         'Laser-cut panels finished; truss framing & pre-rigging underway at Indore warehouse.'
       )`
    );

    await seedCommunityHub(client, adminUser);

    await client.query("COMMIT");
    console.log("Seed complete!");
    console.log(`  People seeded:     ${PEOPLE.length}`);
    console.log(`  Businesses seeded: ${BUSINESSES.length}`);
    console.log(`  Explore seeded:    ${LISTINGS.length}`);
    console.log(`  Posts seeded:      ${POSTS.length}`);
    console.log(`  Work project:      Folded Light • Festival Entrance (4 tasks, 2 vendor quotes, 1 WO)`);
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

runSeed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
