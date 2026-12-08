export type StackLayer = "interface" | "api" | "data";

type ProjectBase = {
  slug: string;
  name: string;
  summary: string;
  role: string;
  team: string;
  stack: string[];
  live?: string;
  repo?: string;
  dates: string;
  layers: StackLayer[];
  draft: boolean;
};

export type CaseStudyProject = ProjectBase & {
  caseStudy: true;
  screenshot: {
    src: string;
    alt: string;
    width: number;
    height: number;
  };
};

// Compact "other work" card: text only, no screenshot.
export type CompactProject = ProjectBase & { caseStudy: false };

export type Project = CaseStudyProject | CompactProject;

export function isCaseStudy(project: Project): project is CaseStudyProject {
  return project.caseStudy;
}

export type ProjectQueryOptions = {
  includeDrafts?: boolean;
  projects?: readonly Project[];
};

export const PROJECTS: readonly Project[] = [
  {
    slug: "aniugnay",
    name: "AniUgnay",
    summary:
      "Farm-to-buyer marketplace for Cavite with listings, cart and checkout, online payments, price forecasting, an order assistant, and an admin console.",
    role: "Lead developer and team lead",
    team: "Four-student capstone",
    stack: ["Next.js", "React", "TypeScript", "Supabase", "Tailwind CSS"],
    live: "https://aniugnay.me",
    dates: "2026 – present",
    layers: ["interface", "api", "data"],
    screenshot: {
      src: "/work/aniugnay.jpg",
      alt: "AniUgnay farm-to-buyer marketplace home screen showing Cavite produce listings",
      width: 1440,
      height: 900,
    },
    draft: false,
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
      alt: "Brewscout Cavite Coffee Gazetteer landing page featuring Bag of Beans and directory highlights",
      width: 1264,
      height: 790,
    },
    draft: false,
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
    dates: "2025–2026",
    layers: ["interface", "data"],
    draft: false,
    caseStudy: false,
  },
  {
    slug: "ai-detector-paper",
    name: "AI Detector Paper",
    summary:
      "Open AI-text detector built to keep false accusations rare, using calibrated thresholds, two-model agreement, and an Inconclusive verdict. In a pre-registered test it wrongly flagged 2 of 1,857 unseen human documents (academic papers, L2 student essays, general web text), staying under a 1% false-positive limit in every genre.",
    role: "Researcher and developer",
    team: "Solo project",
    stack: ["Python", "PyTorch", "Transformers", "scikit-learn"],
    repo: "https://github.com/Hyuga18/ai-detector-paper",
    dates: "2026 – present",
    layers: ["data"],
    draft: false,
    caseStudy: false,
  },
  {
    slug: "moonsever",
    name: "Moonsever: Last Light",
    summary:
      "Original 3D action roguelite in development for desktop. Playable so far: blade-and-elemental-magic combat against the Blights, an open night region with shrines, a hub village, and a first boss.",
    role: "Game designer and developer",
    team: "Solo project",
    stack: ["Godot 4", "GDScript", "Jolt Physics", "Blender (bpy)", "GUT"],
    repo: "https://github.com/Hyuga18/moonsever",
    dates: "2026 – present",
    layers: ["interface"],
    draft: false,
    caseStudy: false,
  },
  {
    slug: "vaultboard",
    name: "VaultBoard",
    summary:
      "Obsidian plugin that turns a plain Markdown note into a Kanban board. Lines you don't touch are saved unchanged, so the board stays a readable note. Includes card modals, tags, checklists, keyboard control, and a guard against overwriting outside edits.",
    role: "Developer",
    team: "Solo project",
    stack: ["TypeScript", "Obsidian API", "esbuild", "Vitest"],
    repo: "https://github.com/Hyuga18/vaultboard",
    dates: "2026 – present",
    layers: ["interface", "data"],
    draft: false,
    caseStudy: false,
  },
];

function shouldIncludeDrafts(opts?: ProjectQueryOptions): boolean {
  return opts?.includeDrafts ?? process.env.NODE_ENV !== "production";
}

export function listProjects(opts?: ProjectQueryOptions): Project[] {
  const includeDrafts = shouldIncludeDrafts(opts);
  const source = opts?.projects ?? PROJECTS;
  return source.filter((project) => includeDrafts || !project.draft);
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
