"use client";

import {useCallback, useEffect, useMemo, useState} from "react";
import {Language} from "@/types/beatmapset";

type Hyphenate = (text: string) => string;
type PatternKey = "de" | "el" | "en" | "es" | "fr" | "it" | "pl" | "ru" | "sv";

type HyphenModule = {default?: {hyphenateSync: Hyphenate}; hyphenateSync?: Hyphenate};

// Each language is a separate chunk, loaded only when a long tag needs it.
const patternLoaders: Record<PatternKey, () => Promise<HyphenModule>> = {
    de: () => import("hyphen/de"),
    el: () => import("hyphen/el-monoton"),
    en: () => import("hyphen/en-us"),
    es: () => import("hyphen/es"),
    fr: () => import("hyphen/fr"),
    it: () => import("hyphen/it"),
    pl: () => import("hyphen/pl"),
    ru: () => import("hyphen/ru"),
    sv: () => import("hyphen/sv"),
};

// Latin-script tags follow the beatmapset's language where patterns exist for it; English covers names and romaji.
const latinPatternsByLanguage: Partial<Record<string, PatternKey>> = {
    [Language.French]: "fr",
    [Language.German]: "de",
    [Language.Italian]: "it",
    [Language.Polish]: "pl",
    [Language.Spanish]: "es",
    [Language.Swedish]: "sv",
};

// Shorter tags always fit on a line of their own, so they never break and are left untouched.
const MIN_BREAKABLE_TAG_LENGTH = 20;

const loadedHyphenators = new Map<PatternKey, Promise<Hyphenate | null>>();

const loadHyphenator = (key: PatternKey) => {
    let hyphenator = loadedHyphenators.get(key);
    if (!hyphenator) {
        hyphenator = patternLoaders[key]()
            // The package is CommonJS, so bundlers may expose its functions on `default`.
            .then((module): Hyphenate | null => module.hyphenateSync ?? module.default?.hyphenateSync ?? null)
            .catch(() => null);
        loadedHyphenators.set(key, hyphenator);
    }
    return hyphenator;
};

const getPatternKeys = (tag: string, language?: string): PatternKey[] => {
    const keys: PatternKey[] = [];
    if (/\p{Script=Latin}/u.test(tag)) keys.push(latinPatternsByLanguage[language ?? ""] ?? "en");
    if (/\p{Script=Cyrillic}/u.test(tag)) keys.push("ru");
    if (/\p{Script=Greek}/u.test(tag)) keys.push("el");
    return keys;
};

/**
 * Returns a function that marks where a tag too long for a whole line may break between syllables,
 * using the hyphenation patterns of its script. Other scripts, such as Chinese, Japanese, Korean and Thai,
 * break without a hyphen. Until the patterns load, or if they fail to, tags are returned unchanged.
 */
export const useTagHyphenation = (tags: readonly string[], language?: string) => {
    const neededKeys = useMemo(() => [...new Set(
        tags
            .filter((tag) => tag.length >= MIN_BREAKABLE_TAG_LENGTH)
            .flatMap((tag) => getPatternKeys(tag, language)),
    )].sort(), [language, tags]);
    const neededKeysId = neededKeys.join(",");
    const [hyphenators, setHyphenators] = useState<Partial<Record<PatternKey, Hyphenate>>>({});

    useEffect(() => {
        if (neededKeys.length === 0) return;

        let cancelled = false;
        void Promise.all(neededKeys.map(async (key) => [key, await loadHyphenator(key)] as const)).then((loaded) => {
            if (cancelled) return;
            setHyphenators(Object.fromEntries(loaded.filter(([, hyphenate]) => hyphenate)));
        });

        return () => {
            cancelled = true;
        };
        // The keys are compared by value, so equal lists do not reload.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [neededKeysId]);

    return useCallback((tag: string) => {
        if (tag.length < MIN_BREAKABLE_TAG_LENGTH) return tag;

        return getPatternKeys(tag, language).reduce(
            (text, key) => hyphenators[key]?.(text) ?? text,
            tag,
        );
    }, [hyphenators, language]);
};
