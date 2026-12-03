//noinspection JSUnusedGlobalSymbols

import useSWRInfinite, {
    SWRInfiniteConfiguration,
    SWRInfiniteResponse,
} from "swr/infinite";
import qs from "qs";
import {fetcher} from "@/utils/fetcher";
import {EndpointDefinition, EndpointKey, EndpointSpecification} from "@/types/endpoints";
import {API_URL} from "@/lib/constants";

type PlainObject = Record<string, unknown>;

const DEFAULT_ERROR_RETRY_INTERVAL_MS = 3_000;
const DEFAULT_ERROR_RETRY_COUNT = 5;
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

export function makeSWRInfiniteWrapper(apiUrl: string, fetcher: <T>(url: string) => Promise<T>) {
    return function useSWRInfiniteWrapper<K extends EndpointKey>(endpoint: EndpointDefinition<K>, params: InfiniteParams<K>, defaults?: InfiniteParams<K>, config?: SWRInfiniteConfiguration<EndpointSpecification[K]["page"]>, enabled = true): SWRInfiniteResponse<EndpointSpecification[K]["page"]> & {
        items: EndpointSpecification[K]["page"][number][];
        isEmpty: boolean;
        isReachingEnd: boolean
    } {
        const resolved = resolveInfiniteParams(endpoint, params, defaults);
        const {limit} = resolved;

        const getKey = (pageIndex: number, previousPageData: EndpointSpecification[K]["page"] | null) => {
            if (!enabled) return null;
            if (previousPageData && previousPageData.length < limit) return null;

            return buildAPIPageUrl(apiUrl, endpoint, resolved, pageIndex);
        }

        const swr = useSWRInfinite<EndpointSpecification[K]["page"]>(
            getKey,
            (url: string) => fetcher<EndpointSpecification[K]["page"]>(url),
            {
                errorRetryInterval: DEFAULT_ERROR_RETRY_INTERVAL_MS,
                errorRetryCount: DEFAULT_ERROR_RETRY_COUNT,
                ...config,
            }
        );

        const items = (swr.data ? swr.data.flat() : []) as EndpointSpecification[K]["page"][number][];
        const isEmpty = swr.data?.[0]?.length === 0;
        const isReachingEnd =
            isEmpty || Boolean(swr.data && swr.data[swr.data.length - 1]?.length < limit);

        return {
            ...swr,
            items,
            isEmpty: Boolean(isEmpty),
            isReachingEnd,
            error: swr.error,
        };
    }
}

export const useAPIInfinite = makeSWRInfiniteWrapper(API_URL, fetcher);
