import "server-only";
import {connection} from "next/server";
import {SERVER_API_URL} from "@/lib/server-api-url";
import {buildAPIPageUrl, resolveInfiniteParams, type InfiniteParams} from "@/lib/resource-page-url";
import type {EndpointDefinition, EndpointKey, EndpointSpecification} from "@/types/endpoints";

const FIRST_PAGE_TIMEOUT_MS = 3_000;

/**
 * Loads a list's first page on the server, so its items are in the page's HTML for crawlers and first paint.
 * Returns `undefined` when the backend is slow or fails; the list then loads in the browser as before.
 */
export async function fetchFirstPage<K extends EndpointKey>(
    endpoint: EndpointDefinition<K>,
    params: InfiniteParams<K>,
    defaults?: InfiniteParams<K>,
): Promise<EndpointSpecification[K]["page"] | undefined> {
    // Rendered per request, so the items are current rather than whatever the build saw.
    await connection();

    const url = buildAPIPageUrl(SERVER_API_URL, endpoint, resolveInfiniteParams(endpoint, params, defaults), 0);

    try {
        const response = await fetch(url, {cache: "no-store", signal: AbortSignal.timeout(FIRST_PAGE_TIMEOUT_MS)});
        if (!response.ok) return undefined;

        return (await response.json()) as EndpointSpecification[K]["page"];
    } catch {
        return undefined;
    }
}
