import {filterGroups, type FilterGroup, type Operator} from "@/components/new/resource-controls/fields";
import {filterError, type FilterCondition} from "@/components/new/resource-controls/filter-state";
import type {SearchQueryScope} from "@/types/search";

/** Each filter is one `filter` parameter written as `path:operator:value`; the value may itself contain colons. */
const FILTER_PARAM = "filter";

const scopeEndpointKeys = {
    beatmapsets: "BeatmapsetListings",
    beatmaps: "BeatmapListings",
    queues: "Queues",
    requests: "Requests",
} as const satisfies Record<SearchQueryScope, keyof typeof filterGroups>;

export const isSearchScope = (value: string | null): value is SearchQueryScope => (
    value !== null && value in scopeEndpointKeys
);

const encodeFilter = ({path, operator, value}: FilterCondition) => `${path}:${operator}:${value}`;

/** A stable text form of a filter list, for telling whether the URL and the applied filters differ. */
export const serializeFilters = (conditions: readonly FilterCondition[]) => conditions.map(encodeFilter).join("\n");

/**
 * Reads the filters a search URL carries for a scope.
 * Returns `null` when the URL names no filters, and leaves out filters the scope does not offer.
 */
export const readSearchFilters = (params: URLSearchParams, scope: SearchQueryScope): FilterCondition[] | null => {
    const encoded = params.getAll(FILTER_PARAM);
    if (encoded.length === 0) return null;

    const groups: readonly FilterGroup[] = filterGroups[scopeEndpointKeys[scope]];
    const fields = groups.flatMap((group) => group.fields);

    return encoded.flatMap((entry) => {
        const [path, operator, ...rest] = entry.split(":");
        const condition: FilterCondition = {path, operator: operator as Operator, value: rest.join(":")};
        const field = fields.find((candidate) => candidate.path === path);

        // An invalid value, such as an unknown genre, would make the list fail to load, and stay saved for later visits.
        return field && rest.length > 0 && !filterError(field, condition) ? [condition] : [];
    });
};

interface SearchPathOptions {
    conditions?: readonly FilterCondition[];
    q?: string | null;
    scope: SearchQueryScope;
}

export const getSearchPath = ({conditions = [], q, scope}: SearchPathOptions) => {
    const params = new URLSearchParams();
    params.set("scope", scope);

    if (q) {
        params.set("q", q);
    }

    for (const condition of conditions) {
        params.append(FILTER_PARAM, encodeFilter(condition));
    }

    return `/search?${params.toString()}`;
};

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Links to beatmapsets that share one exact metadata value with the page the reader is on. */
export const beatmapsetSearchPaths = {
    artist: (artist: string) => getSearchPath({scope: "beatmapsets", conditions: [{path: "artist", operator: "eq", value: artist}]}),
    genre: (genreId: number) => getSearchPath({scope: "beatmapsets", conditions: [{path: "genre_id", operator: "eq", value: String(genreId)}]}),
    language: (languageId: number) => getSearchPath({scope: "beatmapsets", conditions: [{path: "language_id", operator: "eq", value: String(languageId)}]}),
    source: (source: string) => getSearchPath({scope: "beatmapsets", conditions: [{path: "source", operator: "eq", value: source}]}),
    // Tags are one space-separated string, so a tag must match a whole word of it.
    tag: (tag: string) => getSearchPath({scope: "beatmapsets", conditions: [{path: "tags", operator: "regex", value: `(^| )${escapeRegex(tag)}( |$)`}]}),
    title: (title: string) => getSearchPath({scope: "beatmapsets", conditions: [{path: "title", operator: "eq", value: title}]}),
};
