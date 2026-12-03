import type { MetadataRoute } from "next";
import { listProjects } from "@/content/projects";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const caseStudies = listProjects()
    .filter((project) => project.caseStudy)
    .map((project) => ({
      url: `${SITE_URL}/work/${project.slug}`,
    }));

  return [{ url: SITE_URL }, ...caseStudies];
}
