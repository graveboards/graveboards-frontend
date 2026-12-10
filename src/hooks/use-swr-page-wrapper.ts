import useSWR, {SWRConfiguration, SWRResponse} from "swr";
import {
    buildAPIPageUrl,
    InfiniteParams,
    resolveInfiniteParams,
} from "@/hooks/use-swr-infinite-wrapper";
import {useAuth} from "@/context/auth-context";
import {buildResourceGroupUrl, type GroupingRequest} from "@/hooks/use-resource-groups";
import {API_URL} from "@/lib/constants";
import {EndpointDefinition, EndpointKey, EndpointSpecification} from "@/types/endpoints";

const DEFAULT_ERROR_RETRY_INTERVAL_MS = 3_000;
const DEFAULT_ERROR_RETRY_COUNT = 5;

type PagePayload<K extends EndpointKey> = {
    items: EndpointSpecification[K]["page"];
    totalCount?: number;
};

/** One group of a grouped list; see use-resource-groups. */
export type APIPageGroup = {grouping: GroupingRequest; key: string | null};

export type APIPageOptions<K extends EndpointKey> = {
    defaults?: InfiniteParams<K>;
    /**
     * Exact result count for endpoints that do not expose X-Total-Count.
     * The count should describe the complete filtered result set.
     */
    totalCount?: number;
    /** Loads only the members of this group. */
    group?: APIPageGroup;
    config?: SWRConfiguration<PagePayload<K>>;
};

export type APIPageResponse<K extends EndpointKey> = SWRResponse<PagePayload<K>> & {
    items: EndpointSpecification[K]["page"];
    totalCount?: number;
    limit: number;
    offset: number;
    isEmpty: boolean;
    hasNextPage: boolean;
};

const parseCountHeader = (value: string | null): number | undefined => {
    if (value === null) {
        return undefined;
    }

    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : undefined;
};

const normalizeTotalCount = (value?: number): number | undefined => (
    Number.isFinite(value) && value !== undefined && value >= 0
        ? Math.floor(value)
        : undefined
);

async function fetchAPIPage<K extends EndpointKey>(url: string): Promise<PagePayload<K>> {
    const response = await fetch(url);

    if (!response.ok) {
        throw new Error(`Request failed: ${response.status}`);
    }

    return {
        items: await response.json() as EndpointSpecification[K]["page"],
        totalCount: parseCountHeader(response.headers.get("x-total-count")),
    };
}

export function getAPIPageIdentity<K extends EndpointKey>(
    endpoint: EndpointDefinition<K>,
    params: InfiniteParams<K>,
    defaults?: InfiniteParams<K>,
): string {
    return buildAPIPageUrl(API_URL, endpoint, resolveInfiniteParams(endpoint, params, defaults), 0);
}

export function useAPIPage<K extends EndpointKey>(
    endpoint: EndpointDefinition<K>,
    params: InfiniteParams<K>,
    pageIndex: number,
    {defaults, totalCount: totalCountOverride, group, config}: APIPageOptions<K> = {},
): APIPageResponse<K> {
    const {user, isLoading: isAuthLoading} = useAuth();
    const resolved = resolveInfiniteParams(endpoint, params, defaults);
    const safePageIndex = Number.isFinite(pageIndex)
        ? Math.max(0, Math.floor(pageIndex))
        : 0;
    // A group is paged from its own start: the list offset must not leave some of its members out.
    const offset = (group ? 0 : resolved.baseOffset) + safePageIndex * resolved.limit;
    const url = group
        ? buildResourceGroupUrl(endpoint, resolved, group.grouping, safePageIndex, group.key)
        : buildAPIPageUrl(API_URL, endpoint, resolved, safePageIndex);
    // Grouped lists cache per viewer and wait until it is known who that is; see use-resource-groups.
    const isWaitingForViewer = group !== undefined && isAuthLoading;
    const key = !group
        ? ["paginated-resource-page", url]
        : isWaitingForViewer ? null : ["resource-group-items", user?.id ?? null, url];

    const swr = useSWR<PagePayload<K>>(
        key,
        () => fetchAPIPage<K>(url),
        {
            errorRetryInterval: DEFAULT_ERROR_RETRY_INTERVAL_MS,
            errorRetryCount: DEFAULT_ERROR_RETRY_COUNT,
            keepPreviousData: true,
            ...config,
        },
    );

    const items = swr.data?.items ?? [] as EndpointSpecification[K]["page"];
    const totalCount = swr.data?.totalCount ?? normalizeTotalCount(totalCountOverride);
    const hasNextPage = totalCount === undefined
        ? items.length >= resolved.limit
        : offset + items.length < totalCount;

    return {
        ...swr,
        items,
        totalCount,
        limit: resolved.limit,
        offset,
        isLoading: swr.isLoading || isWaitingForViewer,
        isEmpty: !swr.isLoading && !isWaitingForViewer && items.length === 0,
        hasNextPage,
    };
}
