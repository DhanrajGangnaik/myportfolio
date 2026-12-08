import { journalPosts } from "@/data/journal";
import { DATA } from "@/data/resume";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MDXContent } from "@content-collections/mdx/react";
import { mdxComponents } from "@/mdx-components";
import Link from "next/link";
export async function generateStaticParams() {
  return journalPosts.map((post) => ({ slug: post._meta.path }));
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = journalPosts.find((p) => p._meta.path === slug);
  if (!post)
    return { title: "Note not found", robots: { index: false, follow: false } };
  return {
    title: post.title,
    description: post.summary,
    alternates: { canonical: `/blog/${slug}` },
    openGraph: {
      title: post.title,
      description: post.summary,
      type: "article",
      publishedTime: post.publishedAt,
      url: `/blog/${slug}`,
      images: ["/opengraph-image"],
    },
  };
}
export default async function Blog({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = journalPosts.find((p) => p._meta.path === slug);
  if (!post) notFound();
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    datePublished: post.publishedAt,
    description: post.summary,
    url: `${DATA.url}/blog/${slug}`,
    author: { "@type": "Person", name: DATA.name, url: DATA.url },
  };
  return (
    <section className="journal-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      <Link href="/blog" className="text-link">
        ← All journal notes
      </Link>
      <h1>{post.title}</h1>
      <div className="article-meta">
        ENGINEERING NOTE ·{" "}
        <time dateTime={post.publishedAt}>{post.publishedAt}</time> ·{" "}
        {DATA.name}
      </div>
      <article className="prose max-w-full">
        <MDXContent code={post.mdx} components={mdxComponents} />
      </article>
      <div className="article-meta">END OF NOTE · CONTINUE EXPLORING</div>
      <Link className="text-link" href="/#laboratory">
        Visit the laboratory →
      </Link>
    </section>
  );
}
