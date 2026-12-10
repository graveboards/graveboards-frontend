"use client";

import {type FC, useEffect, useRef, useState} from "react";
import toast from "react-hot-toast";
import {FaCircleNotch} from "react-icons/fa6";
import {MdAdd, MdDeleteOutline, MdEdit, MdErrorOutline, MdSave, MdVisibility, MdVisibilityOff} from "react-icons/md";
import {cn} from "@/lib/utils";
import type {QueueRule, RuleConfig, RuleType} from "@/types/rule";
import {RULE_TYPES} from "@/types/rule";
import {defaultRuleConfig, describeRule, RULE_CATALOG, RULE_CATEGORY_LABELS, type RuleCategory} from "@/lib/queue-rules";
import {saveQueueRules, useQueueRules} from "@/hooks/use-queue-rules";
import {Switch} from "@/components/ui/switch";
import {Button} from "@/components/ui/button";
import {Popover, PopoverContent, PopoverTrigger} from "@/components/ui/popover";
import {Tooltip, TooltipContent, TooltipTrigger} from "@/components/ui/tooltip";
import {RuleFields} from "@/components/new/rules/editors/rule-fields";

// Combined rules are built elsewhere, so they can be kept and switched but not added here.
const CATEGORIES: RuleCategory[] = ["requesters", "difficulty", "song", "lookups"];
// These have nothing to set, so they get no edit button.
const NO_SETTINGS: readonly RuleType[] = ["unique_artist_title", "composite"];

const RANGE_KEYS: Partial<Record<RuleType, string[]>> = {
    beatmap_star_rating: ["min", "max"],
    beatmap_ar_range: ["min", "max"],
    beatmap_od_range: ["min", "max"],
    beatmap_hp_range: ["min", "max"],
    beatmap_cs_range: ["min", "max"],
    beatmap_drain_range: ["min", "max"],
    beatmap_difficulty_count: ["min", "max"],
    beatmap_bpm: ["min_bpm", "max_bpm"],
    beatmap_duration: ["min_seconds", "max_seconds"],
    beatmap_length: ["min_hit_length", "max_hit_length", "min_total_length", "max_total_length"],
};
const LIST_KEYS: Partial<Record<RuleType, string>> = {blacklist: "target", beatmap_tags: "tag_ids"};

/** Why a rule cannot be saved yet, or null when it can. */
const ruleProblem = (type: RuleType, config: RuleConfig): string | null => {
    const range = RANGE_KEYS[type];
    if (range && range.every(key => typeof config[key] !== "number")) return "Set at least one limit.";

    const listKey = LIST_KEYS[type];
    if (listKey && !(Array.isArray(config[listKey]) && config[listKey].length)) return "Add at least one entry.";

    return null;
};

const compareText = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/** Like the backend, sorts keys and list items at every depth, so their order does not matter. */
const canonical = (value: unknown): unknown => {
    if (Array.isArray(value)) {
        return value.map(canonical)
            .map(item => [JSON.stringify(item), item] as const)
            .sort(([a], [b]) => compareText(a, b))
            .map(([, item]) => item);
    }
    if (value && typeof value === "object") {
        return Object.fromEntries(Object.entries(value).sort(([a], [b]) => compareText(a, b)).map(([key, item]) => [key, canonical(item)]));
    }
    return value;
};

/** Settings as text in a fixed order. */
const configKey = (config: unknown): string => JSON.stringify(canonical(config));

/** Like the backend, a rule with the same type and settings as another is a duplicate, whether it is on or shown. */
const duplicateKey = (type: RuleType, config: RuleConfig) => `${type}:${configKey(config)}`;

// Only what the owner can change counts.
const ruleKey = ({id, type, config, is_active, is_public}: QueueRule) => JSON.stringify([id, type, is_active, is_public, configKey(config)]);
const sameRules = (a: QueueRule[], b: QueueRule[]) => (
    a.length === b.length && a.every((rule, index) => ruleKey(rule) === ruleKey(b[index]))
);

let draftCount = 0;

/** A rule added here gets a negative id until it is saved. */
const draftRule = (queueId: number, type: RuleType): QueueRule => ({
    id: -(++draftCount),
    queue_id: queueId,
    type,
    config: defaultRuleConfig(type),
    is_active: true,
    // Blocked users are nobody else's business.
    is_public: type !== "blacklist",
});

const iconButtonClassName = cn(
    "flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-tertiary-600 transition-colors outline-none",
    "hover:bg-tertiary-100 hover:text-tertiary-900 focus-visible:ring-2 focus-visible:ring-primary-500",
    "dark:text-tertiary-400 dark:hover:bg-tertiary-800 dark:hover:text-white",
);

