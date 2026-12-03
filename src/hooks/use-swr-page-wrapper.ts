import useSWR, {SWRConfiguration, SWRResponse} from "swr";
import {
    buildAPIPageUrl,
    InfiniteParams,
    resolveInfiniteParams,
} from "@/hooks/use-swr-infinite-wrapper";
import {API_URL} from "@/lib/constants";
import {EndpointDefinition, EndpointKey, EndpointSpecification} from "@/types/endpoints";

const DEFAULT_ERROR_RETRY_INTERVAL_MS = 3_000;
const DEFAULT_ERROR_RETRY_COUNT = 5;

type PagePayload<K extends EndpointKey> = {
    items: EndpointSpecification[K]["page"];
    totalCount?: number;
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
    defaults?: InfiniteParams<K>,
    totalCountOverride?: number,
    config?: SWRConfiguration<PagePayload<K>>,
): APIPageResponse<K> {
    const resolved = resolveInfiniteParams(endpoint, params, defaults);
    const safePageIndex = Number.isFinite(pageIndex)
        ? Math.max(0, Math.floor(pageIndex))
        : 0;
    const offset = resolved.baseOffset + safePageIndex * resolved.limit;
    const url = buildAPIPageUrl(API_URL, endpoint, resolved, safePageIndex);

    const swr = useSWR<PagePayload<K>>(
        ["paginated-resource-page", url],
        ([, requestUrl]: [string, string]) => fetchAPIPage<K>(requestUrl),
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
        isEmpty: !swr.isLoading && items.length === 0,
        hasNextPage,
    };
}
