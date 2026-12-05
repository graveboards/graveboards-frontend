"use client";

import ModIcon, {MODS, type ModAcronym} from "@/components/new/mods/mod-icon";
import {updatePreferences, usePreferences} from "@/lib/preferences";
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

/** Mod icons that switch the previewer's mods on and off. Easy and Hard Rock exclude each other. */
const ModToggles = ({tone, className, labelledBy}: ModTogglesProps) => {
    const {hidden, difficultyMod} = usePreferences();
    const toggles: Array<{mod: ModAcronym; active: boolean; toggle: () => void}> = [
        {
            mod: "EZ",
            active: difficultyMod === "easy",
            toggle: () => updatePreferences({difficultyMod: difficultyMod === "easy" ? "none" : "easy"}),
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
    ];

    return (
        <div
            role="group"
            aria-label={labelledBy ? undefined : "Mods"}
            aria-labelledby={labelledBy}
            className={cn("flex gap-1", className)}
        >
            {toggles.map(({mod, active, toggle}) => (
                <button
                    key={mod}
                    type="button"
                    aria-label={MODS[mod].name}
                    aria-pressed={active}
                    title={MODS[mod].name}
                    onClick={toggle}
                    className="rounded-md transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                >
                    <ModIcon mod={mod} active={active} badgeClassName={TONES[tone].badge} glyphClassName={TONES[tone].glyph}/>
                </button>
            ))}
        </div>
    );
};

export default ModToggles;
