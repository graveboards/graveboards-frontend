'use client';

import React, {createContext, FC, useCallback, useContext, useRef, useState} from "react";
import {useResourceListQuery} from "@/hooks/use-resource-list-query";
import {BeatmapListingsEndpoint, BeatmapsetListingsEndpoint, QueuesEndpoint, RequestsEndpoint} from "@/types/endpoints";

function useSearchFilterQueries() {
    // The ids keep what the user filters and sorts by in the search bar across visits.
    const beatmapsets = useResourceListQuery(BeatmapsetListingsEndpoint, {}, undefined, "search:beatmapsets");
    const beatmaps = useResourceListQuery(BeatmapListingsEndpoint, {}, undefined, "search:beatmaps");
    const queues = useResourceListQuery(QueuesEndpoint, {}, undefined, "search:queues");
    const requests = useResourceListQuery(RequestsEndpoint, {}, undefined, "search:requests");

    return {
        beatmapsets: {...beatmapsets, endpointKey: BeatmapsetListingsEndpoint.key},
        beatmaps: {...beatmaps, endpointKey: BeatmapListingsEndpoint.key},
        queues: {...queues, endpointKey: QueuesEndpoint.key},
        requests: {...requests, endpointKey: RequestsEndpoint.key},
    };
}

interface SearchContextType {
    search: string;
    setSearch: (src: string) => void;
    filterQueries: ReturnType<typeof useSearchFilterQueries>;
    registerCancelPendingSearch: (cancel: (() => void) | null) => void;
    cancelPendingSearch: () => void;
}

export const SearchContext = createContext<SearchContextType | null>(null);

export const SearchProvider: FC<{ children: React.ReactNode }> = ({children}) => {
    const [search, setSearch] = useState<string>("");
    const filterQueries = useSearchFilterQueries();
    const cancelRef = useRef<(() => void) | null>(null);

    const registerCancelPendingSearch = useCallback((cancel: (() => void) | null) => {
        cancelRef.current = cancel;
    }, []);

    const cancelPendingSearch = useCallback(() => {
        cancelRef.current?.();
    }, []);

    return (
        <SearchContext.Provider value={{
            search,
            setSearch,
            filterQueries,
            registerCancelPendingSearch,
            cancelPendingSearch,
        }}>
            {children}
        </SearchContext.Provider>
    );
};

export const useSearch = () => {
    const context = useContext(SearchContext);
    if (!context) throw new Error("useSearch must be used within SearchProvider");
    return context;
};
