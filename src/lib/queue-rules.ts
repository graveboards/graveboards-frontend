import type {IconType} from "react-icons";
import {
    MdAccountTree,
    MdBlock,
    MdCategory,
    MdFormatListNumbered,
    MdHourglassEmpty,
    MdLanguage,
    MdMovie,
    MdMusicNote,
    MdRepeat,
    MdSell,
    MdSpeed,
    MdSportsEsports,
    MdStar,
    MdTimer,
    MdTune,
    MdVideocam,
} from "react-icons/md";
import type {NestedRule, RuleConfig, RuleType} from "@/types/rule";
import {Genre, GenreInt, Language, LanguageInt} from "@/types/beatmapset";

/** The main queue: it only hands out leaderboards, nobody mods maps there. Created first, so always 1. */
export const LEADERBOARD_QUEUE_ID = 1;

const RULE_ICONS: Record<RuleType, {label: string; icon: IconType}> = {
    rate_limit: {label: "Request limit", icon: MdRepeat},
    cooldown: {label: "Cooldown", icon: MdHourglassEmpty},
    blacklist: {label: "Blocked users", icon: MdBlock},
    beatmap_star_rating: {label: "Star rating", icon: MdStar},
    beatmap_ar_range: {label: "AR", icon: MdTune},
    beatmap_od_range: {label: "OD", icon: MdTune},
    beatmap_hp_range: {label: "HP", icon: MdTune},
    beatmap_cs_range: {label: "CS", icon: MdTune},
    beatmap_bpm: {label: "BPM", icon: MdSpeed},
    beatmap_difficulty_count: {label: "Difficulty count", icon: MdFormatListNumbered},
    beatmap_duration: {label: "Length", icon: MdTimer},
    beatmap_length: {label: "Length (drain and total)", icon: MdTimer},
    beatmap_drain_range: {label: "Drain time", icon: MdTimer},
    beatmap_mode: {label: "Game mode", icon: MdSportsEsports},
    beatmap_genre: {label: "Genre", icon: MdCategory},
    beatmap_language: {label: "Language", icon: MdLanguage},
    beatmap_tags: {label: "Tags", icon: MdSell},
    beatmap_storyboard: {label: "Storyboard", icon: MdMovie},
    beatmap_video: {label: "Video", icon: MdVideocam},
    never_ranked: {label: "Never ranked", icon: MdMusicNote},
    unique_artist_title: {label: "One per song", icon: MdMusicNote},
    composite: {label: "Combined rule", icon: MdAccountTree},
};

const MODE_LABELS: Record<string, string> = {
    osu: "osu!",
    taiko: "taiko",
    fruits: "catch",
    mania: "mania",
};

const GENRE_OPTIONS = Object.values(GenreInt)
    .filter((value): value is GenreInt => typeof value === "number" && value > GenreInt.Unspecified)
    .map(value => ({value, label: Genre[GenreInt[value] as keyof typeof Genre] as string}));

const LANGUAGE_OPTIONS = Object.values(LanguageInt)
    .filter((value): value is LanguageInt => typeof value === "number" && value > LanguageInt.Unspecified)
    .map(value => ({value, label: Language[LanguageInt[value] as keyof typeof Language] as string}));

const num = (value: unknown): number | undefined => (
    typeof value === "number" && Number.isFinite(value) ? value : undefined
);
const list = <T, >(value: unknown): T[] => Array.isArray(value) ? value as T[] : [];
const trim = (value: number) => String(Math.round(value * 100) / 100);
const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

const formatLength = (seconds: number) => {
    const whole = Math.max(0, Math.round(seconds));

    return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
};

const formatWait = (seconds: number) => {
    if (seconds % 86_400 === 0) return plural(seconds / 86_400, "day");
    if (seconds % 3_600 === 0) return plural(seconds / 3_600, "hour");
    if (seconds % 60 === 0) return plural(seconds / 60, "minute");

    return plural(seconds, "second");
};

type Formatter = (value: number) => string;

const rangeWords = (min: number | undefined, max: number | undefined, format: Formatter = trim) => {
    if (min !== undefined && max !== undefined) return `between ${format(min)} and ${format(max)}`;
    if (min !== undefined) return `at least ${format(min)}`;
    if (max !== undefined) return `at most ${format(max)}`;

    return "any";
};

const SCOPE_WORDS: Record<string, string> = {
    any: "At least one difficulty",
    all: "Every difficulty",
    max: "The hardest difficulty",
    min: "The easiest difficulty",
    avg: "On average, difficulties",
};

export interface RuleDescription {
    icon: IconType;
    label: string;
    sentence: string;
}

const statSentence = (config: RuleConfig, name: string) => {
    const min = num(config.min);
    const max = num(config.max);
    const scope = SCOPE_WORDS[String(config.logic ?? "any")] ?? SCOPE_WORDS.any;

    return `${scope} with ${name} ${rangeWords(min, max)}`;
};

