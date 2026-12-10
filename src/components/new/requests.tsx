"use client";

import React, {FC} from "react";

import {RequestBoard} from "@/components/new/request-board/request-board";
import RequestCard from "@/components/requests/cards/request-card";
import RequestCardSkeleton from "@/components/requests/cards/request-card-skeleton";
import {InfiniteResourceList, Layout} from "@/components/new/infinite-resource-list";
import {EndpointSpecification, RequestsEndpoint} from "@/types/endpoints";

interface RequestsProps {
    title: string;
    headingLevel?: 1 | 2;
    filters?: EndpointSpecification["Requests"]["filters"];
    defaultFilters?: EndpointSpecification["Requests"]["filters"];
    sorting?: EndpointSpecification["Requests"]["sorting"];
    defaultSorting?: EndpointSpecification["Requests"]["sorting"];
    search?: string;
    defaultSearch?: string;
    showControls?: boolean;
    showLayoutSwitch?: boolean;
    showSorting?: boolean;
    showGrouping?: boolean;
    showFilters?: boolean;
    showSearch?: boolean;
    editMode?: boolean;
    /** Offers the board view, for queue staff, who can move requests between statuses. */
    showBoard?: boolean;
}

const Requests: FC<RequestsProps> = ({
                                         title,
                                         headingLevel,
                                         filters,
                                         defaultFilters,
                                         sorting,
                                         defaultSorting,
                                         search,
                                         defaultSearch,
                                         showControls = true,
                                         showLayoutSwitch = true,
                                         showSorting = true,
                                         showGrouping = true,
                                         showFilters = true,
                                         showSearch = true,
                                         editMode = false,
                                         showBoard = false
                                     }) => {
    const id = title?.toLowerCase().replace(" ", "-");

    return (
        <InfiniteResourceList
            title={title}
            headingLevel={headingLevel}
            id={id}
            // The same list on the manage page keeps its own choices, such as the board.
            storageId={editMode ? `${id}:manage` : id}
            endpoint={RequestsEndpoint}
            params={{filters, sorting, search}}
            defaults={{filters: defaultFilters, sorting: defaultSorting, search: defaultSearch}}
            loader={(view) => <RequestCardSkeleton view={view}/>}
            itemKey={(request) => request.id}
            // Edit mode opens as a list. The resource list is not told about it, because it would hide the grid.
            defaultLayout={editMode ? Layout.List : undefined}
            renderItem={(request, view) => (
                <RequestCard
                    request={request}
                    view={view}
                    editMode={editMode}
                />
            )}
            showControls={showControls}
            showLayoutSwitch={showLayoutSwitch}
            showSorting={showSorting}
            showGrouping={showGrouping}
            showFilters={showFilters}
            showSearch={showSearch}
            renderBoard={showBoard ? (boardParams) => <RequestBoard params={boardParams}/> : undefined}
        />
    );
};

export default Requests;
