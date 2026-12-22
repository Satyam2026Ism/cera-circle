export interface CircleCommunitySuggestion {
  key: string;
  title: string;
  subtitle: string;
  industry: string;
  img: string;
  tags: string[];
  matchReason?: string;
}

export interface CirclePeerOrOppSuggestion {
  key: string;
  type: "person" | "opportunity";
  name: string;
  subtitle: string;
  industry: string;
  tags: string[];
  isLiveDb?: boolean;
  verified?: boolean;
  profileHref?: string;
  matchReason?: string;
}

export interface DbDiscoveredProfile {
  userId: string;
  fullName: string;
  designation: string;
  industry: string;
  selectedIndustries: string[];
  location: string;
  skills: string[];
  verificationStatus: string;
}

export interface DbDiscoveredBusiness {
  id: string;
  name: string;
  slug: string;
  industry: string;
  location: string;
  shortDescription: string;
  verificationStatus: string;
}

export interface DbDiscoveredListing {
  id: string;
  ecosystemId: string;
  contributionType: string;
  title: string;
  category: string;
  summary: string;
  pricingLabel: string;
  serviceArea: string;
}

const INDUSTRY_SIGNAL_KEYWORDS: Record<string, string[]> = {
  Technology: [
    "software",
    "developer",
    "engineer",
    "full-stack",
    "fullstack",
    "frontend",
    "backend",
    "react",
    "next.js",
    "nextjs",
    "node",
    "typescript",
    "javascript",
    "python",
    "java",
    "c++",
    "sql",
    "mysql",
    "mongodb",
    "postgres",
    "api",
    "cloud",
    "devops",
    "saas",
    "ai",
    "llm",
    "socket.io",
    "express",
    "data structures",
    "tech",
  ],
  "Events & Experiences": [
    "event",
    "stage",
    "exhibition",
    "experiential",
    "activation",
    "venue",
    "production",
    "av",
    "lighting",
    "truss",
    "conclave",
    "show",
    "wedding",
    "hospitality",
    "festival",
  ],
  Fashion: [
    "fashion",
    "apparel",
    "couture",
    "textile",
    "garment",
    "stylist",
    "boutique",
    "runway",
    "fabric",
    "knitwear",
    "d2c",
  ],
  "Real Estate": [
    "real estate",
    "property",
    "proptech",
    "architect",
    "interior",
    "construction",
    "broker",
    "township",
    "commercial",
    "housing",
  ],
  "Business & Everyday Work": [
    "operations",
    "strategy",
    "consultant",
    "consulting",
    "marketing",
    "finance",
    "hr",
    "sales",
    "growth",
    "agency",
    "management",
  ],
};

const STARTER_COMMUNITIES: CircleCommunitySuggestion[] = [
  // Technology
  {
    key: "comm_tech_fullstack",
    title: "Full-Stack & AI Builders",
    subtitle: "18.4K Members • React, Next.js, Node & AI engineering",
    industry: "Technology",
    img: "/images/cera/portfolio-wave.jpg",
    tags: ["Technology", "Software", "Full-Stack", "React", "Node.js", "AI", "TypeScript", "JavaScript"],
  },
  {
    key: "comm_tech_architecture",
    title: "SaaS & Scalable Systems Guild",
    subtitle: "11.2K Members • APIs, databases, cloud & architecture",
    industry: "Technology",
    img: "/images/cera/hero-skyline.jpg",
    tags: ["Technology", "SaaS", "Backend", "MongoDB", "MySQL", "System Design", "Express.js"],
  },
  {
    key: "comm_tech_oss",
    title: "Open Source & Product Makers",
    subtitle: "9.6K Members • Coding, side projects & startup launches",
    industry: "Technology",
    img: "/images/explore/demo-anchor.jpg",
    tags: ["Technology", "Open Source", "C++", "Java", "Python", "Socket.io", "DSA"],
  },
  // Events & Experiences
  {
    key: "comm_event_design",
    title: "Event Design & Concepts",
    subtitle: "14.2K Members • Stage, spatial & brand activations",
    industry: "Events & Experiences",
    img: "/images/cera/hero-skyline.jpg",
    tags: ["Events", "Stage", "Spatial", "Design", "Experiential"],
  },
  {
    key: "comm_exhibition",
    title: "Exhibition & Brand Activations",
    subtitle: "9.8K Members • Tech & interactive showcases",
    industry: "Events & Experiences",
    img: "/images/cera/portfolio-wave.jpg",
    tags: ["Events", "Exhibition", "AV", "Production", "3D"],
  },
  {
    key: "comm_freelance",
    title: "Freelance Collaborators & Crew",
    subtitle: "12.6K Members • Independent gigs & project teams",
    industry: "Business & Everyday Work",
    img: "/images/explore/demo-anchor.jpg",
    tags: ["Freelance", "Collaboration", "Operations", "Consulting"],
  },
  // Fashion
  {
    key: "comm_fashion_guild",
    title: "Apparel Design & Couture Guild",
    subtitle: "10.4K Members • Designers, stylists & D2C labels",
    industry: "Fashion",
    img: "/images/cera/portfolio-wave.jpg",
    tags: ["Fashion", "Apparel", "Stylist", "Couture"],
  },
  {
    key: "comm_fashion_sourcing",
    title: "Textile, Production & Makers",
    subtitle: "7.9K Members • Mills, manufacturers & lookbooks",
    industry: "Fashion",
    img: "/images/explore/demo-anchor.jpg",
    tags: ["Fashion", "Textile", "Manufacturing"],
  },
  // Real Estate
  {
    key: "comm_realestate_proptech",
    title: "Architecture & PropTech Collective",
    subtitle: "11.1K Members • Developers, spatial design & brokers",
    industry: "Real Estate",
    img: "/images/cera/hero-skyline.jpg",
    tags: ["Real Estate", "Architecture", "PropTech", "Property"],
  },
  // Business & Everyday Work
  {
    key: "comm_biz_ops",
    title: "Operations, Strategy & Growth",
    subtitle: "13.5K Members • Founders, consultants & PMs",
    industry: "Business & Everyday Work",
    img: "/images/cera/hero-skyline.jpg",
    tags: ["Operations", "Strategy", "Consulting", "Growth", "Product"],
  },
];