/** The "Request rules" section of queue settings: each rule as a sentence, added from a catalog grouped by topic. */
export const QueueRulesSettings: FC<{queueId: number}> = ({queueId}) => {
    const {rules: savedRules, loaded, error} = useQueueRules(queueId);
    const [draft, setDraft] = useState<QueueRule[]>([]);
    const [editingId, setEditingId] = useState<number>();
    const [adding, setAdding] = useState(false);
    const [saving, setSaving] = useState(false);
    const [saveError, setSaveError] = useState<string | null>(null);
    const dirty = !sameRules(draft, savedRules);
    // Set once the owner changes something, so a refetch does not throw their edits away.
    const touchedRef = useRef(false);

    // Follow the saved rules until the owner starts changing them.
    useEffect(() => {
        if (!touchedRef.current) setDraft(savedRules);
    }, [savedRules]);

    const change = (next: QueueRule[]) => {
        // The saved list replaces the draft when the save ends, so edits made meanwhile would be lost.
        if (saving) return;

        touchedRef.current = true;
        setDraft(next);
        setSaveError(null);
    };
    const update = (target: QueueRule, next: Partial<QueueRule>) => (
        change(draft.map(rule => rule.id === target.id ? {...rule, ...next} : rule))
    );
    const taken = new Set(draft.map(rule => duplicateKey(rule.type, rule.config)));
    // Adding a type is blocked when its starting settings would copy a rule already in the list.
    const alreadyAdded = (type: RuleType) => taken.has(duplicateKey(type, defaultRuleConfig(type)));
    const add = (type: RuleType) => {
        // The catalog can still be open when a refresh fails.
        if (!loaded || error || alreadyAdded(type)) return;

        const rule = draftRule(queueId, type);

        change([...draft, rule]);
        setEditingId(NO_SETTINGS.includes(type) ? undefined : rule.id);
        setAdding(false);
    };

    // The first of two equal rules stays clean; every later copy is flagged.
    const seen = new Set<string>();
    const problems = new Map(draft.flatMap(rule => {
        const key = duplicateKey(rule.type, rule.config);
        const problem = seen.has(key) ? "Same as another rule. Change it or remove it." : ruleProblem(rule.type, rule.config);

        seen.add(key);
        return problem ? [[rule.id, problem] as const] : [];
    }));

    const save = async () => {
        if (problems.size) {
            setEditingId(problems.keys().next().value);
            setSaveError("Fix the rules marked in red first.");
            return;
        }

        setSaving(true);
        const result = await saveQueueRules(queueId, draft);
        setSaving(false);

        if (!result.ok) {
            setSaveError(result.message);
            toast.error(result.message);
            return;
        }

        touchedRef.current = false;
        setDraft(result.rules);
        setEditingId(undefined);
        setSaveError(null);
        toast.success("Rules saved.");
    };
    const discard = () => {
        touchedRef.current = false;
        setDraft(savedRules);
        setEditingId(undefined);
        setSaveError(null);
    };

    return (
        <section id="request-rules" className="flex scroll-mt-32 flex-col gap-4 rounded-xl bg-tertiary-50 px-6 py-5 dark:bg-tertiary-900">
            <header className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex flex-col gap-1">
                    <h2 className="text-lg font-semibold">Request rules</h2>
                    <p className="text-sm text-tertiary-600 dark:text-tertiary-400">
                        Requests that break a rule that is switched on are turned away.
                    </p>
                </div>
                {/* Saving replaces every rule, so nothing can be added to a list that failed to load. */}
                <Popover open={adding} onOpenChange={setAdding}>
                    <PopoverTrigger asChild>
                        <Button rounded="lg" size="sm" disabled={!loaded || error}><MdAdd className="size-5" aria-hidden="true"/>Add rule</Button>
                    </PopoverTrigger>
                    <PopoverContent align="end" className="max-h-[min(34rem,var(--radix-popover-content-available-height))] w-88 max-w-[calc(100vw-2rem)] overflow-y-auto p-4">
                        <div className="flex flex-col gap-3">
                            {CATEGORIES.map(category => (
                                <div key={category}>
                                    <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-tertiary-600 dark:text-tertiary-400">
                                        {RULE_CATEGORY_LABELS[category]}
                                    </div>
                                    <div className="flex flex-wrap gap-1.5">
                                        {RULE_TYPES.filter(type => RULE_CATALOG[type].category === category).map(type => {
                                            const Icon = RULE_CATALOG[type].icon;
                                            const added = alreadyAdded(type);

                                            return (
                                                <button key={type} type="button" onClick={() => add(type)} disabled={added}
                                                    title={added ? "Already added" : undefined}
                                                    className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-tertiary-300 px-3 text-sm font-semibold transition-colors outline-none hover:border-primary-500 hover:bg-primary-500/10 focus-visible:ring-2 focus-visible:ring-primary-500 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-tertiary-300 disabled:hover:bg-transparent dark:border-tertiary-700 dark:disabled:hover:border-tertiary-700">
                                                    <Icon className="size-4 text-tertiary-600 dark:text-tertiary-400" aria-hidden="true"/>
                                                    {RULE_CATALOG[type].label}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </PopoverContent>
                </Popover>
            </header>

            {!loaded ? (
                <p className="mt-2 flex items-center gap-2 text-sm text-tertiary-600 dark:text-tertiary-400" role="status">
                    <FaCircleNotch className="size-4 animate-spin" aria-hidden="true"/>
                    Loading rules…
                </p>
            ) : error ? (
                <p className="mt-2 flex items-center gap-1.5 text-sm text-red-500" role="alert">
                    <MdErrorOutline className="size-4" aria-hidden="true"/>
                    Could not load the rules.
                </p>
            ) : draft.length === 0 ? (
                <p className="mt-2 rounded-lg border border-dashed border-tertiary-300 px-4 py-6 text-center text-sm text-tertiary-600 dark:border-tertiary-700 dark:text-tertiary-400">
                    No rules. Any map can be requested.
                </p>
            ) : (
                <ul className="-mb-2 flex flex-col">
                    {draft.map(rule => {
                        const {icon: Icon, label, sentence} = describeRule(rule);
                        const editing = editingId === rule.id;
                        const problem = problems.get(rule.id);

                        return (
                            <li key={rule.id} className="border-t border-tertiary-200 first:border-t-0 dark:border-tertiary-800">
                                <div className="flex min-h-14 flex-wrap items-center gap-x-3 gap-y-1 py-2">
                                    <Switch checked={rule.is_active} onCheckedChange={on => update(rule, {is_active: on})}
                                        aria-label={`${label}: ${rule.is_active ? "on" : "off"}`}/>
                                    <Icon className={cn("size-5 shrink-0 text-tertiary-600 dark:text-tertiary-400", !rule.is_active && "opacity-50")} aria-hidden="true"/>
                                    {/* Below sm the actions wrap onto their own line so the sentence keeps its width. */}
                                    <div className={cn("min-w-0 shrink grow basis-[calc(100%-76px)] sm:basis-0", !rule.is_active && "opacity-50")}>
                                        <div className="text-sm font-semibold">{sentence}</div>
                                        <div className={cn("text-xs", problem ? "text-red-500" : "text-tertiary-600 dark:text-tertiary-400")}>
                                            {problem ? `${label}: ${problem}` : label}
                                        </div>
                                    </div>
                                    <div className="ml-auto flex items-center gap-3">
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <button type="button" className={iconButtonClassName} aria-pressed={!rule.is_public}
                                                    aria-label={rule.is_public ? "Shown to requesters" : "Hidden from requesters"}
                                                    onClick={() => update(rule, {is_public: !rule.is_public})}>
                                                    {rule.is_public ? <MdVisibility className="size-5" aria-hidden="true"/> : <MdVisibilityOff className="size-5" aria-hidden="true"/>}
                                                </button>
                                            </TooltipTrigger>
                                            <TooltipContent>{rule.is_public ? "Shown to requesters" : "Hidden from requesters"}</TooltipContent>
                                        </Tooltip>
                                        {NO_SETTINGS.includes(rule.type) ? <span className="size-8 shrink-0" aria-hidden="true"/> : (
                                            <button type="button" className={cn(iconButtonClassName, editing && "bg-tertiary-100 text-tertiary-900 dark:bg-tertiary-800 dark:text-white")}
                                                aria-label={`Edit ${label}`} aria-expanded={editing}
                                                onClick={() => setEditingId(editing ? undefined : rule.id)}>
                                                <MdEdit className="size-5" aria-hidden="true"/>
                                            </button>
                                        )}
                                        <button type="button" className={iconButtonClassName} aria-label={`Delete ${label}`}
                                            onClick={() => change(draft.filter(item => item.id !== rule.id))}>
                                            <MdDeleteOutline className="size-5" aria-hidden="true"/>
                                        </button>
                                    </div>
                                </div>
                                {editing && (
                                    <div className="mb-3 ml-11 flex flex-wrap items-center gap-2 rounded-lg bg-tertiary-100 px-3 py-2 dark:bg-tertiary-850">
                                        <RuleFields type={rule.type} config={rule.config} onChange={config => update(rule, {config})}/>
                                    </div>
                                )}
                            </li>
                        );
                    })}
                </ul>
            )}

            {(dirty || saveError) && (
                <div className="flex flex-wrap items-center justify-end gap-3">
                    {saveError && (
                        <span className="mr-auto flex items-center gap-1.5 text-xs text-red-500" role="alert">
                            <MdErrorOutline className="size-4" aria-hidden="true"/>
                            {saveError}
                        </span>
                    )}
                    <Button type="button" rounded="lg" variant="clear" disabled={saving || !dirty} onClick={discard}>
                        Discard
                    </Button>
                    <Button type="button" rounded="lg" disabled={saving || !dirty} onClick={() => void save()}>
                        {saving ? <FaCircleNotch className="size-4 animate-spin" aria-hidden="true"/> : <MdSave className="size-4" aria-hidden="true"/>}
                        {saving ? "Saving..." : "Save rules"}
                    </Button>
                </div>
            )}
        </section>
    );
};
