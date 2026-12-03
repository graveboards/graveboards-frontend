import React, {FC, useEffect, useState} from 'react';
import RequestStatusBadge from "@/components/requests/request-status-badge";
import { RequestStatus, RequestStatuses } from "@/types/request";
import { FaCircleNotch } from "react-icons/fa6";
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from "@/components/ui/select";
import {cn} from "@/lib/utils";

interface SelectRequestStatusProps {
    initialStatus: RequestStatus;
    className?: string;
    disabled?: boolean;
    isPending?: boolean;
    name?: string;
    onSelect?: (status: RequestStatus) => void;
}

const SelectRequestStatus: FC<SelectRequestStatusProps> = ({
                                                               initialStatus,
                                                               className = "w-full sm:w-auto",
                                                               disabled,
                                                               isPending,
                                                               name,
                                                               onSelect,
                                                           }) => {
    const [status, setStatus] = useState<RequestStatus>(initialStatus);

    useEffect(() => {
        setStatus(initialStatus);
    }, [initialStatus]);

    const handleSelect = (newStatus: RequestStatus) => {
        setStatus(newStatus);
        if (onSelect) onSelect(newStatus);
    };

    return (
        <Select
            name={name}
            value={String(status)}
            onValueChange={(value) => handleSelect(Number(value) as RequestStatus)}
            disabled={disabled || isPending}
        >
            <SelectTrigger aria-label="Request status" className={cn("h-auto p-2", className)}>
                <SelectValue>
                    <div className="flex min-w-0 items-center gap-1">
                        <RequestStatusBadge status={status} collapseAt="xl"/>
                        {isPending && <FaCircleNotch className="ml-1.5 size-4 shrink-0 animate-spin"/>}
                    </div>
                </SelectValue>
            </SelectTrigger>
            <SelectContent>
                {Object.values(RequestStatuses).map((item) => (
                    <SelectItem key={item} value={String(item)}>
                        <RequestStatusBadge status={item}/>
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
};

export default SelectRequestStatus;
