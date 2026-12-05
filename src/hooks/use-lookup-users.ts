"use client";

import {useCallback, useEffect, useState} from "react";
import useSWR, {useSWRConfig} from "swr";
import {getLookupUsers, lookupUsers, splitUserInput, type LookupUser} from "@/lib/user-lookup";

const profileKey = (ids: readonly string[]) => ["lookup-users", [...new Set(ids)].sort().join(",")] as const;
const lookupOptions = {revalidateOnFocus: false, revalidateIfStale: false, keepPreviousData: false};

/** Profiles of already selected user IDs. */
export function useLookupUsers(ids: readonly string[]) {
    return useSWR(ids.length ? profileKey(ids) : null,
        ([, value]) => getLookupUsers(value.split(",")), lookupOptions);
}

/** Debounced lookup of typed usernames and user IDs. */
export function useUserLookup(input: string, enabled = true) {
    const [lookupInput, setLookupInput] = useState("");
    const {mutate: mutateCache} = useSWRConfig();
    const hasInput = splitUserInput(input).length > 0;
    const ready = enabled && hasInput && lookupInput === input;
    // Case, input order, and repeated entries do not create separate cached lookups.
    const query = [...new Set(splitUserInput(input).map(entry => entry.toLowerCase()))].sort().join(",");
    const swr = useSWR<LookupUser[], Error>(ready ? ["user-lookup", query] : null,
        ([, value]: readonly [string, string]) => lookupUsers(value), {...lookupOptions, shouldRetryOnError: false});

    useEffect(() => {
        if (!enabled) return;
        const timer = setTimeout(() => setLookupInput(input), 1000);
        return () => clearTimeout(timer);
    }, [input, enabled]);

    const lookupNow = (value = input) => {
        setLookupInput(value);
        if (ready && value === input) {
            // SWR exposes failed retries through error; do not leave an unhandled promise.
            void swr.mutate().catch(() => undefined);
        }
    };
    const cacheSelection = useCallback((ids: readonly string[], users: readonly LookupUser[]) => {
        const byId = new Map(users.map(user => [String(user.user_id), user]));
        const selected = ids.flatMap(id => byId.get(id) ?? []);
        if (ids.length && selected.length === ids.length) {
            void mutateCache(profileKey(ids), selected, {revalidate: false});
        }
    }, [mutateCache]);

    return {
        data: ready ? swr.data : undefined,
        error: ready ? swr.error : undefined,
        isLoading: enabled && hasInput && (!ready || swr.isLoading || swr.isValidating),
        lookupNow,
        cacheSelection,
    };
}
