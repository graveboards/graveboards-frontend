import {getFieldOperators, type FilterField, type Operator} from "./fields";
import type {DraftFilterCondition} from "./filter-state";
import {isLengthField} from "./filter-presentation";

const commonFields = new Set([
    "id", "user_id", "beatmapset_id", "queue_id", "artist", "title", "creator", "source", "tags",
    "name", "description", "comment", "username", "country_code", "version", "difficulty_rating",
    "ar", "cs", "drain", "accuracy", "bpm", "hit_length", "total_length", "rating",
]);

export function isEasyField(field: FilterField): boolean {
    return commonFields.has(field.path.split(".").at(-1) ?? "")
        || field.type === "boolean" || field.type === "date" || field.type === "enum";
}

export function getEasyOperators(field: FilterField): Operator[] {
    const operators: Operator[] = field.checkboxes ? ["eq", "in"] : isLengthField(field) ? ["gte", "lte", "lt"] : field.type === "date" || (field.type === "number" && !field.integer)
        ? ["gte", "lte"] : ["eq"];
    return operators.filter(operator => getFieldOperators(field).includes(operator));
}

export function setEasyChoices(field: FilterField, values: string[]): DraftFilterCondition[] {
    if (!values.length) return [];
    const operator = values.length === 1 ? "eq" : "in";
    return [{id: `${field.path}-${operator}`, path: field.path, operator, value: values.join(",")}];
}

export function hasAdvancedConditions(field: FilterField, conditions: readonly DraftFilterCondition[]): boolean {
    return (field.checkboxes === true && conditions.length > 1)
        || conditions.some(condition => !getEasyOperators(field).includes(condition.operator));
}

export function updateEasyCondition(
    field: FilterField,
    conditions: DraftFilterCondition[],
    operator: Operator,
    value: string,
    userInput?: string,
): DraftFilterCondition[] {
    // Easy controls must never rewrite conditions they cannot represent.
    if (hasAdvancedConditions(field, conditions) || !getEasyOperators(field).includes(operator)) return conditions;
    const previous = conditions.find(condition => condition.operator === operator);
    const remaining = conditions.filter(condition => condition.operator !== operator);
    if (!value.trim() && !userInput?.trim()) return remaining;
    return [...remaining, {
        id: previous?.id ?? `${field.path}-${operator}`,
        path: field.path,
        operator,
        value,
        ...(userInput === undefined ? {} : {userInput}),
    }];
}
