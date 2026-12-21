export const LAUNCH_INDUSTRIES = [
  {
    id: "Events & Experiences",
    label: "Events & Experiences",
    subtitle: "Agencies, artists, venues, production, freelancers",
  },
  {
    id: "Fashion",
    label: "Fashion",
    subtitle: "Designers, brands, boutiques, stylists, manufacturers",
  },
  {
    id: "Technology",
    label: "Technology",
    subtitle: "Developers, startups, IT firms, product teams",
  },
  {
    id: "Real Estate",
    label: "Real Estate",
    subtitle: "Developers, brokers, architects, property marketers",
  },
  {
    id: "Business & Everyday Work",
    label: "Business & Everyday Work",
    subtitle: "Any professional, small business or solo work",
  },
] as const;

export const ONBOARDING_GOALS = [
  { id: "get_work_done", label: "Get work done" },
  { id: "find_people", label: "Find people & vendors" },
  { id: "offer_services", label: "Offer services & list" },
  { id: "learn_discover", label: "Learn or discover" },
] as const;

export const CERA_INTELLIGENCE_DIMENSIONS = [
  {
    code: "CI01",
    name: "Identity Intelligence",
    subtitle: "Understands who you are — your role, credentials and verified identity.",
    sources: ["Me", "Circle"],
  },
  {
    code: "CI02",
    name: "Capability Intelligence",
    subtitle: "Assesses your skills, expertise, business capabilities and portfolio.",
    sources: ["Me", "Explore", "Work"],
  },
  {
    code: "CI03",
    name: "Execution Intelligence",
    subtitle: "Helps you plan, prioritise and complete accountable work reliably.",
    sources: ["Work", "CERA"],
  },
  {
    code: "CI04",
    name: "Behaviour Intelligence",
    subtitle: "Learns your working style, tone, formats and interaction preferences.",
    sources: ["CERA", "Work"],
  },
  {
    code: "CI05",
    name: "Trust Intelligence",
    subtitle: "Builds and maintains credible evidence, commitments and verification.",
    sources: ["Me", "Work", "Explore"],
  },
  {
    code: "CI06",
    name: "Commercial Intelligence",
    subtitle: "Brings authorised commercial activities, enquiries and deal context.",
    sources: ["Explore", "Work"],
  },
  {
    code: "CI07",
    name: "Relationship Intelligence",
    subtitle: "Maps and strengthens your professional network and collaborations.",
    sources: ["Circle", "Work"],
  },
  {
    code: "CI08",
    name: "Preference Intelligence",
    subtitle: "Adapts to your choices, industry focus and assistance preferences.",
    sources: ["Me", "CERA"],
  },
  {
    code: "CI09",
    name: "Growth Intelligence",
    subtitle: "Identifies skill gaps, learning targets and high-fit opportunities.",
    sources: ["Me", "Explore", "Circle"],
  },
  {
    code: "CI10",
    name: "CERA Memory",
    subtitle: "A persistent, private, editable memory of your authorised work context.",
    sources: ["CERA", "Me"],
  },
] as const;

export const CERA_INDEX_DIMENSIONS = [
  {
    key: "trust",
    label: "Trust",
    description: "How consistently you build reliability through verified credentials and commitments.",
    defaultStatus: "Building Evidence",
    evidence: ["Profile Setup", "Email Verified"],
  },
  {
    key: "capability",
    label: "Capability",
    description: "Your applied skills, domain depth, and documented portfolio work.",
    defaultStatus: "Developing",
    evidence: ["Skills", "Portfolio"],
  },
  {
    key: "execution",
    label: "Execution",
    description: "Your ability to turn plans into verified deliverables with clear ownership.",
    defaultStatus: "Building Evidence",
    evidence: ["Task Ownership", "Milestones"],
  },
  {
    key: "commitment",
    label: "Commitment",
    description: "Your focus, follow-through, and reliability against agreed deadlines.",
    defaultStatus: "Developing",
    evidence: ["Deadlines", "Approvals"],
  },
  {
    key: "community",
    label: "Community",
    description: "Your constructive contributions to teams, peers, and the wider ecosystem.",
    defaultStatus: "Not Yet Rated",
    evidence: ["Knowledge Sharing", "Connections"],
  },
  {
    key: "growth",
    label: "Growth",
    description: "Your learning, adaptability, and documented professional development over time.",
    defaultStatus: "Building Evidence",
    evidence: ["Learning Goals", "New Skills"],
  },
] as const;

export const BUSINESS_PERMISSION_OPTIONS = [
  { id: "full_access", label: "Full Access" },
  { id: "admin", label: "Admin" },
  { id: "projects", label: "Projects" },
  { id: "clients", label: "Clients" },
  { id: "offers", label: "Offers" },
  { id: "portfolio", label: "Portfolio" },
  { id: "credentials", label: "Credentials" },
  { id: "view_only", label: "View Only" },
] as const;

