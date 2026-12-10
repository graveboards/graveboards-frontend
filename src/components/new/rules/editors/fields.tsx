"use client";

import {type FC, type ReactNode, useEffect, useState} from "react";
import {cn} from "@/lib/utils";
import {formatLength} from "@/lib/queue-rules";
import {Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue} from "@/components/ui/select";

export const inputClassName = cn(
    "h-9 rounded-md border border-tertiary-300 bg-transparent px-2 text-sm outline-hidden transition-colors",
    "focus:border-primary-500 focus:bg-tertiary-100 dark:border-tertiary-700 dark:focus:bg-tertiary-800",
    "placeholder:text-tertiary-500",
);

interface NumberInputProps {
    value: number | undefined;
    onChange: (value: number | undefined) => void;
    ariaLabel: string;
    min?: number;
    max?: number;
    step?: number;
    placeholder?: string;
    className?: string;
}

/** A number that may be left empty, which means "no limit". */
export const NumberInput: FC<NumberInputProps> = ({value, onChange, ariaLabel, min = 0, max, step = 1, placeholder = "Any", className}) => (
    <input type="number" inputMode="decimal" aria-label={ariaLabel} min={min} max={max} step={step} placeholder={placeholder}
        value={value ?? ""}
        onChange={event => {
            const next = event.target.value === "" ? undefined : Number(event.target.value);
            onChange(next === undefined || Number.isNaN(next) ? undefined : next);
        }}
        className={cn(inputClassName, "w-18", className)}/>
);

const parseLength = (text: string): number | undefined => {
    const trimmed = text.trim();
    if (!trimmed) return undefined;

    const match = trimmed.match(/^(\d+)(?::([0-5]?\d))?$/);
    if (!match) return undefined;

    // "3" reads as three minutes; "3:30" as three and a half.
    return Number(match[1]) * 60 + Number(match[2] ?? 0);
};

/** A length typed as minutes:seconds and kept in seconds. */
export const LengthInput: FC<NumberInputProps> = ({value, onChange, ariaLabel, placeholder = "Any", className}) => {
    const [text, setText] = useState(value === undefined ? "" : formatLength(value));

    useEffect(() => {
        setText(value === undefined ? "" : formatLength(value));
    }, [value]);

    return (
        <input type="text" inputMode="numeric" aria-label={ariaLabel} placeholder={placeholder} value={text}
            onChange={event => setText(event.target.value)}
            onBlur={() => {
                const next = parseLength(text);
                // A typo puts back the last value instead of quietly removing the limit.
                if (next === undefined && text.trim()) {
                    setText(value === undefined ? "" : formatLength(value));
                    return;
                }
                onChange(next);
                setText(next === undefined ? "" : formatLength(next));
            }}
            onKeyDown={event => {
                if (event.key === "Enter") event.currentTarget.blur();
            }}
            className={cn(inputClassName, "w-18", className)}/>
    );
};

export interface Option<T extends string | number> {
    value: T;
    label: string;
}

interface SimpleSelectProps<T extends string> {
    value: T;
    onChange: (value: T) => void;
    ariaLabel: string;
    options?: Array<Option<T>>;
    /** Options under headings, used instead of `options`. */
    groups?: Array<{label: string; options: Array<Option<T>>}>;
    className?: string;
}

export const SimpleSelect = <T extends string, >({value, onChange, ariaLabel, options, groups, className}: SimpleSelectProps<T>) => (
    <Select value={value} onValueChange={next => onChange(next as T)}>
        <SelectTrigger aria-label={ariaLabel} className={className}>
            <SelectValue/>
        </SelectTrigger>
        <SelectContent>
            {options?.map(option => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}
            {groups?.map(group => (
                <SelectGroup key={group.label}>
                    <SelectLabel>{group.label}</SelectLabel>
                    {group.options.map(option => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}
                </SelectGroup>
            ))}
        </SelectContent>
    </Select>
);

export const chipClassName = (selected: boolean) => cn(
    "inline-flex h-8 cursor-pointer items-center rounded-full border px-3 text-sm font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary-500",
    selected
        ? "border-primary-500 bg-primary-500 text-white"
        : "border-tertiary-300 text-tertiary-700 hover:bg-tertiary-100 dark:border-tertiary-700 dark:text-tertiary-300 dark:hover:bg-tertiary-800",
);

interface ChipTogglesProps<T extends string | number> {
    options: Array<Option<T>>;
    value: T[];
    onChange: (value: T[]) => void;
    ariaLabel: string;
    /** Keeps at least one chip selected. */
    required?: boolean;
}

/** Several of a small set, as chips that switch on and off. */
export const ChipToggles = <T extends string | number, >({options, value, onChange, ariaLabel, required = false}: ChipTogglesProps<T>) => (
    <div role="group" aria-label={ariaLabel} className="flex flex-wrap gap-1.5">
        {options.map(option => {
            const selected = value.includes(option.value);

            return (
                <button key={option.value} type="button" aria-pressed={selected} className={chipClassName(selected)}
                    onClick={() => {
                        if (selected && required && value.length === 1) return;
                        onChange(selected ? value.filter(item => item !== option.value) : [...value, option.value]);
                    }}>
                    {option.label}
                </button>
            );
        })}
    </div>
);

export const Between: FC<{children: ReactNode}> = ({children}) => (
    <span className="text-sm text-tertiary-600 dark:text-tertiary-400">{children}</span>
);
