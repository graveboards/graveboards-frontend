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

export type RuleCategory = "requesters" | "difficulty" | "song" | "lookups" | "combined";

export const RULE_CATEGORY_LABELS: Record<RuleCategory, string> = {
    requesters: "Requesters",
    difficulty: "Difficulty",
    song: "Song and map",
    lookups: "Lookups",
    combined: "Combined",
};

interface RuleCatalogEntry {
    label: string;
    category: RuleCategory;
    icon: IconType;
}

export const RULE_CATALOG: Record<RuleType, RuleCatalogEntry> = {
    rate_limit: {label: "Request limit", category: "requesters", icon: MdRepeat},
    cooldown: {label: "Cooldown", category: "requesters", icon: MdHourglassEmpty},
    blacklist: {label: "Blocked users", category: "requesters", icon: MdBlock},
    beatmap_star_rating: {label: "Star rating", category: "difficulty", icon: MdStar},
    beatmap_ar_range: {label: "AR", category: "difficulty", icon: MdTune},
    beatmap_od_range: {label: "OD", category: "difficulty", icon: MdTune},
    beatmap_hp_range: {label: "HP", category: "difficulty", icon: MdTune},
    beatmap_cs_range: {label: "CS", category: "difficulty", icon: MdTune},
    beatmap_bpm: {label: "BPM", category: "difficulty", icon: MdSpeed},
    beatmap_difficulty_count: {label: "Difficulty count", category: "difficulty", icon: MdFormatListNumbered},
    beatmap_duration: {label: "Length", category: "song", icon: MdTimer},
    beatmap_length: {label: "Length (drain and total)", category: "song", icon: MdTimer},
    beatmap_drain_range: {label: "Drain time", category: "song", icon: MdTimer},
    beatmap_mode: {label: "Game mode", category: "song", icon: MdSportsEsports},
    beatmap_genre: {label: "Genre", category: "song", icon: MdCategory},
    beatmap_language: {label: "Language", category: "song", icon: MdLanguage},
    beatmap_tags: {label: "Tags", category: "song", icon: MdSell},
    beatmap_storyboard: {label: "Storyboard", category: "song", icon: MdMovie},
    beatmap_video: {label: "Video", category: "song", icon: MdVideocam},
    never_ranked: {label: "Never ranked", category: "lookups", icon: MdMusicNote},
    unique_artist_title: {label: "One per song", category: "lookups", icon: MdMusicNote},
    composite: {label: "Combined rule", category: "combined", icon: MdAccountTree},
};

export const MODE_LABELS: Record<string, string> = {
    osu: "osu!",
    taiko: "taiko",
    fruits: "catch",
    mania: "mania",
};

export const GENRE_OPTIONS = Object.values(GenreInt)
    .filter((value): value is GenreInt => typeof value === "number" && value > GenreInt.Unspecified)
    .map(value => ({value, label: Genre[GenreInt[value] as keyof typeof Genre] as string}));

export const LANGUAGE_OPTIONS = Object.values(LanguageInt)
    .filter((value): value is LanguageInt => typeof value === "number" && value > LanguageInt.Unspecified)
    .map(value => ({value, label: Language[LanguageInt[value] as keyof typeof Language] as string}));

const num = (value: unknown): number | undefined => (
    typeof value === "number" && Number.isFinite(value) ? value : undefined
);
const list = <T, >(value: unknown): T[] => Array.isArray(value) ? value as T[] : [];
const trim = (value: number) => String(Math.round(value * 100) / 100);
const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

export const formatLength = (seconds: number) => {
    const whole = Math.max(0, Math.round(seconds));

    return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
};

export const formatWait = (seconds: number) => {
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

const rangeChip = (min: number | undefined, max: number | undefined, format: Formatter = trim) => {
    if (min !== undefined && max !== undefined) return `${format(min)}–${format(max)}`;
    if (min !== undefined) return `≥ ${format(min)}`;
    if (max !== undefined) return `≤ ${format(max)}`;

    return "any";
};

/** Which difficulties a bound is about, as the start of a sentence. */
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
    /** A full sentence for requesters. */
    sentence: string;
    /** A few characters for chips and one-line summaries. */
    chip: string;
}

