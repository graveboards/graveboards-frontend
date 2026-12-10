"use client";

import {useId, useRef, useState, type Dispatch, type SetStateAction, type ReactElement} from "react";
import {MdAdd, MdClose, MdDeleteOutline, MdFilterList, MdOutlineErrorOutline, MdUndo} from "react-icons/md";
import type {IconType} from "react-icons";
import {
    TbBracketsContain, TbBracketsOff, TbCircleDashed, TbEqual, TbEqualNot,
    TbMathEqualGreater, TbMathEqualLower, TbMathGreater, TbMathLower, TbRegex, TbRegexOff,
} from "react-icons/tb";
import {Accordion, AccordionContent, AccordionItem, AccordionTrigger} from "@/components/ui/accordion";
import RequestStatusBadge from "@/components/requests/request-status-badge";
import RequestStatusChip from "@/components/requests/request-status-chip";
import {Button} from "@/components/ui/button";
import {ChipsInput} from "@/components/ui/chips-input";
import {DatePicker} from "@/components/ui/date-picker";
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from "@/components/ui/select";
import {Switch} from "@/components/ui/switch";
import {UserLookupInput} from "@/components/new/users/user-lookup-input";
import {useLookupUsers} from "@/hooks/use-lookup-users";
import {cn} from "@/lib/utils";
import type {EndpointKey} from "@/types/endpoints";
import {ControlPopover, ControlSelect} from "./control-popover";
import {filterGroups, getFieldOperators, getOperatorLabel, usesUserLookup, type Choice, type FilterField, type FilterGroup, type Operator} from "./fields";
import {countFilterChanges, createFilterDraft, filterError, isFilterApplied, isScopedFilter, type DraftFilterCondition, type FilterCondition} from "./filter-state";
import {getEasyOperators, hasAdvancedConditions, isEasyField, setEasyChoices, updateEasyCondition} from "./easy-filter-state";
import {getFieldIcon} from "./filter-presentation";
import {FilterRangeControls} from "./filter-range-controls";
import BeatmapStatusBadge from "@/components/new/beatmapsets/details/beatmap-status-badge";
import RulesetIcon from "@/components/new/icons/rulesets";
import type {BeatmapsetSnapshotStatus, GameMode} from "@/types/beatmapset";
import type {RequestStatus} from "@/types/request";

const chipOperators: Record<Operator, string> = {
    eq: "=", neq: "≠", gt: ">", gte: "≥", lt: "<", lte: "≤",
    in: "in", not_in: "not in", is_null: "empty", regex: "matches", not_regex: "not matches",
};

const operatorIcons: Record<Operator, IconType> = {
    eq: TbEqual, neq: TbEqualNot, gt: TbMathGreater, gte: TbMathEqualGreater,
    lt: TbMathLower, lte: TbMathEqualLower, in: TbBracketsContain, not_in: TbBracketsOff,
    is_null: TbCircleDashed, regex: TbRegex, not_regex: TbRegexOff,
};

function FilterChoiceLabel({field, choice, onRemove}: {field: FilterField; choice: Choice; onRemove?: () => void}) {
    if (field.choiceBadge === "request-status") {
        const status = choice.value as RequestStatus;
        return onRemove
            ? <RequestStatusChip status={status} onRemove={onRemove}/>
            : <RequestStatusBadge status={status}/>;
    }
    if (onRemove) return <button type="button" aria-label={`Remove ${choice.label}`} onClick={onRemove}
        onPointerDown={event => event.preventDefault()}
        onKeyDown={event => {
            if (event.key === "Backspace" || event.key === "Delete") {
                event.preventDefault();
                onRemove();
            }
        }}
        className="inline-flex max-w-full items-center gap-1 rounded-full bg-tertiary-200 pr-1 pl-2 text-sm transition-opacity hover:opacity-80 active:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-400 dark:bg-tertiary-700">
        <span className="min-w-0 truncate"><FilterChoiceLabel field={field} choice={choice}/></span>
        <span className="flex size-5 shrink-0 items-center justify-center"><MdClose aria-hidden="true"/></span>
    </button>;
    if (field.choiceBadge === "beatmap-status") return <BeatmapStatusBadge status={String(choice.value) as BeatmapsetSnapshotStatus} size="sm"/>;
    if (field.choiceBadge === "ruleset") return <span className="inline-flex items-center gap-2"><RulesetIcon ruleset={String(choice.value) as GameMode} decorative/>{choice.label}</span>;
    return choice.label;
}

