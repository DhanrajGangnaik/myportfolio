import Link from "next/link";
import type { Metadata } from "next";
import { journalPosts } from "@/data/journal";
export const metadata: Metadata = {
  title: "The Journal",
  description:
    "Engineering notes and infrastructure observations from Dhanraj Gangnaik.",
  alternates: { canonical: "/blog" },
  openGraph: {
    title: "The Journal",
    description: "Notes from the engineering workbench.",
    url: "/blog",
    images: ["/opengraph-image"],
  },
};
export default function BlogPage() {
  return (
    <section className="journal-page">
      <span className="eyebrow">THE ENGINEERING JOURNAL</span>
      <h1>Notes from the workbench.</h1>
      <p>A record of practical experiments, systems and discoveries.</p>
      <div style={{ marginTop: 40 }}>
        {[...journalPosts]
          .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
          .map((post) => (
            <Link
              className="journal-entry"
              href={`/blog/${post._meta.path}`}
              key={post._meta.path}
            >
              <div>
                <span className="eyebrow">
                  <time dateTime={post.publishedAt}>{post.publishedAt}</time> ·
                  INFRASTRUCTURE
                </span>
                <h2>{post.title}</h2>
                <p>{post.summary}</p>
              </div>
              <span aria-hidden="true">↗</span>
            </Link>
          ))}
      </div>
      {journalPosts.length === 0 && (
        <p>No published notes yet. The experiments continue.</p>
      )}
      <Link className="text-link" href="/">
        ← Return to the collection
      </Link>
    </section>
  );
}
