import type {EndpointKey} from "@/types/endpoints";

/** The selected grouping's ID. Each list owns its grouping selection. */
export type ResourceGrouping = string | null;

export type GroupingOption = {
    /** Matches the backend's `group_by` values; see its docs/resource-grouping.md. */
    id: string;
    label: string;
    /** A grouping is pointless when the list's fixed scope already pins this filter to one value. */
    fixedBy?: string;
};

const beatmapsetGroupings: readonly GroupingOption[] = [
    {id: "status", label: "Beatmapset status"},
    {id: "mapper", label: "Host"},
    {id: "artist", label: "Artist"},
    {id: "updated", label: "Last updated"},
    {id: "modes", label: "Game modes"},
    {id: "source", label: "Source"},
    {id: "genre", label: "Genre"},
    {id: "language", label: "Language"},
];

const beatmapGroupings: readonly GroupingOption[] = [
    {id: "mode", label: "Game mode"},
    {id: "stars", label: "Star rating"},
    {id: "beatmapset", label: "Beatmapset"},
    {id: "status", label: "Beatmap status"},
    {id: "length", label: "Length"},
    {id: "artist", label: "Artist"},
    {id: "keys", label: "Key count (mania)"},
];

const fixedByOwnId = (options: readonly GroupingOption[], paths: Record<string, string> = {}) =>
    options.map(option => ({...option, fixedBy: paths[option.id] ?? option.id}));

const groupings: Record<EndpointKey, readonly GroupingOption[]> = {
    Requests: [
        {id: "status", label: "Request status", fixedBy: "status"},
        {id: "age", label: "Request age"},
        {id: "requester", label: "Requester", fixedBy: "user_id"},
        {id: "queue", label: "Queue", fixedBy: "queue_id"},
        {id: "beatmapset-status", label: "Beatmapset status"},
        {id: "mapper", label: "Host"},
        {id: "artist", label: "Artist"},
    ],
    Beatmapsets: beatmapsetGroupings,
    BeatmapsetListings: fixedByOwnId(beatmapsetGroupings, {mapper: "user_id"}),
    Beatmaps: beatmapGroupings,
    BeatmapListings: fixedByOwnId(beatmapGroupings, {beatmapset: "beatmapset_id"}),
    Queues: [
        {id: "open", label: "Open / Closed", fixedBy: "is_open"},
        {id: "owner", label: "Owner", fixedBy: "user_id"},
        {id: "visibility", label: "Visibility", fixedBy: "visibility"},
    ],
    Users: [
        {id: "country", label: "Country", fixedBy: "profile.country_code"},
        {id: "mode", label: "Preferred game mode", fixedBy: "profile.playmode"},
    ],
};

function hasFixedFilter(scope: unknown, path: string): boolean {
    let value = scope;
    for (const key of path.split(".")) {
        if (!value || typeof value !== "object") return false;
        value = (value as Record<string, unknown>)[key];
    }
    if (value == null) return false;
    if (typeof value !== "object") return true;
    const condition = value as {eq?: unknown; in?: unknown};
    return condition.eq !== undefined || (Array.isArray(condition.in) && condition.in.length === 1);
}

/** Availability follows the list's fixed scope, never the values that happen to be on one page. */
export function getGroupingOptions(endpointKey: EndpointKey, scope?: object): readonly GroupingOption[] {
    return groupings[endpointKey].filter(option => !option.fixedBy || !hasFixedFilter(scope, option.fixedBy));
}

export function resolveGrouping(options: readonly GroupingOption[], selected: ResourceGrouping): GroupingOption | undefined {
    return options.find(option => option.id === selected);
}
