"use client";

import {useState, type ComponentProps} from "react";
import {useDayPicker, type MonthCaptionProps} from "react-day-picker";
import {MdCalendarToday} from "react-icons/md";
import {Button} from "@/components/ui/button";
import {Calendar} from "@/components/ui/calendar";
import {Popover, PopoverContent, PopoverTrigger} from "@/components/ui/popover";
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from "@/components/ui/select";
import {cn} from "@/lib/utils";

type DatePickerProps = Omit<ComponentProps<"button">, "value" | "onChange"> & {
    value?: Date;
    onChange: (date: Date | undefined) => void;
    placeholder?: string;
};

function CalendarCaption({calendarMonth, className}: MonthCaptionProps) {
    const {goToMonth, dayPickerProps} = useDayPicker();
    const month = calendarMonth.date.getMonth();
    const year = calendarMonth.date.getFullYear();
    const startYear = dayPickerProps.startMonth!.getFullYear();
    const endYear = dayPickerProps.endMonth!.getFullYear();
    const months = Array.from({length: 12}, (_, index) => ({
        value: String(index), label: new Date(2000, index, 1).toLocaleDateString("en-GB", {month: "short"}),
    }));

    return (
        <div className={className}>
            <div className="flex gap-1">
                <Select value={String(month)} onValueChange={value => goToMonth(new Date(year, Number(value), 1))}>
                    <SelectTrigger aria-label="Calendar month" className="h-8 w-22 px-2"><SelectValue/></SelectTrigger>
                    <SelectContent>{months.map(option => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}</SelectContent>
                </Select>
                <Select value={String(year)} onValueChange={value => goToMonth(new Date(Number(value), month, 1))}>
                    <SelectTrigger aria-label="Calendar year" className="h-8 w-20 px-2"><SelectValue/></SelectTrigger>
                    <SelectContent>{Array.from({length: endYear - startYear + 1}, (_, index) => {
                        const value = String(endYear - index);
                        return <SelectItem key={value} value={value}>{value}</SelectItem>;
                    })}</SelectContent>
                </Select>
            </div>
        </div>
    );
}

function DatePicker({value, onChange, placeholder = "Pick a date", className, ...props}: DatePickerProps) {
    const [open, setOpen] = useState(false);
    const currentYear = new Date().getFullYear();
    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button type="button" variant="clear" size="sm" {...props} className={cn(
                    "h-9 w-full min-w-0 justify-between border border-tertiary-300 px-3 text-left text-sm font-normal outline-none focus-visible:border-primary-500 data-[state=open]:border-primary-500 dark:border-tertiary-700 dark:focus-visible:border-primary-500 dark:data-[state=open]:border-primary-500",
                    value ? "text-tertiary-950 dark:text-white" : "text-tertiary-600 dark:text-tertiary-400",
                    "aria-invalid:border-primary-500 dark:aria-invalid:border-primary-500",
                    className,
                )}>
                    <span className="truncate">{value ? value.toLocaleDateString("en-GB", {day: "numeric", month: "short", year: "numeric"}) : placeholder}</span>
                    <MdCalendarToday className="size-4 shrink-0 text-tertiary-600 dark:text-tertiary-400"/>
                </Button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-auto p-0" aria-label={`${props["aria-label"] ?? "Date"} calendar`}>
                <Calendar mode="single" selected={value} defaultMonth={value} autoFocus
                    startMonth={new Date(Math.min(1900, value?.getFullYear() ?? 1900), 0)}
                    endMonth={new Date(Math.max(currentYear + 10, value?.getFullYear() ?? currentYear), 11)}
                    components={{MonthCaption: CalendarCaption}}
                    onSelect={date => {onChange(date); setOpen(false);}}/>
            </PopoverContent>
        </Popover>
    );
}

export {DatePicker};
