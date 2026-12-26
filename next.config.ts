import type { NextConfig } from "next";
import { oldLinks } from "./lib/old-links";

const nextConfig: NextConfig = {
  // Temporary until the old site's address moves here.
  redirects: async () => oldLinks.map((link) => ({ ...link, permanent: false })),
};

export default nextConfig;
