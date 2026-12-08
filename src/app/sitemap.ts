import type { MetadataRoute } from "next";
import { journalPosts } from "@/data/journal";
import { DATA } from "@/data/resume";
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: DATA.url, priority: 1 },
    { url: `${DATA.url}/blog`, priority: 0.7 },
    ...journalPosts.map((post) => ({
      url: `${DATA.url}/blog/${post._meta.path}`,
      lastModified: new Date(post.updatedAt || post.publishedAt),
      priority: 0.6,
    })),
  ];
}
