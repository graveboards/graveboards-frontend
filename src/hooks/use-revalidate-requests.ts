import {useCallback} from "react";
import {useSWRConfig} from "swr";
import {unstable_serialize} from "swr/infinite";
import {API_URL} from "@/lib/constants";

const REQUESTS_PAGE_PREFIX = `${API_URL}/requests?`;
// SWR stores a list's own state under a prefixed form of its first page URL.
const REQUESTS_LIST_PREFIX = unstable_serialize(() => REQUESTS_PAGE_PREFIX);

/** Page-at-a-time lists key their pages as `["paginated-resource-page", url]`. */
const isPaginatedRequestsKey = (key: unknown) => Array.isArray(key)
    && key[0] === "paginated-resource-page"
    && String(key[1]).startsWith(REQUESTS_PAGE_PREFIX);

const GROUPED_KEYS: readonly unknown[] = ["resource-groups", "resource-group-items"];

/** Grouped lists cache under [kind, user, url]; see use-resource-groups. */
const isGroupedRequestsKey = (key: unknown) => Array.isArray(key)
    && GROUPED_KEYS.includes(key[0]) && String(key[2]).startsWith(REQUESTS_PAGE_PREFIX);

/**
 * Refetches every loaded page of every request list. SWR skips `useSWRInfinite` keys in
 * predicate mutations, so drop the cached pages and revalidate each list by its own key.
 */
export const useRevalidateRequests = () => {
    const {cache, mutate} = useSWRConfig();

    return useCallback(async () => {
        const keys = Array.from(cache.keys());

        keys.filter(key => key.startsWith(REQUESTS_PAGE_PREFIX)).forEach(key => cache.delete(key));
        await Promise.all([
            ...keys.filter(key => key.startsWith(REQUESTS_LIST_PREFIX)).map(key => mutate(key)),
            mutate(isPaginatedRequestsKey),
            // A status change can move a request to another group, so refresh headings and members.
            mutate(isGroupedRequestsKey),
        ]);
    }, [cache, mutate]);
};
