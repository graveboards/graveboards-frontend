"use client";

const TORUS_FONT_DESCRIPTORS = [
    '300 16px "Torus"',
    '400 16px "Torus"',
    '700 16px "Torus"',
];

let torusFontsPromise: Promise<void> | null = null;

export const ensureTorusFontsLoaded = (): Promise<void> => {
    if (typeof document === "undefined" || !document.fonts) {
        return Promise.resolve();
    }

    if (!torusFontsPromise) {
        torusFontsPromise = Promise.all(
            TORUS_FONT_DESCRIPTORS.map((descriptor) => document.fonts.load(descriptor)),
        )
            .then(() => document.fonts.ready)
            .then(() => undefined)
            .catch(() => undefined);
    }

    return torusFontsPromise;
};
