"use client";

import {useEffect, useRef, type ComponentProps} from "react";
import {DayPicker, type DayButtonProps} from "react-day-picker";
import {MdChevronLeft, MdChevronRight, MdKeyboardArrowDown} from "react-icons/md";
import {Button, buttonVariants} from "@/components/ui/button";
import {cn} from "@/lib/utils";

// shadcn Calendar, adapted to the app's button variants and color tokens.
function Calendar({className, classNames, components, showOutsideDays = true, ...props}: ComponentProps<typeof DayPicker>) {
    return (
        <DayPicker showOutsideDays={showOutsideDays} className={cn("w-72 p-3", className)}
            classNames={{
                months: "relative flex flex-col gap-4",
                month: "flex w-full flex-col gap-3",
                nav: "absolute inset-x-0 top-0 flex items-center justify-between",
                button_previous: cn(buttonVariants({variant: "clear", size: "sm"}), "size-8 p-0 disabled:opacity-50"),
                button_next: cn(buttonVariants({variant: "clear", size: "sm"}), "size-8 p-0 disabled:opacity-50"),
                month_caption: "flex h-8 items-center justify-center px-8",
                caption_label: "text-sm font-semibold",
                month_grid: "w-full border-collapse",
                weekdays: "flex",
                weekday: "flex-1 text-center text-xs font-normal text-tertiary-600 dark:text-tertiary-400",
                week: "mt-1 flex w-full",
                day: "group/day relative h-9 min-w-0 flex-1 p-0 text-center",
                today: "rounded-md bg-tertiary-200 dark:bg-tertiary-800",
                // A selected day keeps full strength, so its white-on-red label stays readable.
                outside: "[&:not([data-selected])]:opacity-60",
                disabled: "opacity-40",
                hidden: "invisible",
                range_start: "rounded-l-md bg-primary-500/20",
                range_middle: "bg-primary-500/20",
                range_end: "rounded-r-md bg-primary-500/20",
                ...classNames,
            }}
            components={{
                Chevron: ({orientation, className}) => {
                    const Icon = orientation === "left" ? MdChevronLeft : orientation === "right" ? MdChevronRight : MdKeyboardArrowDown;
                    return <Icon className={cn("size-4", className)} aria-hidden="true"/>;
                },
                DayButton: CalendarDayButton,
                ...components,
            }} {...props}/>
    );
}

function CalendarDayButton({day, modifiers, className, ...props}: DayButtonProps) {
    const ref = useRef<HTMLButtonElement>(null);
    useEffect(() => {
        if (modifiers.focused) ref.current?.focus();
    }, [modifiers.focused]);
    const selected = modifiers.selected && !modifiers.range_middle;
    return <Button ref={ref} type="button" variant={selected ? "fill" : "clear"} size="sm"
        data-day={day.date.toLocaleDateString()} className={cn(
            "h-9 w-full p-0 text-sm font-normal focus-visible:outline-2 focus-visible:outline-primary-400",
            !selected && "text-tertiary-950 dark:text-white",
            className,
        )} {...props}/>;
}

export {Calendar, CalendarDayButton};
