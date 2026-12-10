import type {FC} from "react";
import type {Metadata} from "next";
import {notFound} from "next/navigation";
import {getBeatmapsetRouteAccess} from "@/lib/beatmapset-route-access";
import BeatmapsetPageContent from "@/components/new/beatmapsets/page/beatmapset-page-content";

interface BeatmapsetPageParams {
    params: Promise<{id: string}>;
}

export const generateMetadata = async ({params}: BeatmapsetPageParams): Promise<Metadata> => {
    const id = Number((await params).id);

    if (!Number.isInteger(id) || id < 0) {
        notFound();
    }

    const {beatmapset} = await getBeatmapsetRouteAccess(id);
    const title = `${beatmapset.artist_unicode || beatmapset.artist} - ${beatmapset.title_unicode || beatmapset.title}`;
    const description = `View ${beatmapset.title} by ${beatmapset.artist}, mapped by ${beatmapset.creator}, on Graveboards.`;
    const image = beatmapset.covers["cover@2x"] || beatmapset.covers.cover;
    const path = `/beatmapsets/${id}`;

    // The root layout's title template adds "| Graveboards".
    return {
        title,
        description,
        // Picking a difficulty only changes the hash, so every difficulty shares this URL.
        alternates: {canonical: path},
        openGraph: {
            title,
            description,
            type: "website",
            url: path,
            images: image ? [{url: image, alt: `${title} beatmap cover`}] : [],
        },
        twitter: {
            card: "summary_large_image",
            title,
            description,
            images: image ? [image] : [],
        },
    };
};

const Page: FC<BeatmapsetPageParams> = async ({params}) => {
    const id = Number((await params).id);

    if (!Number.isInteger(id) || id < 0) {
        notFound();
    }

    const {beatmapset, histories, user} = await getBeatmapsetRouteAccess(id);

    return <BeatmapsetPageContent beatmapset={beatmapset} histories={histories} user={user}/>;
};

export default Page;