const STARTER_PEERS_AND_OPPS: CirclePeerOrOppSuggestion[] = [
  // Technology
  {
    key: "person_aarav_dev",
    type: "person",
    name: "Aarav Nair",
    subtitle: "Staff Full-Stack Engineer • React, Next.js, Node & Cloud",
    industry: "Technology",
    tags: ["Technology", "Full-Stack", "React", "Node.js", "TypeScript", "Software"],
  },
  {
    key: "person_meera_ai",
    type: "person",
    name: "Meera Iyer",
    subtitle: "Backend & AI Lead • Distributed APIs, SQL/NoSQL & LLMs",
    industry: "Technology",
    tags: ["Technology", "Backend", "AI", "MongoDB", "MySQL", "Python", "Java"],
  },
  {
    key: "opp_cloudscale",
    type: "opportunity",
    name: "CloudScale Systems",
    subtitle: "Hiring Full-Stack & AI Engineers • Remote / Bengaluru",
    industry: "Technology",
    tags: ["Technology", "Full-Stack", "React", "Node.js", "AI", "SaaS"],
  },
  {
    key: "opp_devforge",
    type: "opportunity",
    name: "DevForge Labs",
    subtitle: "Seeking React/Node Collaborators • Contract & Equity Sprints",
    industry: "Technology",
    tags: ["Technology", "React", "Socket.io", "Express.js", "Software"],
  },
  // Events & Experiences
  {
    key: "person_riya",
    type: "person",
    name: "Riya Sharma",
    subtitle: "Event Designer • Design, Events, Experiential",
    industry: "Events & Experiences",
    tags: ["Events", "Design", "3D", "Stage", "Experiential"],
  },
  {
    key: "person_karan",
    type: "person",
    name: "Karan Desai",
    subtitle: "Project Manager • Delivery, Events, Operations",
    industry: "Events & Experiences",
    tags: ["Events", "Project Management", "Operations"],
  },
  {
    key: "opp_vertex",
    type: "opportunity",
    name: "Vertex Events Agency",
    subtitle: "Seeking Event Design & Stage Talent • Verified Partner",
    industry: "Events & Experiences",
    tags: ["Events", "Design", "Stage", "Activation"],
  },
  {
    key: "opp_livescape",
    type: "opportunity",
    name: "LiveScape Experiences",
    subtitle: "Looking for AV & Tech Collaborators • Brand Launches",
    industry: "Events & Experiences",
    tags: ["Events", "AV", "Tech", "Production"],
  },
  // Fashion
  {
    key: "person_zoya_fashion",
    type: "person",
    name: "Zoya Khan",
    subtitle: "Creative Director • Apparel, Campaigns & Lookbooks",
    industry: "Fashion",
    tags: ["Fashion", "Creative", "Apparel", "Stylist"],
  },
  {
    key: "opp_atelier_loom",
    type: "opportunity",
    name: "Atelier Loom Studio",
    subtitle: "Seeking Apparel & Textile Designers • Capsule Drops",
    industry: "Fashion",
    tags: ["Fashion", "Textile", "Design"],
  },
  // Real Estate
  {
    key: "person_vikram_arch",
    type: "person",
    name: "Vikramaditya Rao",
    subtitle: "Principal Architect • Commercial & Experience Zones",
    industry: "Real Estate",
    tags: ["Real Estate", "Architecture", "Interior"],
  },
  {
    key: "opp_skyline_realty",
    type: "opportunity",
    name: "Skyline Urban Realty",
    subtitle: "Looking for PropTech & 3D Walkthrough Partners",
    industry: "Real Estate",
    tags: ["Real Estate", "PropTech", "3D"],
  },
  // Business & Everyday Work
  {
    key: "person_ananya_ops",
    type: "person",
    name: "Ananya Verma",
    subtitle: "Operations & Strategy Lead • Process, Delivery & Growth",
    industry: "Business & Everyday Work",
    tags: ["Operations", "Strategy", "Growth", "Consulting"],
  },
  {
    key: "opp_growthgrid",
    type: "opportunity",
    name: "GrowthGrid Advisory",
    subtitle: "Seeking Freelance Consultants & Product Operators",
    industry: "Business & Everyday Work",
    tags: ["Consulting", "Operations", "Product", "Freelance"],
  },
];