const statRange = (config: RuleConfig, name: string) => {
    const min = num(config.min);
    const max = num(config.max);
    const scope = SCOPE_WORDS[String(config.logic ?? "any")] ?? SCOPE_WORDS.any;

    return {
        sentence: `${scope} with ${name} ${rangeWords(min, max)}`,
        chip: `${name} ${rangeChip(min, max)}`,
    };
};

const describeConfig = (type: RuleType, config: RuleConfig): Pick<RuleDescription, "sentence" | "chip"> => {
    switch (type) {
        case "rate_limit": {
            const count = num(config.max_requests) ?? 1;
            const period = String(config.period ?? "week");
            const named = ["day", "week", "month", "year"].includes(period);

            return {
                sentence: named
                    ? `${plural(count, "request")} per person each ${period}`
                    : `${plural(count, "request")} per person every ${formatWait(Number(period))}`,
                chip: named ? `${count} / ${period}` : `${count} / ${formatWait(Number(period))}`,
            };
        }
        case "cooldown": {
            const wait = formatWait(num(config.cooldown_seconds) ?? 0);

            return {sentence: `Wait ${wait} between your requests`, chip: `${wait} wait`};
        }
        case "blacklist": {
            const count = list(config.target).length;

            return {sentence: `Blocked: ${plural(count, "user")}`, chip: `${count} blocked`};
        }
        case "beatmap_star_rating": {
            const min = num(config.min);
            const max = num(config.max);
            const scope = SCOPE_WORDS[String(config.logic ?? "any")] ?? SCOPE_WORDS.any;

            return {
                sentence: `${scope} ${rangeWords(min, max)} stars`,
                chip: `★ ${rangeChip(min, max)}`,
            };
        }
        case "beatmap_ar_range":
            return statRange(config, "AR");
        case "beatmap_od_range":
            return statRange(config, "OD");
        case "beatmap_hp_range":
            return statRange(config, "HP");
        case "beatmap_cs_range":
            return statRange(config, "CS");
        case "beatmap_drain_range": {
            const min = num(config.min);
            const max = num(config.max);
            const scope = SCOPE_WORDS[String(config.logic ?? "any")] ?? SCOPE_WORDS.any;

            return {
                sentence: `${scope} with a drain time ${rangeWords(min, max, formatLength)}`,
                chip: `Drain ${rangeChip(min, max, formatLength)}`,
            };
        }
        case "beatmap_bpm": {
            const min = num(config.min_bpm);
            const max = num(config.max_bpm);

            return {sentence: `BPM ${rangeWords(min, max)}`, chip: `${rangeChip(min, max)} BPM`};
        }
        case "beatmap_duration": {
            const min = num(config.min_seconds);
            const max = num(config.max_seconds);
            const scope = {max: "", min: " (shortest difficulty)", all: " (every difficulty)"}[String(config.logic ?? "max")] ?? "";
            const words = min !== undefined && max !== undefined
                ? `Between ${formatLength(min)} and ${formatLength(max)} long`
                : min !== undefined ? `At least ${formatLength(min)} long` : `No longer than ${formatLength(max ?? 0)}`;

            return {sentence: `${words}${scope}`, chip: rangeChip(min, max, formatLength)};
        }
        case "beatmap_length": {
            const parts = [
                [num(config.min_hit_length), num(config.max_hit_length), "drain time"] as const,
                [num(config.min_total_length), num(config.max_total_length), "total length"] as const,
            ].filter(([min, max]) => min !== undefined || max !== undefined);
            const scope = SCOPE_WORDS[String(config.logic ?? "any")] ?? SCOPE_WORDS.any;

            return {
                sentence: `${scope} with ${parts.map(([min, max, name]) => `${name} ${rangeWords(min, max, formatLength)}`).join(" and ")}`,
                chip: parts.length ? rangeChip(parts[0][0], parts[0][1], formatLength) : "Length",
            };
        }
        case "beatmap_mode": {
            const modes = list<string>(config.allowed_modes).map(mode => MODE_LABELS[mode] ?? mode);

            return {
                sentence: modes.length === 1 ? `${modes[0]} only` : `Game modes: ${modes.join(", ")}`,
                chip: modes.join(" · "),
            };
        }
        case "beatmap_genre": {
            const names = list<number>(config.genre_ids)
                .map(id => GENRE_OPTIONS.find(option => option.value === id)?.label ?? `#${id}`);

            return {sentence: `Genre: ${names.join(", ")}`, chip: names.length === 1 ? names[0] : plural(names.length, "genre")};
        }
        case "beatmap_language": {
            const names = list<number>(config.language_ids)
                .map(id => LANGUAGE_OPTIONS.find(option => option.value === id)?.label ?? `#${id}`);

            return {sentence: `Language: ${names.join(", ")}`, chip: names.length === 1 ? names[0] : plural(names.length, "language")};
        }
        case "beatmap_difficulty_count": {
            const min = num(config.min);
            const max = num(config.max);
            const words = rangeWords(min, max);

            return {
                sentence: `${words[0].toUpperCase()}${words.slice(1)} difficulties in the set`,
                chip: `${rangeChip(min, max)} diffs`,
            };
        }
        case "beatmap_storyboard":
            return config.allowed === false
                ? {sentence: "No storyboard", chip: "No storyboard"}
                : {sentence: "Storyboards are allowed", chip: "Storyboard ok"};
        case "beatmap_video":
            return config.allowed === false
                ? {sentence: "No video", chip: "No video"}
                : {sentence: "Videos are allowed", chip: "Video ok"};
        case "beatmap_tags": {
            const count = list(config.tag_ids).length;

            return {
                sentence: `Has ${config.logic === "all" ? "all" : "one"} of ${plural(count, "chosen tag")}`,
                chip: plural(count, "tag"),
            };
        }
        case "never_ranked":
            return {sentence: "The song has never been ranked", chip: "Never ranked"};
        case "unique_artist_title":
            return {sentence: "One request per song in this queue", chip: "One per song"};
        case "composite": {
            const children = list<NestedRule>(config.rules).map(child => describeConfig(child.type, child.config ?? {}).sentence);
            const lead = {and: "All of", or: "Any of", not: "None of"}[String(config.operator)] ?? "All of";

            return {sentence: `${lead}: ${children.join("; ")}`, chip: "Combined"};
        }
    }
};

