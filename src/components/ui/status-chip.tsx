"use client";

import {MdClose} from "react-icons/md";
import {StatusBadge, type StatusBadgeProps} from "./status-badge";

export interface StatusChipProps extends Omit<StatusBadgeProps, "children"> {
    onRemove: () => void;
    disabled?: boolean;
}

export function StatusChip({onRemove, disabled, ...props}: StatusChipProps) {
    return (
        <button type="button" aria-label={`Remove ${props.label}`} disabled={disabled} onClick={onRemove}
            onPointerDown={event => event.preventDefault()}
            onKeyDown={event => {
                if (event.key === "Backspace" || event.key === "Delete") {
                    event.preventDefault();
                    if (!disabled) onRemove();
                }
            }}
            className="inline-flex rounded-full align-middle transition-opacity hover:opacity-80 active:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-400 disabled:pointer-events-none disabled:opacity-50">
            <StatusBadge {...props}>
                <MdClose className="size-[1.25em] shrink-0" aria-hidden="true"/>
            </StatusBadge>
        </button>
    );
}
