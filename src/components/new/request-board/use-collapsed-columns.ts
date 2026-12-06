"use client";

import {useCallback, useEffect, useRef, useState} from "react";
import {boardStatuses} from "@/lib/request-board";
import type {RequestStatus} from "@/types/request";

const STORAGE_KEY = "graveboards-request-board-collapsed";

/** The columns the user opened or folded themselves; the others follow whether they have any requests. */
type Choices = ReadonlyMap<RequestStatus, boolean>;

const readChoices = (): Choices => {
    const choices = new Map<RequestStatus, boolean>();

    try {
        const stored: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
        if (typeof stored === "object" && stored !== null && !Array.isArray(stored)) {
            boardStatuses.forEach((status) => {
                const choice = (stored as Record<string, unknown>)[status];
                if (typeof choice === "boolean") choices.set(status, choice);
            });
        }
    } catch {}

    return choices;
};

/**
 * Which columns of the board are folded away. A column the user has not touched is folded while it is empty.
 * Choices are remembered in this browser; blocked storage keeps them for this visit.
 */
export const useCollapsedColumns = () => {
    const [choices, setChoices] = useState<Choices>(new Map());
    const loaded = useRef(false);
    const changed = useRef(false);

    // Read after mounting, so the first render matches what the server rendered.
    useEffect(() => {
        setChoices(readChoices());
        loaded.current = true;
    }, []);

    useEffect(() => {
        if (!loaded.current || !changed.current) return;
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(Object.fromEntries(choices)));
        } catch {}
    }, [choices]);

    /** Whether the column is folded: by the user's choice, otherwise when it is known to be empty. */
    const isCollapsed = useCallback(
        (status: RequestStatus, count: number | undefined) => choices.get(status) ?? count === 0,
        [choices],
    );

    const setCollapsed = useCallback((status: RequestStatus, collapsed: boolean) => {
        changed.current = true;
        setChoices((previous) => new Map(previous).set(status, collapsed));
    }, []);

    return {isCollapsed, setCollapsed};
};
