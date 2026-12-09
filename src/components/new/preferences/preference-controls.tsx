"use client";

import {useId, type ReactNode} from "react";
import * as Slider from "@radix-ui/react-slider";
import type {IconType} from "react-icons";
import {Switch} from "@/components/ui/switch";
import {cn} from "@/lib/utils";

interface PreferenceRowProps {
    label: string;
    description?: string;
    labelId?: string;
    /** Puts the control under the label instead of beside it. */
    stacked?: boolean;
    /** Does the same on phones only, for controls too wide to share a line there. */
    stackedOnPhone?: boolean;
    children: ReactNode;
}

export const PreferenceRow = ({label, description, labelId, stacked = false, stackedOnPhone = false, children}: PreferenceRowProps) => (
    <div
        className={cn(
            "flex min-w-0 justify-between gap-x-4 gap-y-2 py-2",
            stacked ? "flex-col" : "flex-wrap items-center",
            !stacked && stackedOnPhone && "flex-col items-stretch sm:flex-row sm:items-center",
        )}
    >
        {/* The minimum widths wrap the control under the label instead of squeezing the text. */}
        <div className={cn("flex-1", description ? "min-w-40" : "min-w-fit")}>
            <div id={labelId} className="text-sm font-semibold">{label}</div>
            {description && (
                <div className="text-xs text-tertiary-600 dark:text-tertiary-400">{description}</div>
            )}
        </div>
        {children}
    </div>
);

interface SwitchPreferenceProps {
    icon: IconType;
    label: string;
    description?: string;
    checked: boolean;
    disabled?: boolean;
    onChange: (checked: boolean) => void;
}

export const SwitchPreference = ({icon, label, description, checked, disabled, onChange}: SwitchPreferenceProps) => {
    const id = useId();

    return (
        <PreferenceRow label={label} description={description} labelId={id}>
            <Switch icon={icon} aria-labelledby={id} checked={checked} disabled={disabled} onCheckedChange={onChange}/>
        </PreferenceRow>
    );
};

interface ChoicePreferenceProps<T extends string | number> {
    label: string;
    description?: string;
    value: T;
    options: ReadonlyArray<{value: T; label: string; icon?: IconType}>;
    stacked?: boolean;
    disabled?: boolean;
    onChange: (value: T) => void;
}

export const ChoicePreference = <T extends string | number>({
    label, description, value, options, stacked, disabled = false, onChange,
}: ChoicePreferenceProps<T>) => {
    const id = useId();

    return (
        <PreferenceRow label={label} description={description} labelId={id} stacked={stacked} stackedOnPhone>
            <div
                role="group"
                aria-labelledby={id}
                aria-disabled={disabled || undefined}
                className={cn(
                    "flex max-w-full gap-1 rounded-lg bg-tertiary-100 p-1 dark:bg-tertiary-800",
                    disabled && "opacity-50",
                )}
            >
                {options.map((option) => (
                    <button
                        key={option.value}
                        type="button"
                        disabled={disabled}
                        aria-pressed={value === option.value}
                        onClick={() => onChange(option.value)}
                        className={cn(
                            "flex h-8 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 disabled:cursor-not-allowed",
                            value === option.value
                                ? "bg-white font-bold text-primary-600 shadow-sm dark:bg-primary-500 dark:text-white"
                                : "text-tertiary-650 enabled:hover:bg-white/70 dark:text-tertiary-200 dark:enabled:hover:bg-tertiary-700",
                        )}
                    >
                        {option.icon && <option.icon aria-hidden="true" className="size-4 shrink-0"/>}
                        {option.label}
                    </button>
                ))}
            </div>
        </PreferenceRow>
    );
};

interface SliderPreferenceProps {
    label: string;
    value: number;
    min?: number;
    max: number;
    step: number;
    formatValue?: (value: number) => string;
    onChange: (value: number) => void;
}

/** A slider with a formatted value readout (defaults to a 0-based percentage). */
export const SliderPreference = ({
    label,
    value,
    min = 0,
    max,
    step,
    formatValue = (current) => `${Math.round(current * 100)}%`,
    onChange,
}: SliderPreferenceProps) => (
    <PreferenceRow label={label}>
        <div className="flex w-48 max-w-full items-center gap-2">
            <Slider.Root
                min={min}
                max={max}
                step={step}
                value={[value]}
                onValueChange={(values) => onChange(values[0])}
                className="relative flex h-6 min-w-0 grow touch-none select-none items-center"
            >
                <Slider.Track className="relative h-1 grow rounded-full bg-tertiary-300 dark:bg-tertiary-700">
                    <Slider.Range className="absolute h-full rounded-full bg-primary-500"/>
                </Slider.Track>
                <Slider.Thumb
                    aria-label={label}
                    className="block size-4 rounded-full bg-primary-500 focus-visible:outline-2 focus-visible:outline-offset-2"
                />
            </Slider.Root>
            <output className="w-12 shrink-0 text-right text-sm tabular-nums">{formatValue(value)}</output>
        </div>
    </PreferenceRow>
);
