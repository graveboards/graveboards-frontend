"use client";

import {useMemo} from "react";
import {usePreferences, type Preferences} from "@/lib/preferences";

interface Titled {
    title: string;
    title_unicode?: string;
}

interface Performed {
    artist: string;
    artist_unicode?: string;
}

const absoluteDate = new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
});

const relativeDate = new Intl.RelativeTimeFormat("en", {numeric: "auto"});

const RELATIVE_UNITS: Array<[Intl.RelativeTimeFormatUnit, number]> = [
    ["year", 365 * 24 * 60 * 60 * 1000],
    ["month", 30 * 24 * 60 * 60 * 1000],
    ["day", 24 * 60 * 60 * 1000],
    ["hour", 60 * 60 * 1000],
    ["minute", 60 * 1000],
];

const formatRelative = (date: Date) => {
    const elapsed = date.getTime() - Date.now();
    const unit = RELATIVE_UNITS.find(([, size]) => Math.abs(elapsed) >= size);

    return unit
        ? relativeDate.format(Math.trunc(elapsed / unit[1]), unit[0])
        : "just now";
};

export const createMetadataFormat = (
    {metadataLanguage, dateStyle}: Pick<Preferences, "metadataLanguage" | "dateStyle">,
) => {
    const original = metadataLanguage === "original";

    return {
        title: (item: Titled) => (original && item.title_unicode) || item.title,
        artist: (item: Performed) => (original && item.artist_unicode) || item.artist,
        /** Returns `null` for missing or unparsable dates. */
        date: (value: string | null | undefined) => {
            const date = value ? new Date(value) : null;

            if (!date || !Number.isFinite(date.getTime())) {
                return null;
            }

            return dateStyle === "relative" ? formatRelative(date) : absoluteDate.format(date);
        },
    };
};

export const useMetadataFormat = () => {
    const {metadataLanguage, dateStyle} = usePreferences();

    return useMemo(
        () => createMetadataFormat({metadataLanguage, dateStyle}),
        [dateStyle, metadataLanguage],
    );
};
