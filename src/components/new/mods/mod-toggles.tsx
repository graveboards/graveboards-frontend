"use client";

import ModIcon, {MODS, type ModAcronym} from "@/components/new/mods/mod-icon";
import {
    DT_PLAYBACK_RATE,
    HT_PLAYBACK_RATE,
    formatPlaybackRate,
    updatePreferences,
    usePreferences,
} from "@/lib/preferences";
import {cn} from "@/lib/utils";

const TONES = {
    /** Over the playfield, which is dark in both themes. */
    overlay: {badge: "bg-black/60", glyph: "bg-white/80"},
    surface: {badge: "bg-tertiary-200 dark:bg-tertiary-700", glyph: "bg-tertiary-650 dark:bg-tertiary-200"},
};

interface ModTogglesProps {
    tone: keyof typeof TONES;
    className?: string;
    labelledBy?: string;
}

/** Mod icons that switch the previewer's mods on and off. EZ/HR and HT/DT exclude each other. */
const ModToggles = ({tone, className, labelledBy}: ModTogglesProps) => {
    const {hidden, difficultyMod, playbackRate} = usePreferences();
    const halfTimeActive = playbackRate < 1;
    const doubleTimeActive = playbackRate > 1;
    const halfTimeCustomized = halfTimeActive && playbackRate !== HT_PLAYBACK_RATE;
    const doubleTimeCustomized = doubleTimeActive && playbackRate !== DT_PLAYBACK_RATE;
    const toggles: Array<{
        mod: ModAcronym;
        active: boolean;
        customized?: boolean;
        label?: string;
        toggle: () => void;
    }> = [
        {
            mod: "EZ",
            active: difficultyMod === "easy",
            toggle: () => updatePreferences({difficultyMod: difficultyMod === "easy" ? "none" : "easy"}),
        },
        {
            mod: "HT",
            active: halfTimeActive,
            customized: halfTimeCustomized,
            label: halfTimeActive
                ? `${MODS.HT.name} (${formatPlaybackRate(playbackRate)}${halfTimeCustomized ? ", customized" : ""})`
                : MODS.HT.name,
            toggle: () => updatePreferences({playbackRate: halfTimeActive ? 1 : HT_PLAYBACK_RATE}),
        },
        {
            mod: "HD",
            active: hidden,
            toggle: () => updatePreferences({hidden: !hidden}),
        },
        {
            mod: "HR",
            active: difficultyMod === "hardRock",
            toggle: () => updatePreferences({difficultyMod: difficultyMod === "hardRock" ? "none" : "hardRock"}),
        },
        {
            mod: "DT",
            active: doubleTimeActive,
            customized: doubleTimeCustomized,
            label: doubleTimeActive
                ? `${MODS.DT.name} (${formatPlaybackRate(playbackRate)}${doubleTimeCustomized ? ", customized" : ""})`
                : MODS.DT.name,
            toggle: () => updatePreferences({playbackRate: doubleTimeActive ? 1 : DT_PLAYBACK_RATE}),
        },
    ];

    return (
        <div
            role="group"
            aria-label={labelledBy ? undefined : "Mods"}
            aria-labelledby={labelledBy}
            className={cn("flex gap-1", className)}
        >
            {toggles.map(({mod, active, customized, label, toggle}) => {
                // The name stays fixed; the title adds the current rate as the description.
                const name = MODS[mod].name;

                return (
                    <button
                        key={mod}
                        type="button"
                        aria-label={name}
                        aria-pressed={active}
                        title={label ?? name}
                        onClick={toggle}
                        className="rounded-md transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                    >
                        <ModIcon
                            mod={mod}
                            active={active}
                            customized={customized}
                            badgeClassName={TONES[tone].badge}
                            glyphClassName={TONES[tone].glyph}
                        />
                    </button>
                );
            })}
        </div>
    );
};

export default ModToggles;
