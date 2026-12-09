"use client";

import type {FC} from "react";
import type {RuleConfig, RuleType} from "@/types/rule";
import {GENRE_OPTIONS, LANGUAGE_OPTIONS, MODE_LABELS} from "@/lib/queue-rules";
import {ChipsInput} from "@/components/ui/chips-input";
import {Between, ChipToggles, LengthInput, NumberInput, type Option, SimpleSelect} from "@/components/new/rules/editors/fields";

const num = (value: unknown): number | undefined => (
    typeof value === "number" && Number.isFinite(value) ? value : undefined
);
const list = <T, >(value: unknown): T[] => Array.isArray(value) ? value as T[] : [];

export const MODE_OPTIONS: Array<Option<string>> = Object.entries(MODE_LABELS).map(([value, label]) => ({value, label}));

const ANY_ALL: Array<Option<string>> = [
    {value: "any", label: "any difficulty"},
    {value: "all", label: "every difficulty"},
];
const STAR_LOGIC: Array<Option<string>> = [
    ...ANY_ALL,
    {value: "max", label: "hardest difficulty"},
    {value: "min", label: "easiest difficulty"},
];
const LENGTH_LOGIC: Array<Option<string>> = [
    {value: "max", label: "longest difficulty"},
    {value: "min", label: "shortest difficulty"},
    {value: "all", label: "every difficulty"},
];
const BPM_LOGIC: Array<Option<string>> = [...ANY_ALL, {value: "avg", label: "on average"}];
const PERIODS: Array<Option<string>> = ["day", "week", "month", "year"].map(value => ({value, label: value}));
const WAIT_UNITS = [
    {value: "minutes", label: "minutes", seconds: 60},
    {value: "hours", label: "hours", seconds: 3_600},
    {value: "days", label: "days", seconds: 86_400},
];
const ALLOWED: Array<Option<string>> = [
    {value: "no", label: "not allowed"},
    {value: "yes", label: "allowed"},
];

interface RuleFieldsProps {
    type: RuleType;
    config: RuleConfig;
    onChange: (config: RuleConfig) => void;
}

