import type {CSSProperties} from "react";
import {MdSettings} from "react-icons/md";
import {cn} from "@/lib/utils";

export type ModAcronym = "EZ" | "HT" | "HD" | "HR" | "DT";

const REDUCTION_COLOR = "hsl(90 100% 70%)";
const INCREASE_COLOR = "hsl(360 100% 70%)";

export const MODS: Record<ModAcronym, {name: string; asset: string; color: string}> = {
    EZ: {name: "Easy", asset: "mod-easy.92150de2.svg", color: REDUCTION_COLOR},
    HT: {name: "Half Time", asset: "mod-half-time.svg", color: REDUCTION_COLOR},
    HD: {name: "Hidden", asset: "mod-hidden.823bd26e.svg", color: INCREASE_COLOR},
    HR: {name: "Hard Rock", asset: "mod-hard-rock.46546bbc.svg", color: INCREASE_COLOR},
    DT: {name: "Double Time", asset: "mod-double-time.svg", color: INCREASE_COLOR},
};

const mask = (asset: string): CSSProperties => {
    const image = `url(/assets/osu/mods/${asset})`;

    return {
        maskImage: image,
        maskPosition: "center",
        maskRepeat: "no-repeat",
        maskSize: "contain",
        WebkitMaskImage: image,
        WebkitMaskPosition: "center",
        WebkitMaskRepeat: "no-repeat",
        WebkitMaskSize: "contain",
    };
};

interface ModIconProps {
    mod: ModAcronym;
    /** Inactive icons drop their osu! colour; set it with `badgeClassName` and `glyphClassName`. */
    active?: boolean;
    /** Shows a small cog indicator on the top-right corner when the mod uses non-default settings. */
    customized?: boolean;
    className?: string;
    badgeClassName?: string;
    glyphClassName?: string;
}

/** The osu! mod badge, drawn from the same assets as osu-web. */
const ModIcon = ({mod, active = true, customized = false, className, badgeClassName, glyphClassName}: ModIconProps) => {
    const {asset, color} = MODS[mod];

    return (
        <span aria-hidden="true" className={cn("relative block h-7 w-10", className)}>
            <span
                className={cn("absolute inset-0 transition-colors", !active && badgeClassName)}
                style={{...mask("mod-icon.dacd6669.svg"), backgroundColor: active ? color : undefined}}
            />
            <span
                className={cn("absolute inset-0 transition-colors", !active && glyphClassName)}
                style={{
                    ...mask(asset),
                    backgroundColor: active ? `color-mix(in srgb-linear, #000, ${color} 10%)` : undefined,
                }}
            />
            {active && customized && (
                <span className="absolute -right-1 -top-1 flex size-4 items-center justify-center rounded-full bg-tertiary-900 text-white shadow-sm ring-1 ring-white/25 dark:bg-tertiary-950">
                    <MdSettings className="size-3"/>
                </span>
            )}
        </span>
    );
};

export default ModIcon;
