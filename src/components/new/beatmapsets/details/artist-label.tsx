import Link from "next/link";
import {MdBookmark} from "react-icons/md";
import {cn} from "@/lib/utils";

interface ArtistLabelProps {
    artist?: string;
    trackId?: number | null;
    className?: string;
    /** Makes the name a link, such as to a search for the artist. */
    href?: string;
}

const ArtistLabel = ({artist, trackId, className, href}: ArtistLabelProps) => (
    <span className={cn("inline-flex min-w-0 max-w-full items-center gap-1 align-baseline", className)}>
        {href ? (
            <Link className="truncate hover:underline" href={href} title={artist}>{artist}</Link>
        ) : (
            <span className="truncate" title={artist}>{artist}</span>
        )}
        {trackId != null && (
            <a
                href={`https://osu.ppy.sh/beatmaps/artists/tracks/${trackId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="pointer-events-auto inline-flex shrink-0 rounded-sm text-featured-artist hover:text-featured-artist-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-featured-artist"
                aria-label={`View ${artist || "Featured Artist"} on osu!`}
                title="Featured Artist"
            >
                <MdBookmark className="size-[1em]" aria-hidden="true"/>
            </a>
        )}
    </span>
);

export default ArtistLabel;