/** The settings of one rule, laid out to sit in a row and wrap when it must. */
export const RuleFields: FC<RuleFieldsProps> = ({type, config, onChange}) => {
    // An emptied field is dropped from the settings, which the backend reads as "no limit".
    const set = (key: string, value: unknown) => {
        const next = {...config};
        if (value === undefined) delete next[key];
        else next[key] = value;
        onChange(next);
    };

    const range = (minKey: string, maxKey: string, name: string, options: {length?: boolean; step?: number; max?: number} = {}) => {
        const Input = options.length ? LengthInput : NumberInput;

        return (
            <>
                <Input value={num(config[minKey])} onChange={value => set(minKey, value)} ariaLabel={`Lowest ${name}`}
                    step={options.step} max={options.max}/>
                <Between>to</Between>
                <Input value={num(config[maxKey])} onChange={value => set(maxKey, value)} ariaLabel={`Highest ${name}`}
                    step={options.step} max={options.max}/>
            </>
        );
    };
    const logic = (options: Array<Option<string>>, fallback: string) => (
        <SimpleSelect value={String(config.logic ?? fallback)} onChange={value => set("logic", value)} options={options} ariaLabel="Applies to"/>
    );

    switch (type) {
        case "rate_limit":
            return (
                <>
                    <NumberInput value={num(config.max_requests)} onChange={value => set("max_requests", Math.max(1, value ?? 1))}
                        min={1} ariaLabel="Requests allowed" placeholder="1"/>
                    <Between>per person each</Between>
                    <SimpleSelect value={PERIODS.some(period => period.value === config.period) ? String(config.period) : "week"}
                        onChange={value => set("period", value)} options={PERIODS} ariaLabel="Period"/>
                </>
            );
        case "cooldown": {
            const seconds = num(config.cooldown_seconds) ?? 3_600;
            const unit = [...WAIT_UNITS].reverse().find(item => seconds % item.seconds === 0) ?? WAIT_UNITS[0];

            return (
                <>
                    <NumberInput value={seconds / unit.seconds} min={1} ariaLabel="Wait" placeholder="1"
                        onChange={value => set("cooldown_seconds", Math.max(1, Math.round(value ?? 1)) * unit.seconds)}/>
                    <SimpleSelect value={unit.value} ariaLabel="Unit" options={WAIT_UNITS}
                        onChange={value => set("cooldown_seconds", Math.round(seconds / unit.seconds) * (WAIT_UNITS.find(item => item.value === value)?.seconds ?? 60))}/>
                    <Between>between a person&apos;s requests</Between>
                </>
            );
        }
        case "blacklist":
            return (
                <div className="min-w-48 flex-1">
                    <ChipsInput integerOnly value={list<number>(config.target).map(String)} aria-label="Blocked user IDs"
                        placeholder="osu! user ID" onValueChange={values => set("target", values.map(Number))}/>
                </div>
            );
        case "beatmap_star_rating":
            return <>{range("min", "max", "star rating", {step: 0.1})}{logic(STAR_LOGIC, "any")}</>;
        case "beatmap_ar_range":
        case "beatmap_od_range":
        case "beatmap_hp_range":
        case "beatmap_cs_range":
            return <>{range("min", "max", "value", {step: 0.1, max: 11})}{logic(ANY_ALL, "any")}</>;
        case "beatmap_drain_range":
            return <>{range("min", "max", "drain time", {length: true})}{logic(ANY_ALL, "any")}</>;
        case "beatmap_bpm":
            return <>{range("min_bpm", "max_bpm", "BPM")}{logic(BPM_LOGIC, "any")}</>;
        case "beatmap_duration":
            return <>{range("min_seconds", "max_seconds", "length", {length: true})}{logic(LENGTH_LOGIC, "max")}</>;
        case "beatmap_length":
            return (
                <>
                    <Between>drain</Between>{range("min_hit_length", "max_hit_length", "drain time", {length: true})}
                    <Between>total</Between>{range("min_total_length", "max_total_length", "total length", {length: true})}
                    {logic(ANY_ALL, "any")}
                </>
            );
        case "beatmap_difficulty_count":
            return <>{range("min", "max", "number of difficulties")}<Between>difficulties</Between></>;
        case "beatmap_mode":
            return <ChipToggles options={MODE_OPTIONS} value={list<string>(config.allowed_modes)} required
                onChange={value => set("allowed_modes", value)} ariaLabel="Allowed game modes"/>;
        case "beatmap_genre":
            return <ChipToggles options={GENRE_OPTIONS} value={list<number>(config.genre_ids)} required
                onChange={value => set("genre_ids", value)} ariaLabel="Allowed genres"/>;
        case "beatmap_language":
            return <ChipToggles options={LANGUAGE_OPTIONS} value={list<number>(config.language_ids)} required
                onChange={value => set("language_ids", value)} ariaLabel="Allowed languages"/>;
        case "beatmap_storyboard":
        case "beatmap_video":
            return <SimpleSelect value={config.allowed === false ? "no" : "yes"} options={ALLOWED} ariaLabel="Allowed"
                onChange={value => set("allowed", value === "yes")}/>;
        case "beatmap_tags":
            return (
                <>
                    <div className="min-w-48 flex-1">
                        <ChipsInput integerOnly value={list<number>(config.tag_ids).map(String)} aria-label="Tag IDs"
                            placeholder="Tag ID" onValueChange={values => set("tag_ids", values.map(Number))}/>
                    </div>
                    <SimpleSelect value={String(config.logic ?? "any")} ariaLabel="Match"
                        options={[{value: "any", label: "any of them"}, {value: "all", label: "all of them"}]}
                        onChange={value => set("logic", value)}/>
                </>
            );
        case "never_ranked":
            return (
                <>
                    <Between>in</Between>
                    <SimpleSelect value={String(config.ruleset ?? "osu")} options={MODE_OPTIONS} ariaLabel="Game mode"
                        onChange={value => set("ruleset", value)}/>
                </>
            );
        case "unique_artist_title":
            return <Between>No settings</Between>;
        case "composite":
            return <Between>Edited as a group</Between>;
    }
};
