// Builds the API URLs for paged resource lists. Kept free of SWR so server components can use it too.

import qs from "qs";
import type {EndpointDefinition, EndpointKey, EndpointSpecification} from "@/types/endpoints";

type PlainObject = Record<string, unknown>;

const DEFAULT_PAGE_SIZE = 10;
const MAX_PAGE_SIZE = 100;

const isPlainObject = (value: unknown): value is PlainObject => (
    typeof value === "object" && value !== null && !Array.isArray(value)
);

function deepMerge<T>(base?: T, override?: T): T | undefined {
    if (base == null) return override;
    if (override == null) return base;

    if (!isPlainObject(base) || !isPlainObject(override)) return override;

    const baseObject = base as PlainObject;
    const out: PlainObject = {...baseObject};
    for (const [key, value] of Object.entries(override)) {
        const baseValue = baseObject[key];
        out[key] = isPlainObject(value) && isPlainObject(baseValue)
            ? deepMerge(baseValue, value)
            : value;
    }

    return out as T;
}

export type InfiniteParams<K extends EndpointKey> = {
    limit?: number;
    offset?: number;
    search?: string;
    sorting?: EndpointSpecification[K]["sorting"];
    filters?: EndpointSpecification[K]["filters"];
    include?: EndpointSpecification[K]["include"];
}

const normalizePageSize = (value: number | undefined, fallback: number): number => (
    Number.isFinite(value)
        ? Math.min(MAX_PAGE_SIZE, Math.max(1, Math.floor(value as number)))
        : fallback
);

const normalizeOffset = (value: number | undefined, fallback: number): number => (
    Number.isFinite(value)
        ? Math.max(0, Math.floor(value as number))
        : fallback
);

export type ResolvedInfiniteParams<K extends EndpointKey> = {
    limit: number;
    baseOffset: number;
    search?: string;
    sorting?: EndpointSpecification[K]["sorting"];
    filters?: EndpointSpecification[K]["filters"];
    include?: EndpointSpecification[K]["include"];
};

export function resolveInfiniteParams<K extends EndpointKey>(
    endpoint: EndpointDefinition<K>,
    params: InfiniteParams<K>,
    defaults?: InfiniteParams<K>,
): ResolvedInfiniteParams<K> {
    const effectiveDefaults = deepMerge(endpoint.defaults, defaults) ?? {};
    const defaultLimit = normalizePageSize(effectiveDefaults.limit, DEFAULT_PAGE_SIZE);
    const defaultOffset = normalizeOffset(effectiveDefaults.offset, 0);

    return {
        limit: normalizePageSize(params.limit, defaultLimit),
        baseOffset: normalizeOffset(params.offset, defaultOffset),
        search: params.search ?? effectiveDefaults.search,
        sorting: deepMerge(effectiveDefaults.sorting, params.sorting),
        filters: deepMerge(effectiveDefaults.filters, params.filters),
        include: deepMerge(effectiveDefaults.include, params.include),
    };
}

export function buildAPIPageUrl<K extends EndpointKey>(
    apiUrl: string,
    endpoint: EndpointDefinition<K>,
    resolved: ResolvedInfiniteParams<K>,
    pageIndex: number,
): string {
    const safePageIndex = Number.isFinite(pageIndex)
        ? Math.max(0, Math.floor(pageIndex))
        : 0;
    const offset = resolved.baseOffset + safePageIndex * resolved.limit;
    const query = qs.stringify(
        {
            limit: resolved.limit,
            offset,
            search: resolved.search && resolved.search.length > 0 ? resolved.search : undefined,
            search_mode: "engine",
            sorting: resolved.sorting?.map((sorting) => JSON.stringify(sorting)),
            filters: resolved.filters,
            include: resolved.include,
        },
        {
            arrayFormat: "repeat",
            encodeValuesOnly: true,
        }
    );

    return `${apiUrl}${endpoint.path}?${query}`;
}
