"use client";

import {FC} from "react";
import {MdComment} from "react-icons/md";
import {Popover, PopoverContent, PopoverTrigger} from "@/components/ui/popover";

/** Opens on click or tap, so the comment is reachable without a hover pointer. */
export const RequestComment: FC<{comment: string}> = ({comment}) => (
    <Popover>
        <PopoverTrigger asChild>
            <button type="button" aria-label="Show request comment"
                    className="pointer-events-auto flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-md text-tertiary-600 outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:text-tertiary-400">
                <MdComment className="size-5 shrink-0" aria-hidden="true"/>
            </button>
        </PopoverTrigger>
        <PopoverContent aria-label="Request comment" className="w-64 break-words p-3 text-sm">{comment}</PopoverContent>
    </Popover>
);
