import type { Metadata } from "next";
import { PostGrid } from "@/components/PostCard";
import { getAllPosts } from "@/lib/blog";
import { createAnonClient } from "@/lib/supabase/anon";

// Regenerated every 10 minutes at most: a post scheduled for today appears within that, without
// a redeploy, and the page is served from the CDN in between.
export const revalidate = 600;

export const metadata: Metadata = {
  title: "Blog",
  description:
    "Guides and news about buying and selling second-hand audio plugin licenses: resale rights, license transfers, safe payments.",
  alternates: { canonical: "/blog" },
};

export default async function BlogPage() {
  const posts = await getAllPosts();

  // Brand names for the cards of the guides that have no photo.
  const developerNames: Record<string, string> = {};
  const slugs = [...new Set(posts.flatMap((post) => (post.developer ? [post.developer] : [])))];
  if (slugs.length > 0) {
    const { data } = await createAnonClient()
      .from("developers")
      .select("name, slug")
      .in("slug", slugs);
    for (const row of (data ?? []) as { name: string; slug: string }[]) {
      developerNames[row.slug] = row.name;
    }
  }

  return (
    <main className="container page blog-index">
      <p className="eyebrow">Blog</p>
      <h1 className="page-title">Guides for buying and selling used plugins</h1>
      <p className="lead">
        Resale rights, license transfers and how to trade safely with other musicians.
      </p>

      {posts.length === 0 ? (
        <p className="empty">No articles yet.</p>
      ) : (
        <PostGrid posts={posts} developerNames={developerNames} eagerCount={3} />
      )}
    </main>
  );
}
