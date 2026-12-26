import Link from "@/components/Link";
import { formatPostDate } from "@/lib/blog";

export type PostCardPost = {
  slug: string;
  title: string;
  description: string;
  date: string;
  readingMinutes: number;
  image: string | null;
  developer: string | null;
  // Small version of `image`, when one exists.
  thumb?: string | null;
  // CSS object-position for the card crop, e.g. "50% 72%".
  focus?: string | null;
};

export function PostCard({
  post,
  developerName,
  eager = false,
}: {
  post: PostCardPost;
  developerName?: string | null;
  eager?: boolean;
}) {
  const image = post.thumb ?? post.image;
  return (
    <Link href={`/blog/${post.slug}`} className="post-card">
      {image ? (
        <div className="post-thumb post-thumb-image">
          {/* eslint-disable-next-line @next/next/no-img-element -- plain img, no Vercel image optimisation quota */}
          <img
            src={image}
            alt=""
            loading={eager ? "eager" : "lazy"}
            style={post.focus ? { objectPosition: post.focus } : undefined}
          />
        </div>
      ) : (
        <div className="post-thumb">
          <span className="post-thumb-kind">Guide</span>
          <span className="post-thumb-name">{developerName || "Plugin Resale"}</span>
        </div>
      )}
      <div className="post-card-body">
        <span className="post-meta">
          <time dateTime={post.date}>{formatPostDate(post.date)}</time> · {post.readingMinutes} min
          read
        </span>
        <span className="post-card-title">{post.title}</span>
        <span className="post-card-desc">{post.description}</span>
        <span className="more-link">Read the article →</span>
      </div>
    </Link>
  );
}

export function PostGrid({
  posts,
  developerNames,
  compact = false,
  eagerCount = 0,
}: {
  posts: PostCardPost[];
  // Developer slug -> display name, for the posts without a photo.
  developerNames?: Record<string, string>;
  // Home page variant.
  compact?: boolean;
  eagerCount?: number;
}) {
  return (
    <ul className={compact ? "post-grid post-grid-compact" : "post-grid"}>
      {posts.map((post, index) => (
        <li key={post.slug}>
          <PostCard
            post={post}
            developerName={post.developer ? developerNames?.[post.developer] : null}
            eager={index < eagerCount}
          />
        </li>
      ))}
    </ul>
  );
}
