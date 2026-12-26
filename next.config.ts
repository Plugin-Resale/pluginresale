import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Blog posts are Markdown files read from disk at request time: ship them with the blog routes.
  // The link-preview image of a post also reads its photo from public/blog.
  // The home lists the latest posts, so it reads them (and the thumbnail manifest) from disk too.
  outputFileTracingIncludes: {
    "/": ["./content/blog/**/*"],
    "/blog": ["./content/blog/**/*"],
    "/blog/**": ["./content/blog/**/*", "./public/blog/**/*"],
  },
  // Short links given to sponsors, so their visitors show up under their own source in
  // Vercel Analytics (UTM parameters). Temporary redirects: the target can change later.
  async redirects() {
    return [
      {
        source: "/agartha",
        destination: "/?utm_source=agartha&utm_medium=youtube&utm_campaign=sponsor",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
