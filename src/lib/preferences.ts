"use client";

import {useSyncExternalStore} from "react";

export const MIN_PLAYBACK_RATE = 0.5;
export const MAX_PLAYBACK_RATE = 2;
export const PLAYBACK_RATE_STEP = 0.05;
export const HT_PLAYBACK_RATE = 0.75;
export const DT_PLAYBACK_RATE = 1.5;
export const MAX_BACKGROUND_DIM = 0.9;
export const MAX_BACKGROUND_BLUR = 1;

export const normalizePlaybackRate = (rate: number) => Math.round(rate * 100) / 100;
export const formatPlaybackRate = (rate: number) => `${normalizePlaybackRate(rate)}×`;

export interface PlayerSize {
    width: number;
    height: number;
}

/** `size` is the docked player's thickness: its canvas height along the bottom edge, its width down the right one. */
export interface PlayerDock {
    edge: "bottom" | "right";
    size: number;
}

export interface Preferences {
    metadataLanguage: "romanised" | "original";
    dateStyle: "absolute" | "relative";
    listLayout: "page" | "grid" | "list";
    autoStart: boolean;
    loopPreview: boolean;
    /** Fetch the full song audio instead of only the short preview clip. Signed-in users only. */
    fullAudio: boolean;
    /** Whether to play the clip and sync once full audio is ready, or wait until full audio loads. */
    fullAudioMode: "sync" | "wait";
    playbackRate: number;
    autoplayCursor: boolean;
    cursorTrail: boolean;
    followPoints: boolean;
    approachCircles: boolean;
    hidden: boolean;
    difficultyMod: "none" | "easy" | "hardRock";
    backgroundDim: number;
    backgroundBlur: number;
    /** Docked player size chosen by the user; `null` keeps the default 4:3 layout. */
    playerSize: PlayerSize | null;
    /** Edge the player is docked to; the free size above is kept while it is docked. */
    playerDock: PlayerDock | null;
}

export const DEFAULT_PREFERENCES: Preferences = {
    metadataLanguage: "romanised",
    dateStyle: "absolute",
    listLayout: "page",
    autoStart: true,
    loopPreview: false,
    fullAudio: true,
    fullAudioMode: "sync",
    playbackRate: 1,
    autoplayCursor: false,
    cursorTrail: true,
    followPoints: true,
    approachCircles: true,
    hidden: false,
    difficultyMod: "none",
    backgroundDim: 0,
    backgroundBlur: 0,
    playerSize: null,
    playerDock: null,
};

const STORAGE_KEY = "graveboards-preferences";

const oneOf = (...options: readonly unknown[]) => (value: unknown) => options.includes(value);
const isBoolean = (value: unknown) => typeof value === "boolean";
const isPositive = (value: unknown) => typeof value === "number" && Number.isFinite(value) && value > 0;

const validators: Record<keyof Preferences, (value: unknown) => boolean> = {
    metadataLanguage: oneOf("romanised", "original"),
    dateStyle: oneOf("absolute", "relative"),
    listLayout: oneOf("page", "grid", "list"),
    autoStart: isBoolean,
    loopPreview: isBoolean,
    fullAudio: isBoolean,
    fullAudioMode: oneOf("sync", "wait"),
    playbackRate: (value) => (
        typeof value === "number"
        && Number.isFinite(value)
        && value >= MIN_PLAYBACK_RATE
        && value <= MAX_PLAYBACK_RATE
    ),
    autoplayCursor: isBoolean,
    cursorTrail: isBoolean,
    followPoints: isBoolean,
    approachCircles: isBoolean,
    hidden: isBoolean,
    difficultyMod: oneOf("none", "easy", "hardRock"),
    backgroundDim: (value) => typeof value === "number" && value >= 0 && value <= MAX_BACKGROUND_DIM,
    backgroundBlur: (value) => typeof value === "number" && value >= 0 && value <= MAX_BACKGROUND_BLUR,
    playerSize: (value) => value === null || (
        typeof value === "object"
        && isPositive((value as PlayerSize).width)
        && isPositive((value as PlayerSize).height)
    ),
    playerDock: (value) => value === null || (
        typeof value === "object"
        && oneOf("bottom", "right")((value as PlayerDock).edge)
        && isPositive((value as PlayerDock).size)
    ),
};

/** Stored values come from older versions or manual edits, so each one falls back on its own. */
const parsePreferences = (raw: string | null): Preferences => {
    let stored: Record<string, unknown> = {};

    try {
        stored = JSON.parse(raw ?? "{}") ?? {};
    } catch {}

    return Object.fromEntries(
        Object.entries(DEFAULT_PREFERENCES).map(([key, fallback]) => [
            key,
            validators[key as keyof Preferences](stored[key]) ? stored[key] : fallback,
        ]),
    ) as unknown as Preferences;
};

let snapshot: Preferences | null = null;
const listeners = new Set<() => void>();

const readPreferences = (): Preferences => {
    if (!snapshot) {
        let raw: string | null = null;
        try {
            raw = localStorage.getItem(STORAGE_KEY);
        } catch {}
        snapshot = parsePreferences(raw);
    }

    return snapshot;
};

const subscribe = (listener: () => void) => {
    const handleStorage = (event: StorageEvent) => {
        if (event.key === STORAGE_KEY || event.key === null) {
            snapshot = null;
            listener();
        }
    };

    listeners.add(listener);
    window.addEventListener("storage", handleStorage);

    return () => {
        listeners.delete(listener);
        window.removeEventListener("storage", handleStorage);
    };
};

const publish = (next: Preferences) => {
    snapshot = next;
    // Blocked storage keeps the choice for this page view only.
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {}
    listeners.forEach((listener) => listener());
};

export const updatePreferences = (patch: Partial<Preferences>) => publish({...readPreferences(), ...patch});

export const resetPreferences = () => publish(DEFAULT_PREFERENCES);

export const usePreferences = (): Preferences => useSyncExternalStore(
    subscribe,
    readPreferences,
    () => DEFAULT_PREFERENCES,
);
