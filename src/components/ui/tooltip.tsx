"use client";

import type {ComponentProps} from "react";
import {Tooltip as TooltipPrimitive} from "radix-ui";
import {cn} from "@/lib/utils";

const tooltipContentClassName =
    "z-70 w-fit max-w-xs origin-(--radix-tooltip-content-transform-origin) rounded-md bg-white px-2.5 py-1.5 text-xs font-medium text-balance text-tertiary-950 shadow-lg data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=delayed-open]:animate-in data-[state=delayed-open]:fade-in-0 data-[state=delayed-open]:zoom-in-95 dark:bg-tertiary-950 dark:text-white";

const TooltipProvider = ({
    delayDuration = 0,
    ...props
}: ComponentProps<typeof TooltipPrimitive.Provider>) => (
    <TooltipPrimitive.Provider
        data-slot="tooltip-provider"
        delayDuration={delayDuration}
        {...props}
    />
);

const Tooltip = (props: ComponentProps<typeof TooltipPrimitive.Root>) => (
    <TooltipPrimitive.Root data-slot="tooltip" {...props}/>
);

const TooltipTrigger = (props: ComponentProps<typeof TooltipPrimitive.Trigger>) => (
    <TooltipPrimitive.Trigger data-slot="tooltip-trigger" {...props}/>
);

const TooltipContent = ({
    children,
    className,
    sideOffset = 6,
    ...props
}: ComponentProps<typeof TooltipPrimitive.Content>) => (
    <TooltipPrimitive.Portal>
        <TooltipPrimitive.Content
            data-slot="tooltip-content"
            sideOffset={sideOffset}
            className={cn(tooltipContentClassName, className)}
            {...props}
        >
            {children}
            <TooltipPrimitive.Arrow
                className="size-2.5 -translate-y-[calc(50%+2px)] rotate-45 rounded-[2px] bg-white fill-white dark:bg-tertiary-950 dark:fill-tertiary-950"
            />
        </TooltipPrimitive.Content>
    </TooltipPrimitive.Portal>
);

export {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
    tooltipContentClassName,
};
