"use client";

import {useEffect, useId, useRef, useState, type ComponentProps} from "react";
import {MdClose} from "react-icons/md";
import {useLookupUsers, useUserLookup} from "@/hooks/use-lookup-users";
import {matchesUserInput, splitUserInput} from "@/lib/user-lookup";
import {cn} from "@/lib/utils";
import {InlineUserAvatar} from "./inline-user-avatar";

type UserLookupInputProps = Omit<ComponentProps<"input">, "value" | "onChange" | "type"> & {
    /** Selected user IDs. */
    value: readonly string[];
    /** Typed text that has not resolved to a user yet. */
    input: string;
    multiple: boolean;
    onValueChange: (value: string[], input: string) => void;
};

export function UserLookupInput({value, input, multiple, onValueChange, className, onBlur, disabled, ...props}: UserLookupInputProps) {
    const inputRef = useRef<HTMLInputElement>(null);
    const onChangeRef = useRef(onValueChange);
    const id = useId();
    const [result, setResult] = useState<{input: string; error?: string}>();
    const {data: profiles} = useLookupUsers(value);
    const {data: found, error: lookupError, isLoading: busy, lookupNow, cacheSelection} = useUserLookup(input, !disabled);
    const valueKey = value.join(",");
    const hasInput = splitUserInput(input).length > 0;
    const error = lookupError?.message ?? (hasInput && result?.input === input ? result.error : undefined);
    const users = new Map([...(profiles ?? []), ...(found ?? [])].map(user => [String(user.user_id), user]));

    useEffect(() => {onChangeRef.current = onValueChange;}, [onValueChange]);

    useEffect(() => {
        if (!found || !splitUserInput(input).length || disabled) return;
        const selected = valueKey ? valueKey.split(",") : [];
        const unresolved: string[] = [];
        for (const entry of splitUserInput(input)) {
            const user = found.find(user => matchesUserInput(user, entry));
            const selectedValue = user && String(user.user_id);
            if (!selectedValue || (!multiple && selected.length > 0 && !selected.includes(selectedValue))) {
                unresolved.push(entry);
            } else if (!selected.includes(selectedValue)) {
                selected.push(selectedValue);
            }
        }
        const remainder = unresolved.join(", ");
        const hasUnknownUser = unresolved.some(entry => !found.some(user => matchesUserInput(user, entry)));
        const error = !remainder ? undefined : hasUnknownUser
            ? "User not found. Check the username or ID."
            : "Only one user is allowed. Remove the selected user to replace them.";
        setResult(previous => previous?.input === remainder && previous.error === error ? previous : {input: remainder, error});
        if (selected.join(",") !== valueKey || remainder !== input) {
            cacheSelection(selected, [...(profiles ?? []), ...found]);
            onChangeRef.current(selected, remainder);
        }
    }, [found, input, valueKey, multiple, disabled, profiles, cacheSelection]);

    const removeUser = (id: string) => {
        onValueChange(value.filter(value => value !== id), input);
        inputRef.current?.focus();
    };
    const updateInput = (text: string) => {
        const nextInput = splitUserInput(text).length ? text : "";
        if (nextInput !== input) setResult(undefined);
        onValueChange([...value], nextInput);
    };

    return (
        <div className="min-w-0">
            <div className={cn(
                "flex min-h-9 w-full min-w-0 flex-wrap items-center gap-1 rounded-md border border-tertiary-300 bg-transparent px-3 py-1.5 text-sm transition-colors dark:border-tertiary-700",
                "focus-within:border-primary-500 focus-within:bg-tertiary-100 dark:focus-within:border-primary-500 dark:focus-within:bg-tertiary-800",
                (error || props["aria-invalid"]) && "border-primary-500 dark:border-primary-500",
                disabled && "cursor-not-allowed opacity-50", className,
            )}>
                {value.map(id => {
                    const user = users.get(id);
                    const name = user?.username ?? `User #${id}`;
                    return (
                        <button key={id} type="button" disabled={disabled} aria-label={`Remove ${name}`} title={name}
                            onClick={() => removeUser(id)} onPointerDown={event => event.preventDefault()}
                            onKeyDown={event => {
                                if (event.key === "Backspace" || event.key === "Delete") {
                                    event.preventDefault();
                                    removeUser(id);
                                }
                            }}
                            className="inline-flex max-w-full items-center gap-1 rounded-full bg-tertiary-200 pr-1 pl-1 text-sm transition-opacity hover:opacity-80 active:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-400 dark:bg-tertiary-700">
                            <InlineUserAvatar avatarUrl={user?.avatar_url}/>
                            <span className="min-w-0 truncate">{name}</span>
                            <span className="flex size-5 shrink-0 items-center justify-center"><MdClose aria-hidden="true"/></span>
                        </button>
                    );
                })}
                <input {...props} ref={inputRef} type="text" autoComplete="off" disabled={disabled} value={input}
                    aria-invalid={Boolean(error) || props["aria-invalid"]}
                    aria-describedby={[`${id}-hint`, props["aria-describedby"], error && `${id}-error`].filter(Boolean).join(" ")}
                    onChange={event => updateInput(event.target.value)}
                    onBlur={onBlur}
                    onKeyDown={event => {
                        props.onKeyDown?.(event);
                        if (event.defaultPrevented || event.nativeEvent.isComposing) return;
                        if (event.key === "Enter" && hasInput) {
                            event.preventDefault();
                            lookupNow();
                        } else if (event.key === "Backspace" && event.currentTarget.selectionStart === 0
                            && event.currentTarget.selectionEnd === 0 && value.length && !event.repeat) {
                            event.preventDefault();
                            removeUser(value[value.length - 1]);
                        }
                    }}
                    onPaste={event => {
                        props.onPaste?.(event);
                        if (event.defaultPrevented) return;
                        event.preventDefault();
                        const start = event.currentTarget.selectionStart ?? input.length;
                        const end = event.currentTarget.selectionEnd ?? input.length;
                        const nextInput = input.slice(0, start) + event.clipboardData.getData("text") + input.slice(end);
                        updateInput(nextInput);
                        lookupNow(nextInput);
                    }}
                    placeholder={value.length && !multiple ? undefined : "Username or ID"}
                    className="h-5 min-w-10 flex-1 basis-24 bg-transparent text-sm outline-none placeholder:text-tertiary-600 dark:placeholder:text-tertiary-400"/>
                {busy && <span role="status" aria-label="Looking up users" className="size-4 shrink-0 animate-spin rounded-full border-2 border-current border-r-transparent"/>}
            </div>
            <span id={`${id}-hint`} className="sr-only">Enter a username, @username, or user ID. Users are looked up automatically. {multiple ? "Separate users with commas." : "Choose one user."} Backspace at the start removes the last user.</span>
            {error && <p id={`${id}-error`} role="status" className="mt-1.5 text-xs text-primary-500 dark:text-primary-400">{error}</p>}
        </div>
    );
}
