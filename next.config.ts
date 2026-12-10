import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    output: "standalone",
    skipTrailingSlashRedirect: true,
    // Permanent, so search engines index /home instead of keeping / as its own page.
    async redirects() {
        return [{source: "/", destination: "/home", permanent: true}];
    },
    experimental: {
        authInterrupts: true,
    },
    images: {
        remotePatterns: [
            {
                protocol: "https",
                hostname: "assets.ppy.sh",
            },
            {
                protocol: "https",
                hostname: "a.ppy.sh",
            }
        ]
    }
};

export default nextConfig;
