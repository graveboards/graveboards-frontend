'use client'

import {FC} from "react";
import {Request} from "@/types/request";
import GridRequestCard from "@/components/requests/cards/grid/grid-request-card";
import ListRequestCard from "@/components/requests/cards/list/list-request-card";
import ListRequestEditCard from "@/components/requests/cards/list/list-request-edit-card";

interface RequestPanelProps {
    request: Request;
    view: "list" | "grid";
    editMode?: boolean;
}

const RequestCard: FC<RequestPanelProps> = ({request, view, editMode = false}) => {
    if (view === "grid") {
        return <GridRequestCard request={request} editMode={editMode}/>;
    }

    return editMode
        ? <ListRequestEditCard request={request}/>
        : <ListRequestCard request={request}/>;
}

export default RequestCard;