export const CONNECTED_ACCOUNTS_CATALOG = [
  { provider: "email", name: "Email", category: "identity", placeholder: "you@company.com" },
  { provider: "whatsapp", name: "WhatsApp", category: "identity", placeholder: "+91 98765 43210" },
  { provider: "phone", name: "Phone", category: "identity", placeholder: "+91 98765 43210" },
  { provider: "google", name: "Google", category: "identity", placeholder: "Google Workspace / Gmail" },
  { provider: "linkedin", name: "LinkedIn", category: "identity", placeholder: "linkedin.com/in/username" },
  { provider: "slack", name: "Slack", category: "integration", placeholder: "Workspace channel alerts" },
  { provider: "microsoft", name: "Microsoft 365", category: "integration", placeholder: "Outlook & Teams" },
  { provider: "notion", name: "Notion", category: "integration", placeholder: "Docs & SOP sync" },
  { provider: "jira", name: "Jira", category: "integration", placeholder: "Engineering sprint tasks" },
  { provider: "gdrive", name: "Google Drive", category: "integration", placeholder: "Authorised folder link" },
  { provider: "canva", name: "Canva", category: "integration", placeholder: "Design assets & decks" },
  { provider: "tally", name: "Tally / Accounting", category: "integration", placeholder: "Billing & compliance records" },
] as const;

export { EXPLORE_ECOSYSTEMS, type ExploreEcosystemMeta } from "./explore-catalog";

export const CERA_STARTER_GOALS = [
  {
    id: "start_project",
    title: "Start a Project",
    subtitle: "Project brief, milestones, tasks & closure",
    fields: ["Project Goal", "City / Location", "Target Date", "Key Deliverables"],
  },
  {
    id: "develop_idea",
    title: "Develop an Idea",
    subtitle: "Saved idea, refined concept & next actions",
    fields: ["Concept Title", "Target Audience", "Desired Deal / Outcome", "Summary"],
  },
  {
    id: "prepare_proposal",
    title: "Prepare a Proposal",
    subtitle: "Client-ready scope & itemised quotation draft",
    fields: ["Client Name", "Scope Summary", "Estimated Budget / Terms", "Delivery Window"],
  },
  {
    id: "task_breakdown",
    title: "Task Breakdown",
    subtitle: "Break deliverables into 1-owner accountable tasks",
    fields: ["Deliverable Name", "Accountable Owner", "Expected Result", "Deadline"],
  },
  {
    id: "vendor_enquiry",
    title: "Vendor Enquiry",
    subtitle: "Capture specs without leaking internal client budgets",
    fields: ["Vendor Category", "Event / Project City", "Dates Required", "Technical Specs"],
  },
  {
    id: "sop_checklist",
    title: "SOP / Checklist",
    subtitle: "Reusable show-day run sheet or launch QA checklist",
    fields: ["SOP Title", "Industry / Context", "Checklist Steps", "Owner"],
  },
] as const;

export const WORK_DEMO_WORKSPACES = [
  {
    id: "event_agency",
    title: "Event & Experience Agency",
    subtitle: "Plan, deliver, and manage events and experiences.",
    projects: 12,
    tasks: 36,
    members: 8,
    onTrackPct: 75,
    attention: { overdue: 2, dueToday: 2, upcoming: 1 },
    finance: "₹ 24.8L",
    delta: "+12%",
  },
  {
    id: "marketing_agency",
    title: "Marketing Agency",
    subtitle: "Run campaigns, manage content, and track performance.",
    projects: 9,
    tasks: 28,
    members: 11,
    onTrackPct: 82,
    attention: { overdue: 1, dueToday: 3, upcoming: 4 },
    finance: "₹ 18.4L",
    delta: "+16%",
  },
  {
    id: "business_ops",
    title: "Business & Operations",
    subtitle: "Oversee projects, tasks, resources, and operations.",
    projects: 14,
    tasks: 42,
    members: 15,
    onTrackPct: 78,
    attention: { overdue: 2, dueToday: 4, upcoming: 3 },
    finance: "₹ 31.2L",
    delta: "+9%",
  },
  {
    id: "independent_pro",
    title: "Independent Professional",
    subtitle: "Manage clients, projects, and your own workflow.",
    projects: 4,
    tasks: 14,
    members: 1,
    onTrackPct: 90,
    attention: { overdue: 0, dueToday: 2, upcoming: 2 },
    finance: "₹ 4.6L",
    delta: "+18%",
  },
] as const;

export const CIRCLE_FEED_ITEMS = [
  {
    id: "feed-1",
    category: "Industry",
    author: "CERA Recommendation",
    timeAgo: "3h ago",
    title: "How AI is changing live experiences",
    summary:
      "Production agencies are cutting proposal turnaround time by 60% using structured briefs and modular vendor run sheets.",
    tag: "Events & Experiences",
    cta: "Read Insight",
  },
  {
    id: "feed-2",
    category: "Ideas",
    author: "Ananya Rao • Circle Member",
    timeAgo: "6h ago",
    title: "Zero-Waste Modular Brand Pavilions for 2026 Expos",
    summary:
      "Reusable aluminum truss + fabric branding kits reducing exhibition build cost and turnaround between Bengaluru & Mumbai shows.",
    tag: "Ideas & Innovation",
    cta: "Explore Concept",
  },
  {
    id: "feed-3",
    category: "Opportunities",
    author: "CERA Infrastructure Ltd.",
    timeAgo: "1d ago",
    title: "R&D Lab Expansion – Turnkey EPC & Interior Partner Call",
    summary:
      "Seeking pre-qualified agencies and contractors in Bengaluru. Submit capabilities via Explore without exposing internal budgets.",
    tag: "Opportunities",
    cta: "View Requirement",
  },
  {
    id: "feed-4",
    category: "Industry",
    author: "Fashion Collective",
    timeAgo: "2d ago",
    title: "Resort 2026 Lookbook Production Playbook",
    summary:
      "Standardized call sheets, styling vendor checklists, and file version sign-off flows from shoot to retail distribution.",
    tag: "Fashion",
    cta: "Open Playbook",
  },
] as const;