function inferIndustryWeights(params: {
  industries: string[];
  roleOrHeadline?: string;
  skills?: string[];
}): { primaryIndustry: string; tokens: Set<string>; weights: Record<string, number> } {
  const weights: Record<string, number> = {};
  for (const ind of params.industries) {
    if (ind) weights[ind] = (weights[ind] || 0) + 6;
  }

  const combinedText = [
    params.roleOrHeadline || "",
    ...(params.skills || []),
  ]
    .join(" ")
    .toLowerCase();

  for (const [ind, kws] of Object.entries(INDUSTRY_SIGNAL_KEYWORDS)) {
    let hits = 0;
    for (const kw of kws) {
      if (combinedText.includes(kw)) hits += 1;
    }
    if (hits > 0) {
      // Strong skill/role evidence outweighs generic default checkbox
      weights[ind] = (weights[ind] || 0) + hits * 5;
    }
  }

  let primaryIndustry = params.industries[0] || "Business & Everyday Work";
  let topScore = -1;
  for (const [ind, score] of Object.entries(weights)) {
    if (score > topScore) {
      topScore = score;
      primaryIndustry = ind;
    }
  }

  const tokens = new Set(
    combinedText
      .split(/[\s,;/|()•]+/)
      .map((t) => t.trim())
      .filter((t) => t.length >= 2)
  );
  for (const ind of Object.keys(weights)) {
    for (const tok of ind.toLowerCase().split(/\s+/)) {
      if (tok.length >= 3) tokens.add(tok);
    }
  }

  return { primaryIndustry, tokens, weights };
}

function scoreMatch(
  itemIndustry: string,
  searchableText: string,
  weights: Record<string, number>,
  tokens: Set<string>,
  liveBoost = 0
): { score: number; reason?: string } {
  let score = liveBoost;
  const reasons: string[] = [];

  if (weights[itemIndustry]) {
    score += weights[itemIndustry];
    reasons.push(itemIndustry);
  }

  const lower = searchableText.toLowerCase();
  let kwMatches = 0;
  for (const tok of tokens) {
    if (lower.includes(tok)) {
      kwMatches += 1;
    }
  }
  if (kwMatches > 0) {
    score += Math.min(20, kwMatches * 3);
  }

  return {
    score,
    reason: reasons[0] || (kwMatches > 0 ? "Skill Match" : undefined),
  };
}

