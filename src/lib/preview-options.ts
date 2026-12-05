import type {Preferences} from "@/lib/preferences";

// osu! legacy mod bits.
const EASY = 1 << 1;
const HIDDEN = 1 << 3;
const HARD_ROCK = 1 << 4;

export const getModBits = (hidden: boolean, difficultyMod: Preferences["difficultyMod"]) => (
    (hidden ? HIDDEN : 0)
    | (difficultyMod === "easy" ? EASY : 0)
    | (difficultyMod === "hardRock" ? HARD_ROCK : 0)
);

/** Returns `undefined` when the default skin already shows everything asked for. */
export const getSkinComponentOverrides = (followPoints: boolean, approachCircles: boolean) => (
    followPoints && approachCircles
        ? undefined
        : {
            ...(!followPoints && {followPoint: null}),
            ...(!approachCircles && {approachCircle: null}),
        }
);
