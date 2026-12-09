import type {MetadataRoute} from "next";

const manifest = (): MetadataRoute.Manifest => ({
    name: "Graveboards",
    short_name: "Graveboards",
    description: "Browse osu! beatmaps, preview them in the browser and send map requests to queues.",
    start_url: "/home",
    display: "browser",
    icons: [{src: "/favicon.ico", sizes: "any", type: "image/x-icon"}],
});

export default manifest;
