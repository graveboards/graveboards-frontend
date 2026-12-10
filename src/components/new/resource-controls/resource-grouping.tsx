"use client";

import {useId, useState, type ReactNode} from "react";
import {MdCheck, MdOutlineGroupWork, MdOutlineKeyboardArrowDown, MdOutlineKeyboardArrowUp} from "react-icons/md";
import {cn} from "@/lib/utils";
import {Button} from "@/components/ui/button";
import {ControlPopover} from "./control-popover";
import {resolveGrouping, type GroupingOption, type ResourceGrouping} from "./grouping";

export function ResourceGroupingControl({options, value, onChange}: {
    options: readonly GroupingOption[];
    value: ResourceGrouping;
    onChange: (value: ResourceGrouping) => void;
}) {
    const [open, setOpen] = useState(false);
    const selected = resolveGrouping(options, value);
    const selectedLabel = selected?.label ?? "No grouping";
    const choices = [{id: null, label: "No grouping"}, ...options];

    return (
        <ControlPopover title="Grouping" description="Organize matching resources into groups."
            icon={<MdOutlineGroupWork className="size-5"/>} count={selected ? 1 : 0}
            open={open} onOpenChange={setOpen} popoverClassName="w-80"
            trigger={
                <button type="button" aria-label={`Grouping: ${selectedLabel}`} title="Grouping"
                    className={cn(
                        "flex items-center justify-center gap-1.5 rounded-lg border-2 p-1 transition-colors duration-300 ease-in-out hover:bg-tertiary-100 active:bg-tertiary-200 dark:hover:bg-tertiary-900 dark:active:bg-tertiary-800 focus-visible:outline-2 focus-visible:outline-primary-400",
                        selected ? "h-9 border-primary-500 text-primary-500" : "size-9 border-transparent text-tertiary-500",
                        open && "bg-tertiary-100 dark:bg-tertiary-900",
                    )}>
                    <MdOutlineGroupWork className="size-5" aria-hidden="true"/>
                    {selected && <span className="pr-1">{selectedLabel}</span>}
                </button>
            }
        >
            <div className="flex flex-col gap-1">
                {choices.map(option => (
                    <Button key={option.id ?? "none"} type="button" variant="clear" size="sm"
                        className="w-full justify-between text-sm" aria-pressed={option.id === (selected?.id ?? null)}
                        onClick={() => {onChange(option.id); setOpen(false);}}>
                        {option.label}
                        {option.id === (selected?.id ?? null) && <MdCheck className="size-4" aria-hidden="true"/>}
                    </Button>
                ))}
            </div>
        </ControlPopover>
    );
}

export function ResourceGroup({title, count, className, headingLevel = 3, children}: {
    title: string;
    count?: number;
    className?: string;
    /** One level below the list's own title. */
    headingLevel?: 2 | 3;
    children: ReactNode;
}) {
    const [open, setOpen] = useState(true);
    const contentId = useId();
    const Heading = headingLevel === 2 ? "h2" : "h3";
    return (
        <section className="flex min-w-0 flex-col gap-4">
            <Heading>
                <button type="button" onClick={() => setOpen(previous => !previous)}
                    aria-expanded={open} aria-controls={contentId}
                    className="flex w-full items-center justify-between gap-2 rounded-lg p-2.5 text-left transition-colors duration-300 ease-in-out hover:bg-tertiary-100 active:bg-tertiary-200 dark:hover:bg-tertiary-900 dark:active:bg-tertiary-800 focus-visible:outline-2 focus-visible:outline-primary-400">
                    <span className="flex min-w-0 items-center gap-2">
                        <span className="truncate text-2xl font-semibold">{title}</span>
                        {count !== undefined && <span className="text-sm text-tertiary-600 dark:text-tertiary-400">{count.toLocaleString()}</span>}
                    </span>
                    {open ? <MdOutlineKeyboardArrowUp className="size-5 shrink-0"/> : <MdOutlineKeyboardArrowDown className="size-5 shrink-0"/>}
                </button>
            </Heading>
            <div id={contentId} hidden={!open}>
                {open && <div className={className}>{children}</div>}
            </div>
        </section>
    );
}