export function matchCircleDiscovery(params: {
  industries: string[];
  roleOrHeadline?: string;
  skills?: string[];
  dbProfiles?: DbDiscoveredProfile[];
  dbBusinesses?: DbDiscoveredBusiness[];
  dbListings?: DbDiscoveredListing[];
}) {
  const { primaryIndustry, tokens, weights } = inferIndustryWeights(params);

  const communities = STARTER_COMMUNITIES.map((c) => {
    const m = scoreMatch(c.industry, `${c.title} ${c.subtitle} ${c.tags.join(" ")}`, weights, tokens);
    return { ...c, score: m.score, matchReason: m.reason };
  })
    .sort((a, b) => b.score - a.score)
    .slice(0, 6);

  const livePeers: Array<CirclePeerOrOppSuggestion & { score: number }> = (
    params.dbProfiles || []
  ).map((u) => {
    const searchable = `${u.designation} ${u.industry} ${u.selectedIndustries.join(" ")} ${u.skills.join(" ")}`;
    const m = scoreMatch(
      u.selectedIndustries[0] || u.industry,
      searchable,
      weights,
      tokens,
      8
    );
    const skillSnippet = u.skills.slice(0, 3).join(", ");
    return {
      key: `user_${u.userId}`,
      type: "person",
      name: u.fullName || "CERA Member",
      subtitle: [
        u.designation || u.industry,
        skillSnippet || u.location || "Live CERA Member",
      ]
        .filter(Boolean)
        .join(" • "),
      industry: u.selectedIndustries[0] || u.industry,
      tags: [...u.skills.slice(0, 3), "Live Member"],
      isLiveDb: true,
      verified: u.verificationStatus === "verified",
      profileHref: `/u/${u.userId}`,
      matchReason: m.reason || "Member",
      score: m.score,
    };
  });

  const liveBizOpps: Array<CirclePeerOrOppSuggestion & { score: number }> = (
    params.dbBusinesses || []
  ).map((b) => {
    const searchable = `${b.name} ${b.industry} ${b.shortDescription}`;
    const m = scoreMatch(b.industry, searchable, weights, tokens, 8);
    return {
      key: `biz_${b.id}`,
      type: "opportunity",
      name: b.name,
      subtitle: [b.industry, b.shortDescription || b.location || "Active Business"]
        .filter(Boolean)
        .join(" • "),
      industry: b.industry,
      tags: [b.industry, "Live Business"],
      isLiveDb: true,
      verified: b.verificationStatus === "verified",
      profileHref: `/b/${b.slug}`,
      matchReason: m.reason || "Business",
      score: m.score,
    };
  });

  const liveListingOpps: Array<CirclePeerOrOppSuggestion & { score: number }> = (
    params.dbListings || []
  ).map((l) => {
    const searchable = `${l.title} ${l.category} ${l.summary} ${l.contributionType}`;
    const m = scoreMatch(l.category, searchable, weights, tokens, 7);
    return {
      key: `listing_${l.id}`,
      type: "opportunity",
      name: l.title,
      subtitle: `${l.contributionType || l.category} • ${l.pricingLabel} • ${l.serviceArea}`,
      industry: l.category,
      tags: [l.category, l.contributionType || "Listing"],
      isLiveDb: true,
      matchReason: m.reason || "Explore Opportunity",
      score: m.score,
    };
  });

  const starterScored = STARTER_PEERS_AND_OPPS.map((item) => {
    const m = scoreMatch(
      item.industry,
      `${item.name} ${item.subtitle} ${item.tags.join(" ")}`,
      weights,
      tokens,
      0
    );
    return { ...item, score: m.score, matchReason: m.reason };
  });

  const allSuggestions = [
    ...livePeers,
    ...liveBizOpps,
    ...liveListingOpps,
    ...starterScored,
  ].sort((a, b) => b.score - a.score);

  const people = allSuggestions.filter((x) => x.type === "person").slice(0, 6);
  const opportunities = allSuggestions.filter((x) => x.type === "opportunity").slice(0, 6);
  const combinedHighlights = allSuggestions.slice(0, 8);

  return {
    primaryIndustry,
    communities,
    people,
    opportunities,
    combinedHighlights,
    hasLiveDbMatches: livePeers.length + liveBizOpps.length + liveListingOpps.length > 0,
  };
}

export function getRecommendedToolkitAgents(params: {
  industries: string[];
  roleOrHeadline?: string;
  skills?: string[];
}): string[] {
  const { primaryIndustry } = inferIndustryWeights(params);
  if (primaryIndustry === "Technology") {
    return [
      "Architecture & Code Helper",
      "Sprint & Task Planner",
      "Tech Proposal Helper",
      "API & Docs Assistant",
    ];
  }
  if (primaryIndustry === "Fashion") {
    return [
      "Collection & Creative Assistant",
      "Portfolio & Lookbook Helper",
      "Buyer Proposal Helper",
      "Production Task Planner",
    ];
  }
  if (primaryIndustry === "Real Estate") {
    return [
      "Project & Site Planner",
      "Pitch & Proposal Helper",
      "Vendor & BOQ Assistant",
      "Client Brief Helper",
    ];
  }
  if (primaryIndustry === "Business & Everyday Work") {
    return [
      "Operations & Task Planner",
      "Proposal & Client Helper",
      "Meeting Brief Assistant",
      "Knowledge & SOP Helper",
    ];
  }
  return [
    "Creative Assistant",
    "Portfolio Helper",
    "Proposal Helper",
    "Task Planner",
  ];
}