function FilterCheckboxes({field, values, onChange, multiple = true}: {
    field: FilterField;
    values: string[];
    onChange: (values: string[]) => void;
    multiple?: boolean;
}) {
    return <div role="group" aria-label={field.label} className="grid grid-cols-2 gap-x-3 gap-y-2 sm:grid-cols-3">
        {field.choices?.map(choice => {
            const value = String(choice.value);
            return <label key={value} className="flex min-h-8 cursor-pointer items-center gap-2 text-sm">
                <input type="checkbox" aria-label={`${field.label}: ${choice.label}`} checked={values.includes(value)}
                    className="size-4 shrink-0 accent-primary-500" onChange={event => onChange(event.target.checked
                        ? multiple ? [...values, value] : [value] : values.filter(selected => selected !== value))}/>
                <FilterChoiceLabel field={field} choice={choice}/>
            </label>;
        })}
    </div>;
}

function FilterValue({field, condition, enabled, onChange, onUserChange, placeholder}: {
    field: FilterField;
    condition: DraftFilterCondition;
    enabled: boolean;
    onChange: (value: string) => void;
    onUserChange: (value: string, userInput: string) => void;
    placeholder?: string;
}) {
    const id = useId();
    const selectRef = useRef<HTMLButtonElement>(null);
    const [touched, setTouched] = useState(false);
    const error = enabled && !condition.userInput?.trim() && (touched || condition.value.trim()) ? filterError(field, condition) : undefined;
    const isBoolean = field.type === "boolean" || condition.operator === "is_null";
    const isMultiple = condition.operator === "in" || condition.operator === "not_in";
    const selectedValues = condition.value ? condition.value.split(",") : [];
    const errorId = error ? `${id}-error` : undefined;

    return (
        <div className="min-w-0 flex-1">
            {isBoolean ? (
                <div className="flex h-9 items-center gap-3 px-1">
                    <Switch id={id} checked={condition.value === "true"} aria-label={`${field.label} value`}
                        aria-invalid={Boolean(error)} aria-describedby={`${id}-state${errorId ? ` ${errorId}` : ""}`}
                        onBlur={() => setTouched(true)} onCheckedChange={checked => onChange(String(checked))}/>
                    <label htmlFor={id} id={`${id}-state`} className="cursor-pointer text-sm">
                        {condition.value === "" ? "Any" : condition.value === "true" ? "Yes" : "No"}
                    </label>
                </div>
            ) : usesUserLookup(field, condition.operator) ? (
                <UserLookupInput aria-label={`${field.label} value`} aria-invalid={Boolean(error)} aria-describedby={errorId}
                    value={selectedValues} input={condition.userInput ?? ""} multiple={isMultiple}
                    onBlur={() => setTouched(true)} onValueChange={(values, input) => onUserChange(values.join(","), input)}/>
            ) : field.type === "date" ? (
                <DatePicker aria-label={`${field.label} value`} aria-invalid={Boolean(error)} aria-describedby={errorId}
                    value={condition.value ? new Date(`${condition.value}T00:00:00`) : undefined}
                    onChange={date => {
                        setTouched(true);
                        // Keep the local calendar date; the query serializer handles API timestamps.
                        onChange(date ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}` : "");
                    }}/>
            ) : field.choices && isMultiple ? (
                <Select multiple value={selectedValues} onValueChange={values => onChange(values.join(","))}>
                    <SelectTrigger ref={selectRef} aria-label={`${field.label} value`} aria-invalid={Boolean(error)} aria-describedby={errorId}
                        onBlur={() => setTouched(true)}
                        className={cn("w-full min-w-0", error && "border-primary-500 dark:border-primary-500")}
                        chips={selectedValues.length ? (
                            <span className="flex flex-wrap gap-1">
                                {field.choices.filter(choice => selectedValues.includes(String(choice.value))).map(choice => (
                                    <span key={choice.value} className="max-w-full">
                                        <FilterChoiceLabel field={field} choice={choice} onRemove={() => {
                                            onChange(selectedValues.filter(value => value !== String(choice.value)).join(","));
                                            selectRef.current?.focus();
                                        }}/>
                                    </span>
                                ))}
                            </span>
                        ) : null}>
                        <SelectValue placeholder="Choose…"/>
                    </SelectTrigger>
                    <SelectContent>
                        {field.choices.map(choice => (
                            <SelectItem key={choice.value} value={String(choice.value)} textValue={choice.label}>
                                <FilterChoiceLabel field={field} choice={choice}/>
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            ) : field.choices ? (
                <ControlSelect label={`${field.label} value`} value={condition.value} onChange={onChange}
                    invalid={Boolean(error)} describedBy={errorId} onBlur={() => setTouched(true)}
                    options={field.choices.map(choice => ({
                        value: String(choice.value), textValue: choice.label,
                        label: <FilterChoiceLabel field={field} choice={choice}/>,
                    }))}/>
            ) : isMultiple ? (
                <ChipsInput aria-label={`${field.label} value`} aria-invalid={Boolean(error)} aria-describedby={errorId}
                    integerOnly={field.integer}
                    value={selectedValues} onValueChange={values => onChange(values.join(","))} onBlur={() => setTouched(true)}/>
            ) : (
                <input aria-label={`${field.label} value`} aria-invalid={Boolean(error)} aria-describedby={errorId}
                    type={field.type === "number" ? "number" : "text"}
                    step={field.type === "number" ? field.integer ? 1 : "any" : undefined}
                    value={condition.value} onChange={event => onChange(event.target.value)} onBlur={() => setTouched(true)}
                    placeholder={placeholder ?? field.label}
                    className={cn(
                        "h-9 w-full min-w-0 rounded-md border border-tertiary-300 bg-transparent px-3 text-sm outline-none transition-colors placeholder:text-tertiary-600 focus:border-primary-500 focus:bg-tertiary-100 dark:border-tertiary-700 dark:placeholder:text-tertiary-400 dark:focus:border-primary-500 dark:focus:bg-tertiary-800",
                        error && "border-primary-500 dark:border-primary-500",
                    )}/>
            )}
            {error && <p id={errorId} className="mt-1.5 flex items-start gap-1 text-xs text-primary-500 dark:text-primary-400">
                <MdOutlineErrorOutline className="mt-0.5 shrink-0" aria-hidden="true"/>{error}
            </p>}
        </div>
    );
}

function FilterFieldEditor({field, conditions, onChange}: {
    field: FilterField;
    conditions: DraftFilterCondition[];
    onChange: (conditions: DraftFilterCondition[]) => void;
}) {
    const operators = getFieldOperators(field);
    const FieldIcon = getFieldIcon(field);
    // The first row is only a placeholder until edited; opening a group adds no filter.
    const rows: DraftFilterCondition[] = conditions.length ? conditions : [{id: field.path, path: field.path, operator: operators[0], value: ""}];
    const nextOperator = operators.find(operator => !rows.some(row => row.operator === operator));
    const update = (id: string, patch: Partial<DraftFilterCondition>) => {
        onChange(rows.map(row => row.id === id ? {...row, ...patch} : row));
    };

    return (
        <div className="min-w-0">
            {rows.map((condition, index) => (
                <div key={condition.id}
                    className="grid w-full grid-cols-[minmax(0,1fr)_minmax(0,1fr)_2rem_2rem] items-start gap-2 rounded-lg bg-transparent p-2 backdrop-blur-sm transition-colors duration-150 motion-reduce:transition-none sm:grid-cols-[14rem_minmax(0,1fr)_2rem_2rem] [&_[data-slot=select-trigger]]:shadow-none">
                    {index === 0 && (
                        <span className="col-span-2 flex min-h-8 items-center gap-1.5 font-semibold sm:col-span-4 sm:min-h-0">
                            {FieldIcon && <FieldIcon className="size-4 shrink-0" aria-hidden="true"/>}
                            {field.label}
                        </span>
                    )}
                    <ControlSelect label={`${field.label} operator`} value={condition.operator}
                        className={cn("col-start-1", index === 0 ? "row-start-2" : "row-start-1")}
                        onChange={value => {
                            const changesValueType = (value === "is_null") !== (condition.operator === "is_null");
                            const becomesSingleChoice = (field.choices || field.lookup) && value !== "in" && value !== "not_in";
                            update(condition.id, {
                                operator: value as Operator,
                                // Unresolved text would block Apply unseen once its input is gone.
                                userInput: changesValueType || (field.lookup && !usesUserLookup(field, value as Operator))
                                    ? undefined : condition.userInput,
                                value: changesValueType && field.type !== "boolean" ? ""
                                    : becomesSingleChoice ? condition.value.split(",")[0] : condition.value,
                            });
                        }}
                        options={operators.map(operator => {
                            const Icon = operatorIcons[operator];
                            return {
                                value: operator,
                                label: <span className="flex min-w-0 items-center gap-1">
                                    <Icon className="size-4 shrink-0" aria-hidden="true"/>
                                    <span className="truncate">{getOperatorLabel(field, operator)}</span>
                                </span>,
                                disabled: rows.some(row => row.id !== condition.id && row.operator === operator),
                            };
                        })}/>
                    <div className={cn("min-w-0 col-start-2 sm:col-span-1", index === 0 ? "col-span-3 row-start-2" : "col-span-2 row-start-1")}>
                        <FilterValue field={field} condition={condition} enabled={conditions.length > 0}
                            onUserChange={(value, userInput) => update(condition.id, {value, userInput})}
                            onChange={value => update(condition.id, {value})}/>
                    </div>
                    {index === 0 && (
                        <Button type="button" variant="clear" size="sm" className="col-start-3 row-start-1 mt-0.5 sm:row-start-2"
                            disabled={!conditions.length || !nextOperator} aria-label={`Add ${field.label} condition`}
                            onClick={() => nextOperator && onChange([...conditions, {id: crypto.randomUUID(), path: field.path, operator: nextOperator, value: ""}])}>
                            <MdAdd/>
                        </Button>
                    )}
                    <Button type="button" variant="destructive-clear" size="sm" disabled={!conditions.length}
                        className={cn("col-start-4 row-start-1 mt-0.5", index === 0 && "sm:row-start-2")}
                        aria-label={`Remove ${field.label} ${getOperatorLabel(field, condition.operator)} condition`}
                        onClick={() => onChange(conditions.filter(row => row.id !== condition.id))}>
                        <MdDeleteOutline/>
                    </Button>
                </div>
            ))}
            <FilterRangeControls field={field} conditions={conditions} onChange={onChange}/>
        </div>
    );
}

function EasyFilterFieldEditor({field, conditions, onChange, onAdvanced}: {
    field: FilterField;
    conditions: DraftFilterCondition[];
    onChange: (conditions: DraftFilterCondition[]) => void;
    onAdvanced: () => void;
}) {
    const operators = getEasyOperators(field);
    const advanced = hasAdvancedConditions(field, conditions);
    const range = operators.includes("gte");
    const FieldIcon = getFieldIcon(field);
    const visibleOperators = range ? operators.filter(operator => operator === "gte"
        || operator === (conditions.some(condition => condition.operator === "lt") ? "lt" : "lte")) : operators;

    return (
        <div className="min-w-0 space-y-2 p-2">
            <div className="flex items-center justify-between gap-2">
                <span className="flex min-h-8 items-center gap-1.5 font-semibold"><FieldIcon className="size-4 shrink-0" aria-hidden="true"/>{field.label}</span>
                {conditions.some(condition => condition.value.trim() || condition.userInput?.trim()) && <Button type="button" variant="clear" size="xs"
                    aria-label={`Clear ${field.label}`} onClick={() => onChange([])}>
                    <MdClose aria-hidden="true"/>
                </Button>}
            </div>
            {advanced ? (
                <button type="button" onClick={onAdvanced}
                    className="text-left text-sm text-primary-500 underline underline-offset-2">
                    Edit advanced conditions
                </button>
            ) : field.checkboxes ? (
                <FilterCheckboxes field={field} values={conditions.flatMap(condition => condition.value.split(",")).filter(Boolean)}
                    onChange={values => onChange(setEasyChoices(field, values))}/>
            ) : (
                <div className={cn("grid gap-2", range && "grid-cols-2")}>
                    {visibleOperators.map(operator => {
                        const saved = conditions.find(condition => condition.operator === operator);
                        const condition = saved ?? {id: `${field.path}-${operator}`, path: field.path, operator, value: ""};
                        const label = range ? field.type === "date"
                            ? operator === "gte" ? "From" : "Through"
                            : operator === "gte" ? "Minimum" : operator === "lt" ? "Under" : "Maximum" : undefined;
                        const change = (value: string, userInput?: string) => onChange(updateEasyCondition(field, conditions, operator, value, userInput));

                        return (
                            <div key={operator} className="min-w-0 space-y-1">
                                {label && <span className="text-xs text-tertiary-600 dark:text-tertiary-400">{label}</span>}
                                <FilterValue field={label ? {...field, label: `${field.label} ${label.toLowerCase()}`} : field}
                                        condition={condition} enabled={Boolean(saved)} placeholder={range ? "Any" : undefined}
                                        onChange={change} onUserChange={change}/>
                            </div>
                        );
                    })}
                </div>
            )}
            {!advanced && <FilterRangeControls field={field} conditions={conditions} onChange={onChange}/>}
        </div>
    );
}

export function ResourceFilters({endpointKey, scope, conditions, draft, onDraftChange, onApply, trigger}: {
    endpointKey: EndpointKey;
    scope?: object;
    conditions: FilterCondition[];
    draft: DraftFilterCondition[];
    onDraftChange: Dispatch<SetStateAction<DraftFilterCondition[]>>;
    onApply: (conditions: FilterCondition[]) => void;
    trigger?: ReactElement;
}) {
    const [open, setOpen] = useState(false);
    const [mode, setMode] = useState<"easy" | "advanced">("easy");
    const [expandedGroups, setExpandedGroups] = useState<string[]>([]);
    const changeOpen = (nextOpen: boolean) => {
        if (!nextOpen) {
            // Commit pending chip input before the panel unmounts, including on Escape.
            if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
            setExpandedGroups([]);
        }
        setOpen(nextOpen);
    };
    const groups: readonly FilterGroup[] = filterGroups[endpointKey];
    const fields = groups.flatMap(group => group.fields);
    const advancedCount = draft.filter(condition => {
        const field = fields.find(field => field.path === condition.path);
        if (!field || !isEasyField(field) || !getEasyOperators(field).includes(condition.operator)) return true;
        return hasAdvancedConditions(field, draft.filter(item => item.path === field.path));
    }).length;
    const changeMode = (nextMode: "easy" | "advanced") => {
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
        setMode(nextMode);
    };
    const unsavedCount = countFilterChanges(draft, conditions);
    const dirty = unsavedCount > 0;
    const valid = draft.every(condition => {
        const field = fields.find(field => field.path === condition.path);
        return field && !condition.userInput?.trim() && !filterError(field, condition);
    });

    return (
        <ControlPopover title="Filters" description={mode === "easy" ? "Choose values and ranges to narrow this list." : "Combine conditions to narrow this list."}
            trigger={trigger}
            contentClassName="p-0" icon={<MdFilterList className="size-5"/>}
            count={conditions.length} dirty={dirty}
            open={open} onOpenChange={changeOpen}
            titleActions={
                <div role="group" aria-label="Filter mode" className="inline-flex shrink-0 rounded-full bg-tertiary-200 p-0.5 dark:bg-tertiary-800">
                    {(["easy", "advanced"] as const).map(value => (
                        <Button key={value} type="button" size="xs" rounded="full" variant={mode === value ? "fill" : "clear"}
                            className={cn("h-4 px-2 text-[10px] leading-none font-semibold uppercase tracking-wide", mode !== value && "text-tertiary-700 dark:text-tertiary-300")}
                            aria-pressed={mode === value} onClick={() => changeMode(value)}>
                            {value === "easy" ? "Easy" : "Advanced"}
                        </Button>
                    ))}
                </div>
            }
            footer={<>
                <Button type="button" variant="destructive-clear" size="sm" disabled={!draft.length} onClick={() => onDraftChange([])}>
                    <MdDeleteOutline/> Clear filters
                </Button>
                <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
                    <span className="text-base text-tertiary-600 dark:text-tertiary-400" role="status">
                        <strong>{conditions.length}</strong> applied
                        {dirty && <> · <strong>{unsavedCount}</strong> unsaved</>}
                    </span>
                    {dirty && <>
                        <Button type="button" variant="clear" size="sm" onClick={() => onDraftChange(createFilterDraft(conditions))}><MdUndo/> Undo</Button>
                        <Button type="button" size="sm" disabled={!valid} onClick={() => {
                            onApply(draft.map(({path, operator, value}) => ({path, operator, value})));
                            changeOpen(false);
                        }}>Apply</Button>
                    </>}
                </div>
            </>}
        >
            {mode === "easy" && advancedCount > 0 && (
                <p className="border-b border-tertiary-300 p-4 text-sm text-tertiary-600 dark:border-tertiary-700 dark:text-tertiary-400">
                    {advancedCount} advanced {advancedCount === 1 ? "condition is" : "conditions are"} preserved.{' '}
                    <button type="button" className="text-primary-500 underline underline-offset-2"
                        onClick={() => changeMode("advanced")}>Edit in Advanced</button>
                </p>
            )}
            <Accordion type="multiple" value={expandedGroups} onValueChange={setExpandedGroups}>
                {groups.map(group => {
                    const availableFields = group.fields.filter(field => !isScopedFilter(scope, field.path)
                        && (mode === "advanced" || isEasyField(field)));
                    if (!availableFields.length) return null;
                    return (
                        <AccordionItem key={group.title} value={group.title}
                            className={cn("last:border-b-0", dirty && "border-primary-500 dark:border-primary-500")}>
                            <AccordionTrigger>{group.title}</AccordionTrigger>
                            <AccordionContent className="flex flex-col px-2 pb-2">
                                {availableFields.map(field => {
                                    const fieldConditions = draft.filter(condition => condition.path === field.path);
                                    const onChange = (rows: DraftFilterCondition[]) => onDraftChange(previous => {
                                            const index = previous.findIndex(condition => condition.path === field.path);
                                            const next = previous.filter(condition => condition.path !== field.path);
                                            next.splice(index < 0 ? next.length : index, 0, ...rows);
                                            return next;
                                    });
                                    return mode === "easy" ? (
                                        <EasyFilterFieldEditor key={field.path} field={field} conditions={fieldConditions}
                                            onChange={onChange} onAdvanced={() => changeMode("advanced")}/>
                                    ) : (
                                        <FilterFieldEditor key={field.path} field={field} conditions={fieldConditions} onChange={onChange}/>
                                    );
                                })}
                            </AccordionContent>
                        </AccordionItem>
                    );
                })}
            </Accordion>
        </ControlPopover>
    );
}

export function ResourceFilterChips({endpointKey, conditions, appliedConditions, onRemove}: {
    endpointKey: EndpointKey;
    conditions: FilterCondition[];
    appliedConditions: FilterCondition[];
    onRemove: (condition: FilterCondition) => void;
}) {
    const groups: readonly FilterGroup[] = filterGroups[endpointKey];
    const fields = groups.flatMap(group => group.fields);
    const visibleConditions = conditions.filter(condition => condition.value.trim());
    const isUserCondition = (condition: FilterCondition) =>
        usesUserLookup(fields.find(field => field.path === condition.path), condition.operator);
    const {data: users} = useLookupUsers(visibleConditions.filter(isUserCondition).flatMap(condition => condition.value.split(",")));
    if (!visibleConditions.length) return null;
    return (
        <div className="flex min-w-0 flex-wrap gap-2" aria-label="Filters">
            {visibleConditions.map(condition => {
                const field = fields.find(field => field.path === condition.path);
                const value = condition.operator === "is_null" || field?.type === "boolean"
                    ? condition.value === "true" ? "Yes" : "No"
                    : isUserCondition(condition) ? condition.value.split(",").map(id =>
                        users?.find(user => String(user.user_id) === id)?.username ?? `User #${id}`,
                    ).join(", ")
                    : field?.choices ?condition.value.split(",").map(value =>
                        field.choices?.find(choice => String(choice.value) === value)?.label ?? value,
                    ).join(", ") : condition.value;
                const label = `${field?.label ?? condition.path} ${getOperatorLabel(field, condition.operator).toLowerCase()} ${value}`;
                const applied = isFilterApplied(condition, appliedConditions);
                return (
                    <button key={`${condition.path}-${condition.operator}`} type="button"
                        aria-label={`Remove filter: ${label}${applied ? "" : " (unapplied)"}`} title={`${label}${applied ? "" : " (unapplied)"}`}
                        onClick={() => onRemove(condition)}
                        className={cn(
                            "flex max-w-full overflow-hidden rounded-full text-sm tracking-wide transition-opacity hover:opacity-80 active:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-400",
                            !applied && "opacity-50",
                        )}>
                        <span className="min-w-0 max-w-48 truncate rounded-l-full bg-primary-200 py-0.5 pr-1.5 pl-2.5 text-black dark:bg-transparent dark:text-primary-500 dark:ring-1 dark:ring-primary-500 dark:ring-inset">
                            {field?.label ?? condition.path}
                        </span>
                        <span aria-hidden="true" className="max-w-32 shrink-0 truncate bg-primary-300 px-1.5 py-0.5 font-semibold text-black dark:bg-primary-500 dark:text-white">
                            {chipOperators[condition.operator]}
                        </span>
                        <span className="min-w-0 flex-1 truncate bg-primary-500 px-1.5 py-0.5 text-white">{value}</span>
                        <span className="flex shrink-0 items-center rounded-r-full bg-primary-500 py-0.5 pr-2.5 text-white"><MdClose aria-hidden="true"/></span>
                    </button>
                );
            })}
        </div>
    );
}