export const describeRule = (rule: NestedRule): RuleDescription => ({
    icon: RULE_CATALOG[rule.type]?.icon ?? MdTune,
    label: RULE_CATALOG[rule.type]?.label ?? rule.type,
    ...describeConfig(rule.type, rule.config ?? {}),
});

/** Sensible starting settings when a rule of this type is added. */
export const defaultRuleConfig = (type: RuleType): RuleConfig => {
    switch (type) {
        case "rate_limit":
            return {max_requests: 1, period: "week", scope: "user"};
        case "cooldown":
            return {cooldown_seconds: 86_400, scope: "user"};
        case "blacklist":
            return {scope: "user", target: []};
        case "beatmap_star_rating":
            return {min: 4, max: 6, logic: "any"};
        case "beatmap_ar_range":
        case "beatmap_od_range":
            return {min: 8, logic: "any"};
        case "beatmap_hp_range":
        case "beatmap_cs_range":
            return {max: 6, logic: "any"};
        case "beatmap_drain_range":
            return {max: 300, logic: "any"};
        case "beatmap_bpm":
            return {min_bpm: 120, max_bpm: 220, logic: "any"};
        case "beatmap_duration":
            return {max_seconds: 300, logic: "max"};
        case "beatmap_length":
            return {max_total_length: 300, logic: "any"};
        case "beatmap_mode":
            return {allowed_modes: ["osu"]};
        case "beatmap_genre":
            return {genre_ids: [GenreInt.Electronic]};
        case "beatmap_language":
            return {language_ids: [LanguageInt.Japanese]};
        case "beatmap_difficulty_count":
            return {min: 1, max: 8};
        case "beatmap_storyboard":
        case "beatmap_video":
            return {allowed: false};
        case "beatmap_tags":
            return {tag_ids: [], logic: "any"};
        case "never_ranked":
            return {ruleset: "osu", normalize_versions: true};
        case "unique_artist_title":
            return {normalize_versions: true};
        case "composite":
            return {operator: "or", rules: []};
    }
};

/** Rule refusals arrive as "[beatmap_star_rating] No beatmap has…"; the tag is for developers. */
export const cleanBlockDetail = (detail: string) => detail.replace(/^\d{3}:\s*/, "").replace(/^\[[a-z_]+]\s*/, "");
