import {getFieldOperators, type FilterField, type Operator} from "./fields";

export type FilterCondition = {path: string; operator: Operator; value: string};
export type DraftFilterCondition = FilterCondition & {id: string; userInput?: string};

export function createFilterDraft(conditions: readonly FilterCondition[]): DraftFilterCondition[] {
    return conditions.map(condition => ({...condition, id: `${condition.path}-${condition.operator}`}));
}

export function sameFilter(a: FilterCondition, b: FilterCondition): boolean {
    return a.path === b.path && a.operator === b.operator;
}

export function isFilterApplied(condition: FilterCondition & {userInput?: string}, applied: readonly FilterCondition[]): boolean {
    return !condition.userInput?.trim() && applied.some(filter => sameFilter(filter, condition) && filter.value === condition.value);
}

export function countFilterChanges(draft: readonly (FilterCondition & {userInput?: string})[], applied: readonly FilterCondition[]): number {
    return draft.filter(condition => !isFilterApplied(condition, applied)).length
        + applied.filter(condition => !draft.some(filter => sameFilter(filter, condition))).length;
}

export function isScopedFilter(filters: unknown, path: string): boolean {
    let value = filters;
    for (const segment of path.split(".")) {
        if (value === undefined) return false;
        if (value === null || typeof value !== "object") return true;
        value = (value as Record<string, unknown>)[segment];
    }
    return value !== undefined;
}

export function parseFilterValue(field: FilterField, condition: FilterCondition) {
    const input = condition.value.trim();
    if (!input) throw new Error("Enter a value.");
    if (!getFieldOperators(field).includes(condition.operator)) throw new Error("Choose a valid operator.");

    if (condition.operator === "is_null" || field.type === "boolean") {
        if (input !== "true" && input !== "false") throw new Error("Choose Yes or No.");
        return input === "true";
    }
    if (field.type === "date") {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(input)) throw new Error("Enter a valid date.");
        const date = new Date(`${input}T00:00:00.000Z`);
        if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== input) {
            throw new Error("Enter a valid date.");
        }
        // Inclusive upper bounds include the whole selected day, in UTC.
        if (condition.operator === "lte" || condition.operator === "gt") date.setUTCHours(23, 59, 59, 999);
        return date.toISOString();
    }
    const parseSingle = (value: string) => {
        if (!value) throw new Error("Values cannot be empty.");
        if (field.type === "enum") {
            const choice = field.choices?.find(option => String(option.value) === value);
            if (!choice) throw new Error("Choose a value from the list.");
            return choice.value;
        }
        if (field.type !== "number") return value;
        const number = Number(value);
        if (!Number.isFinite(number)) throw new Error("Enter a valid number.");
        if (field.integer && !Number.isSafeInteger(number)) throw new Error("Enter a whole-number ID.");
        return number;
    };
    return condition.operator === "in" || condition.operator === "not_in"
        ? input.split(",").map(value => parseSingle(value.trim()))
        : parseSingle(input);
}

export function filterError(field: FilterField, condition: FilterCondition): string | undefined {
    try {
        parseFilterValue(field, condition);
    } catch (error) {
        return error instanceof Error ? error.message : "Invalid filter.";
    }
}

export function buildResourceFilters(
    scope: object | undefined,
    conditions: readonly FilterCondition[],
    fields: readonly FilterField[],
): Record<string, unknown> {
    const result = structuredClone(scope ?? {}) as Record<string, unknown>;
    for (const condition of conditions) {
        const field = fields.find(field => field.path === condition.path);
        // Only registered fields are editable; caller-provided constraints always win.
        if (!field || isScopedFilter(scope, condition.path)) continue;
        const segments = condition.path.split(".");
        let target = result;
        for (const segment of segments) {
            target[segment] ??= {};
            target = target[segment] as Record<string, unknown>;
        }
        target[condition.operator] = parseFilterValue(field, condition);
    }
    return result;
}
