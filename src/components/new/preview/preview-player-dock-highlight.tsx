"use client";

import {useState} from "react";
import type {Rect} from "@/components/new/preview/preview-player-resize-handles";
import {cn} from "@/lib/utils";

/**
 * Marks where a release would put the player. It appears at once and its geometry follows the pointer directly,
 * since a transition on either would trail the drag; it only fades out, so it stays mounted at the last area.
 */
const PreviewPlayerDockHighlight = ({area, target}: {area: Rect | null; target: string | null}) => {
    const [lastArea, setLastArea] = useState<Rect | null>(null);

    if (area && area !== lastArea) {
        setLastArea(area);
    }

    const shown = area ?? lastArea;

    return shown && (
        <div
            aria-hidden="true"
            data-dock-highlight={area ? target ?? "undock" : undefined}
            className={cn(
                "pointer-events-none fixed z-[41] hidden border-2 border-primary-500 bg-primary-500/25 sm:block",
                area ? "opacity-100" : "opacity-0 transition-opacity duration-150 motion-reduce:transition-none",
            )}
            style={shown}
        />
    );
};

export default PreviewPlayerDockHighlight;
