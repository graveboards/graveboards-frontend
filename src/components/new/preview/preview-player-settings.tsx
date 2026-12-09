"use client";

import Link from "next/link";
import {MdSettings} from "react-icons/md";
import PlayerPreferenceFields from "@/components/new/preferences/player-preference-fields";
import {Popover, PopoverClose, PopoverContent, PopoverTrigger} from "@/components/ui/popover";
import {formatPlaybackRate, usePreferences} from "@/lib/preferences";

const footerStyles = "rounded font-semibold text-primary-650 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:text-primary-300";

interface PreviewPlayerSettingsProps {
    isExpanded: boolean;
    /** Lets an expanded player get out of the settings page's way. */
    onOpenSettings: () => void;
    onResetLayout: () => void;
}

const PreviewPlayerSettings = ({isExpanded, onOpenSettings, onResetLayout}: PreviewPlayerSettingsProps) => {
    const {playbackRate, playerSize, playerDock} = usePreferences();
    // Settings persist between visits, so a changed speed stays visible.
    const active = playbackRate !== 1 ? formatPlaybackRate(playbackRate) : "";

    return (
        <Popover>
            <PopoverTrigger asChild>
                <button
                    type="button"
                    aria-label={active ? `Player settings (${active} active)` : "Player settings"}
                    title="Player settings"
                    className="flex shrink-0 items-center gap-1 rounded-full text-xs font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                >
                    {active && <span className="whitespace-nowrap">{active}</span>}
                    <MdSettings className="size-6"/>
                </button>
            </PopoverTrigger>
            <PopoverContent
                aria-label="Player settings"
                align="end"
                side="top"
                sideOffset={12}
                className="flex max-h-[min(32rem,var(--radix-popover-content-available-height))] w-80 max-w-[calc(100vw-1.5rem)] flex-col p-0"
            >
                <div className="min-h-0 overflow-y-auto px-4 py-3">
                    <PlayerPreferenceFields/>
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-tertiary-300 px-4 py-2.5 text-sm dark:border-tertiary-700">
                    <PopoverClose asChild>
                        <Link href="/settings" onClick={onOpenSettings} className={footerStyles}>All settings</Link>
                    </PopoverClose>
                    {(playerSize || playerDock || isExpanded) && (
                        <button type="button" className={footerStyles} onClick={onResetLayout}>
                            Reset player layout
                        </button>
                    )}
                </div>
            </PopoverContent>
        </Popover>
    );
};

export default PreviewPlayerSettings;