const describeSentence = (type: RuleType, config: RuleConfig): string => {
    switch (type) {
        case "rate_limit": {
            const count = num(config.max_requests) ?? 1;
            const period = String(config.period ?? "week");
            const named = ["day", "week", "month", "year"].includes(period);

            return named
                ? `${plural(count, "request")} per person each ${period}`
                : `${plural(count, "request")} per person every ${formatWait(Number(period))}`;
        }
        case "cooldown":
            return `Wait ${formatWait(num(config.cooldown_seconds) ?? 0)} between your requests`;
        case "blacklist":
            return `Blocked: ${plural(list(config.target).length, "user")}`;
        case "beatmap_star_rating": {
            const scope = SCOPE_WORDS[String(config.logic ?? "any")] ?? SCOPE_WORDS.any;

            return `${scope} ${rangeWords(num(config.min), num(config.max))} stars`;
        }
        case "beatmap_ar_range":
            return statSentence(config, "AR");
        case "beatmap_od_range":
            return statSentence(config, "OD");
        case "beatmap_hp_range":
            return statSentence(config, "HP");
        case "beatmap_cs_range":
            return statSentence(config, "CS");
        case "beatmap_drain_range": {
            const scope = SCOPE_WORDS[String(config.logic ?? "any")] ?? SCOPE_WORDS.any;

            return `${scope} with a drain time ${rangeWords(num(config.min), num(config.max), formatLength)}`;
        }
        case "beatmap_bpm":
            return `BPM ${rangeWords(num(config.min_bpm), num(config.max_bpm))}`;
        case "beatmap_duration": {
            const min = num(config.min_seconds);
            const max = num(config.max_seconds);
            const scope = {max: "", min: " (shortest difficulty)", all: " (every difficulty)"}[String(config.logic ?? "max")] ?? "";
            const words = min !== undefined && max !== undefined
                ? `Between ${formatLength(min)} and ${formatLength(max)} long`
                : min !== undefined ? `At least ${formatLength(min)} long` : `No longer than ${formatLength(max ?? 0)}`;

            return `${words}${scope}`;
        }
        case "beatmap_length": {
            const parts = [
                [num(config.min_hit_length), num(config.max_hit_length), "drain time"] as const,
                [num(config.min_total_length), num(config.max_total_length), "total length"] as const,
            ].filter(([min, max]) => min !== undefined || max !== undefined);
            const scope = SCOPE_WORDS[String(config.logic ?? "any")] ?? SCOPE_WORDS.any;

            return `${scope} with ${parts.map(([min, max, name]) => `${name} ${rangeWords(min, max, formatLength)}`).join(" and ")}`;
        }
        case "beatmap_mode": {
            const modes = list<string>(config.allowed_modes).map(mode => MODE_LABELS[mode] ?? mode);

            return modes.length === 1 ? `${modes[0]} only` : `Game modes: ${modes.join(", ")}`;
        }
        case "beatmap_genre": {
            const names = list<number>(config.genre_ids)
                .map(id => GENRE_OPTIONS.find(option => option.value === id)?.label ?? `#${id}`);

            return `Genre: ${names.join(", ")}`;
        }
        case "beatmap_language": {
            const names = list<number>(config.language_ids)
                .map(id => LANGUAGE_OPTIONS.find(option => option.value === id)?.label ?? `#${id}`);

            return `Language: ${names.join(", ")}`;
        }
        case "beatmap_difficulty_count": {
            const words = rangeWords(num(config.min), num(config.max));

            return `${words[0].toUpperCase()}${words.slice(1)} difficulties in the set`;
        }
        case "beatmap_storyboard":
            return config.allowed === false ? "No storyboard" : "Storyboards are allowed";
        case "beatmap_video":
            return config.allowed === false ? "No video" : "Videos are allowed";
        case "beatmap_tags": {
            const count = list(config.tag_ids).length;

            return `Has ${config.logic === "all" ? "all" : "one"} of ${plural(count, "chosen tag")}`;
        }
        case "never_ranked":
            return "The song has never been ranked";
        case "unique_artist_title":
            return "One request per song in this queue";
        case "composite": {
            const children = list<NestedRule>(config.rules).map(child => describeSentence(child.type, child.config ?? {}));
            const lead = {and: "All of", or: "Any of", not: "None of"}[String(config.operator)] ?? "All of";

            return `${lead}: ${children.join("; ")}`;
        }
    }
};

export const describeRule = (rule: NestedRule): RuleDescription => ({
    icon: RULE_ICONS[rule.type]?.icon ?? MdTune,
    label: RULE_ICONS[rule.type]?.label ?? rule.type,
    sentence: describeSentence(rule.type, rule.config ?? {}),
});

export const cleanBlockDetail = (detail: string) => (
    detail.replace(/^\d{3}:\s*/, "").replace(/^\[[a-z_]+]\s*/, "")
);
