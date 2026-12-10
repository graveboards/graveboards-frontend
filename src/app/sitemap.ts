import type {MetadataRoute} from "next";

// Read per request: APP_URL is set when the server starts, not when the image is built.
export const dynamic = "force-dynamic";

// Only public pages that belong in search results; search and settings are noindex, the rest needs a sign-in.
const sitemap = (): MetadataRoute.Sitemap => {
    const appUrl = process.env.APP_URL?.replace(/\/$/, "");

    if (!appUrl) {
        return [];
    }

    return [{url: `${appUrl}/home`, changeFrequency: "hourly", priority: 1}];
};

export default sitemap;
