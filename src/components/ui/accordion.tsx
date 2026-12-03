"use client";

import type {ComponentProps} from "react";
import {Accordion as AccordionPrimitive} from "radix-ui";
import {MdKeyboardArrowDown} from "react-icons/md";
import {cn} from "@/lib/utils";

function Accordion(props: ComponentProps<typeof AccordionPrimitive.Root>) {
    return <AccordionPrimitive.Root data-slot="accordion" {...props}/>;
}

function AccordionItem({className, ...props}: ComponentProps<typeof AccordionPrimitive.Item>) {
    return <AccordionPrimitive.Item data-slot="accordion-item"
        className={cn("border-b border-tertiary-300 dark:border-tertiary-700", className)} {...props}/>;
}

function AccordionTrigger({className, children, ...props}: ComponentProps<typeof AccordionPrimitive.Trigger>) {
    return (
        <AccordionPrimitive.Header className="flex">
            <AccordionPrimitive.Trigger data-slot="accordion-trigger"
                className={cn(
                    "group flex flex-1 items-center justify-between gap-4 p-4 text-left font-semibold outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500",
                    className,
                )} {...props}>
                {children}
                <span className="shrink-0 rounded-lg p-1 transition-colors group-hover:bg-tertiary-100 group-active:bg-tertiary-200 dark:group-hover:bg-tertiary-800 dark:group-active:bg-tertiary-700">
                    <MdKeyboardArrowDown className="size-5 transition-transform group-data-[state=open]:rotate-180 motion-reduce:transition-none"/>
                </span>
            </AccordionPrimitive.Trigger>
        </AccordionPrimitive.Header>
    );
}

function AccordionContent({className, children, ...props}: ComponentProps<typeof AccordionPrimitive.Content>) {
    return <AccordionPrimitive.Content data-slot="accordion-content" className="overflow-hidden" {...props}>
        <div className={cn("px-4 pb-4", className)}>{children}</div>
    </AccordionPrimitive.Content>;
}

export {Accordion, AccordionItem, AccordionTrigger, AccordionContent};
