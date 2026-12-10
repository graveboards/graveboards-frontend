"use client"

import React from 'react';
import {SearchQueryScope} from "@/types/search";
import BeatmapsetListings from "@/components/new/beatmapset-listings";
import {useSearch} from "@/context/search/search-context";
import BeatmapListings from "@/components/new/beatmap-listings";
import Queues from "@/components/new/queues";
import Requests from "@/components/new/requests";
import SearchUrlSync from "@/components/new/search/search-url-sync";

const SearchContent = ({scope}: { scope: SearchQueryScope }) => (
    <>
        <SearchUrlSync scope={scope}/>
        <SearchResults scope={scope}/>
    </>
);

const SearchResults = ({scope}: { scope: SearchQueryScope }) => {
    const {search, filterQueries} = useSearch();
    const filterQuery = filterQueries[scope] ?? filterQueries.beatmapsets;

    if (!search && !filterQuery.conditions.length) {
        return (
            <div className="flex flex-col items-center justify-center py-12">
                <h1 className="text-center text-2xl font-semibold text-tertiary-400">Looking for nothing?</h1>
                <p className="text-center text-md text-muted-foreground text-tertiary-600">
                    Try searching for something specific or explore popular beatmaps and queues.
                </p>
            </div>
        );
    }

    const renderScope = () => {
        switch (scope) {
            case "beatmapsets":
                return (
                    <BeatmapsetListings
                        title={"Most Relevant Beatmapsets"}
                        filters={filterQueries.beatmapsets.requestParams.filters}
                        defaultSearch={search || undefined}
                        showSearch={false}
                        showFilters={false}
                        showSorting={false}
                    />
                );
            case "beatmaps":
                return (
                    <BeatmapListings
                        title={"Most Relevant Beatmaps"}
                        filters={filterQueries.beatmaps.requestParams.filters}
                        defaultSearch={search || undefined}
                        showSearch={false}
                        showFilters={false}
                        showSorting={false}
                    />
                );
            case "queues":
                return (
                    <Queues
                        title={"Most Relevant Queues"}
                        filters={filterQueries.queues.requestParams.filters}
                        defaultSearch={search || undefined}
                        showSearch={false}
                        showFilters={false}
                        showSorting={false}
                        showLayoutSwitch={false}
                    />
                );
            case "requests":
                return (
                    <Requests
                        title={"Most Relevant Requests"}
                        filters={filterQueries.requests.requestParams.filters}
                        defaultSearch={search || undefined}
                        showSearch={false}
                        showFilters={false}
                        showSorting={false}
                    />
                );
        }
    }

    return (
        <div className="pt-5">
            {renderScope()}
        </div>
    );
};

export default SearchContent;
