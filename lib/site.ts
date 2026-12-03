const DEFAULT_SITE_URL = "https://portfolio-hyuga18.vercel.app";

export function resolveSiteUrl(raw?: string): string {
  const trimmed = raw?.trim();
  if (!trimmed) {
    return DEFAULT_SITE_URL;
  }

  const normalized = trimmed.replace(/\/+$/, "");
  let parsed: URL;
  try {
    parsed = new URL(normalized);
  } catch {
    throw new Error(`Invalid NEXT_PUBLIC_SITE_URL: ${raw}`);
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error(`NEXT_PUBLIC_SITE_URL must use http or https: ${raw}`);
  }

  return normalized;
}

export const SITE_URL = resolveSiteUrl(process.env.NEXT_PUBLIC_SITE_URL);

export const PERSON = {
  name: "Meinard Ga",
  role: "Full-stack developer",
  availability: "Available full-time from April 2027",
  email: "jobga1234@gmail.com",
  linkedin: "https://www.linkedin.com/in/meinard-ga-5629a3387",
  github: "https://github.com/Hyuga18",
  cvPath: "/Meinard_Ga_Resume.pdf",
} as const;
