export type StackLayer = "interface" | "api" | "data";

export type Project = {
  slug: string;
  name: string;
  summary: string;
  role: string;
  team: string;
  stack: string[];
  live: string;
  repo?: string;
  dates: string;
  layers: StackLayer[];
  screenshot: {
    src: string;
    alt: string;
  };
  draft: boolean;
  caseStudy: boolean;
};

export type ProjectQueryOptions = {
  includeDrafts?: boolean;
};

export const PROJECTS: readonly Project[] = [
  {
    slug: "aniugnay",
    name: "AniUgnay",
    summary:
      "Farm-to-buyer marketplace for Cavite with listings, cart and checkout, order tracking, price outlook views, and an admin console.",
    role: "Lead developer and team lead",
    team: "Four-student capstone",
    stack: ["Next.js", "React", "TypeScript", "Supabase", "Tailwind CSS"],
    live: "https://aniugnay.vercel.app",
    dates: "2026 (in progress)",
    layers: ["interface", "api", "data"],
    screenshot: {
      src: "/work/aniugnay.jpg",
      alt: "AniUgnay farm-to-buyer marketplace home screen showing Cavite produce listings",
    },
    draft: true,
    caseStudy: true,
  },
  {
    slug: "brewscout",
    name: "Brewscout",
    summary:
      "Installable web app for independent cafés in Cavite with a synchronized map, filters, and 50 hand-verified cafés.",
    role: "Full-stack developer",
    team: "Solo project",
    stack: [
      "Next.js",
      "React",
      "TypeScript",
      "Supabase (PostGIS)",
      "MapLibre GL",
    ],
    live: "https://brewscout-hyuga.vercel.app",
    repo: "https://github.com/Hyuga18/Brewscout",
    dates: "2026",
    layers: ["interface", "api", "data"],
    screenshot: {
      src: "/work/brewscout.jpg",
      alt: "Brewscout Cavite Coffee Gazetteer landing page featuring Cafe Agapita and directory highlights",
    },
    draft: true,
    caseStudy: true,
  },
  {
    slug: "csc-live",
    name: "CSC L.I.V.E.",
    summary:
      "Supabase-backed sports scoreboard for AUP; a row-level security audit closed anonymous write access on five tables.",
    role: "Head Technical Director",
    team: "Central Student Council",
    stack: ["Supabase", "PostgreSQL RLS"],
    live: "",
    dates: "2025–2026",
    layers: ["interface", "data"],
    screenshot: {
      src: "/work/csc-live.jpg",
      alt: "CSC L.I.V.E. sports scoreboard system for AUP",
    },
    draft: false,
    caseStudy: false,
  },
];

function shouldIncludeDrafts(opts?: ProjectQueryOptions): boolean {
  return opts?.includeDrafts ?? process.env.NODE_ENV !== "production";
}

export function listProjects(opts?: ProjectQueryOptions): Project[] {
  const includeDrafts = shouldIncludeDrafts(opts);
  return PROJECTS.filter((project) => includeDrafts || !project.draft);
}

export function getProject(
  slug: string,
  opts?: ProjectQueryOptions,
): Project | undefined {
  return listProjects(opts).find((project) => project.slug === slug);
}

export function nextProject(
  slug: string,
  opts?: ProjectQueryOptions,
): Project | undefined {
  const caseStudies = listProjects(opts).filter((project) => project.caseStudy);
  if (caseStudies.length <= 1) {
    return undefined;
  }
  const index = caseStudies.findIndex((project) => project.slug === slug);
  if (index === -1) {
    return undefined;
  }
  return caseStudies[(index + 1) % caseStudies.length];
}
