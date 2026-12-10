import type {MetadataRoute} from "next";

// Read per request: APP_URL is set when the server starts, not when the image is built.
export const dynamic = "force-dynamic";

const robots = (): MetadataRoute.Robots => {
    const appUrl = process.env.APP_URL?.replace(/\/$/, "");

    return {
        rules: {
            userAgent: "*",
            allow: "/",
            disallow: ["/api/", "/callback"],
        },
        sitemap: appUrl ? `${appUrl}/sitemap.xml` : undefined,
    };
};

export default robots;
