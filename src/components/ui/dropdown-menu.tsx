"use client";

import type {ComponentProps} from "react";
import {DropdownMenu as DropdownMenuPrimitive} from "radix-ui";
import {cn} from "@/lib/utils";

const DropdownMenu = DropdownMenuPrimitive.Root;
const DropdownMenuTrigger = DropdownMenuPrimitive.Trigger;

function DropdownMenuContent({className, align = "end", sideOffset = 4, ...props}: ComponentProps<typeof DropdownMenuPrimitive.Content>) {
    return (
        <DropdownMenuPrimitive.Portal>
            <DropdownMenuPrimitive.Content data-slot="dropdown-menu-content" align={align} sideOffset={sideOffset}
                collisionPadding={12}
                className={cn(
                    "z-70 min-w-48 rounded-md border border-tertiary-300 bg-tertiary-50 p-1 text-tertiary-950 shadow-md dark:border-tertiary-700 dark:bg-tertiary-900 dark:text-white",
                    className,
                )} {...props}/>
        </DropdownMenuPrimitive.Portal>
    );
}

function DropdownMenuItem({className, ...props}: ComponentProps<typeof DropdownMenuPrimitive.Item>) {
    return (
        <DropdownMenuPrimitive.Item data-slot="dropdown-menu-item"
            className={cn(
                "flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none select-none data-highlighted:bg-tertiary-200 dark:data-highlighted:bg-tertiary-800",
                className,
            )} {...props}/>
    );
}

export {DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem};
