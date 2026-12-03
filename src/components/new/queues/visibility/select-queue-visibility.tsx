"use client";

import React, {FC} from "react";
import {FaCircleNotch} from "react-icons/fa6";
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from "@/components/ui/select";
import QueueVisibility from "@/components/new/queues/visibility/queue-visibility";
import type {QueueVisibility as QueueVisibilityValue} from "@/types/queue";

interface SelectQueueVisibilityProps {
    visibility: QueueVisibilityValue;
    disabled?: boolean;
    isPending?: boolean;
    ariaLabelledBy?: string;
    ariaDescribedBy?: string;
    onSelect: (visibility: QueueVisibilityValue) => void;
}

const visibilityOptions: QueueVisibilityValue[] = [0, 1, 2];

const SelectQueueVisibility: FC<SelectQueueVisibilityProps> = ({
    visibility,
    disabled = false,
    isPending = false,
    ariaLabelledBy,
    ariaDescribedBy,
    onSelect,
}) => (
    <Select value={String(visibility)} disabled={disabled || isPending}
        onValueChange={value => {
            const next = visibilityOptions.find(item => String(item) === value);
            if (next !== undefined && next !== visibility) onSelect(next);
        }}>
        <SelectTrigger className="w-full sm:w-auto" aria-label={ariaLabelledBy ? undefined : "Queue visibility"}
            aria-labelledby={ariaLabelledBy} aria-describedby={ariaDescribedBy} aria-busy={isPending}>
            <SelectValue>
                <span className="flex items-center gap-1">
                    <QueueVisibility visibility={visibility} className="text-black dark:text-white"/>
                    {isPending && <FaCircleNotch className="ml-1.5 size-4 animate-spin" aria-hidden="true"/>}
                </span>
            </SelectValue>
        </SelectTrigger>
        <SelectContent>
            {visibilityOptions.map(item => (
                <SelectItem key={item} value={String(item)}>
                    <QueueVisibility visibility={item} className="text-black dark:text-white"/>
                </SelectItem>
            ))}
        </SelectContent>
    </Select>
);

export default SelectQueueVisibility;
