import type {BeatmapsetSnapshot} from "@/types/beatmapset";

export const RULE_TYPES = [
    "rate_limit",
    "cooldown",
    "blacklist",
    "beatmap_star_rating",
    "beatmap_ar_range",
    "beatmap_od_range",
    "beatmap_hp_range",
    "beatmap_cs_range",
    "beatmap_drain_range",
    "beatmap_bpm",
    "beatmap_duration",
    "beatmap_length",
    "beatmap_mode",
    "beatmap_genre",
    "beatmap_language",
    "beatmap_difficulty_count",
    "beatmap_storyboard",
    "beatmap_video",
    "beatmap_tags",
    "never_ranked",
    "unique_artist_title",
    "composite",
] as const;

export type RuleType = typeof RULE_TYPES[number];

export type RuleConfig = Record<string, unknown>;

export interface NestedRule {
    type: RuleType;
    config?: RuleConfig;
}

export interface QueueRule {
    id: number;
    queue_id: number;
    type: RuleType;
    config: RuleConfig;
    is_active: boolean;
    is_public: boolean;
    version?: string;
}

export interface BeatmapsetPreview extends BeatmapsetSnapshot {
    is_archived: boolean;
}

export type PreflightRuleStatus = "pass" | "fail" | "deferred";

export interface RequestCheckRuleResult {
    rule_id: number;
    type: string;
    status: PreflightRuleStatus;
    message?: string | null;
}

export interface RequestCheckQueueResult {
    queue_id: number;
    eligible: boolean;
    reason?: string | null;
    rules: RequestCheckRuleResult[];
}

export interface RequestCheckResponse {
    beatmapset: BeatmapsetPreview;
    beatmapset_eligible: boolean;
    beatmapset_reason?: string | null;
    queues: RequestCheckQueueResult[];
}
