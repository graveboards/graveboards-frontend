//noinspection JSUnusedGlobalSymbols

import useSWRInfinite, {
    SWRInfiniteConfiguration,
    SWRInfiniteResponse,
} from "swr/infinite";
import {fetcher} from "@/utils/fetcher";
import {EndpointDefinition, EndpointKey, EndpointSpecification} from "@/types/endpoints";
import {API_URL} from "@/lib/constants";
import {buildAPIPageUrl, resolveInfiniteParams, type InfiniteParams} from "@/lib/resource-page-url";

export {buildAPIPageUrl, resolveInfiniteParams};
export type {InfiniteParams, ResolvedInfiniteParams} from "@/lib/resource-page-url";

const DEFAULT_ERROR_RETRY_INTERVAL_MS = 3_000;
const DEFAULT_ERROR_RETRY_COUNT = 5;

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
