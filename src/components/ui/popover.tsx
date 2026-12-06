"use client";

import type {ComponentProps} from "react";
import {Popover as PopoverPrimitive} from "radix-ui";
import {cn} from "@/lib/utils";

const Popover = PopoverPrimitive.Root;
const PopoverTrigger = PopoverPrimitive.Trigger;
const PopoverAnchor = PopoverPrimitive.Anchor;
const PopoverClose = PopoverPrimitive.Close;

function PopoverContent({className, align = "center", sideOffset = 4, ...props}: ComponentProps<typeof PopoverPrimitive.Content>) {
    return (
        <PopoverPrimitive.Portal>
            <PopoverPrimitive.Content data-slot="popover-content" align={align} sideOffset={sideOffset}
                collisionPadding={12}
                className={cn(
                    "z-70 w-72 rounded-md border border-tertiary-300 bg-tertiary-50 p-4 text-tertiary-950 shadow-md outline-none dark:border-tertiary-700 dark:bg-tertiary-900 dark:text-white",
                    className,
                )} {...props}/>
        </PopoverPrimitive.Portal>
    );
}

export {Popover, PopoverTrigger, PopoverAnchor, PopoverContent, PopoverClose};
