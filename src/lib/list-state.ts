import type {FilterCondition} from "@/components/new/resource-controls/filter-state";
import type {ResourceGrouping} from "@/components/new/resource-controls/grouping";
import type {Order} from "@/types/sorting";

/** What a person chose on a resource list, remembered in this browser under the list's id. */
export interface StoredListState {
    view?: "list" | "grid" | "board";
    conditions?: FilterCondition[];
    sorting?: {field: string; order?: Order; isDefault?: boolean}[];
    grouping?: ResourceGrouping;
}

const STORAGE_KEY = "graveboards-list-state";

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const isText = (value: unknown): value is string => typeof value === "string";

const readAll = (): Record<string, unknown> => {
    try {
        const stored: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
        return isRecord(stored) ? stored : {};
    } catch {
        return {};
    }
};

/** Stored values come from older versions or manual edits, so each one is checked on its own. */
export const readListState = (id: string | undefined): StoredListState => {
    const stored = id ? readAll()[id] : undefined;
    if (!isRecord(stored)) return {};

    const state: StoredListState = {};
    if (stored.view === "list" || stored.view === "grid" || stored.view === "board") state.view = stored.view;
    if (Array.isArray(stored.conditions) && stored.conditions.every((condition) => (
        isRecord(condition) && isText(condition.path) && isText(condition.operator) && isText(condition.value)
    ))) {
        state.conditions = stored.conditions as FilterCondition[];
    }
    if (Array.isArray(stored.sorting) && stored.sorting.every((layer) => (
        isRecord(layer) && isText(layer.field) && (layer.order === undefined || layer.order === "asc" || layer.order === "desc")
    ))) {
        state.sorting = stored.sorting as StoredListState["sorting"];
    }
    if (stored.grouping === null || isText(stored.grouping)) state.grouping = stored.grouping;

    return state;
};

/** Updates the given parts of a list's state; a part set to `undefined` is forgotten. Blocked storage keeps nothing. */
export const writeListState = (id: string | undefined, patch: StoredListState) => {
    if (!id) return;

    try {
        const all = readAll();
        const next: Record<string, unknown> = {...(isRecord(all[id]) ? all[id] : {}), ...patch};
        Object.keys(next).forEach((key) => next[key] === undefined && delete next[key]);
        if (Object.keys(next).length > 0) all[id] = next;
        else delete all[id];
        localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
    } catch {}
};
