import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";
import { getDesk } from "@/lib/store";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const paths = ["/", "/requests", "/requests/new", "/projects", "/approvals", "/audit", "/method", "/integrations", "/login"];
  const entries: MetadataRoute.Sitemap = paths.map((path) => ({
    url: `${base}${path}`,
    lastModified: new Date(),
  }));
  try {
    const desk = await getDesk();
    for (const project of desk.projects()) {
      entries.push({ url: `${base}/projects/${project.id}`, lastModified: new Date() });
    }
    for (const request of desk.requests()) {
      entries.push({ url: `${base}/requests/${request.id}`, lastModified: new Date(request.createdAt) });
    }
  } catch {
    return entries;
  }
  return entries;
}
