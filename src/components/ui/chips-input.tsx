"use client";

import {useId, useRef, useState, type ComponentProps} from "react";
import {MdClose} from "react-icons/md";
import {cn} from "@/lib/utils";

type ChipsInputProps = Omit<ComponentProps<"input">, "value" | "onChange" | "type"> & {
    value: readonly string[];
    onValueChange: (value: string[]) => void;
    integerOnly?: boolean;
};

export function ChipsInput({value, onValueChange, integerOnly = false, className, disabled, onBlur, onKeyDown, onPaste, ...props}: ChipsInputProps) {
    const inputRef = useRef<HTMLInputElement>(null);
    const [input, setInput] = useState("");
    const [inputError, setInputError] = useState<string>();
    const hintId = useId();
    const errorId = `${hintId}-error`;
    const isWholeNumber = (text: string) => /^\d+$/.test(text) && Number.isSafeInteger(Number(text));
    const updateInput = (text: string) => {
        setInput(text);
        const trimmed = text.trim();
        if (integerOnly && trimmed && !isWholeNumber(trimmed)) {
            setInputError("Use whole numbers only.");
            return;
        }
        setInputError(undefined);
    };

    const addValues = (text: string) => {
        const additions = text.split(/[,\r\n]+/).map(item => item.trim()).filter(Boolean);
        // Reject the whole entry rather than turning a malformed ID into a different number.
        if (integerOnly && additions.some(item => !isWholeNumber(item))) {
            setInputError("Use whole numbers only.");
            return;
        }
        if (additions.length) onValueChange([...new Set([...value, ...additions])]);
        setInputError(undefined);
        setInput("");
    };
    const removeValue = (item: string) => {
        onValueChange(value.filter(value => value !== item));
        inputRef.current?.focus();
    };

    return (
        <>
            <div className={cn(
                "flex min-h-9 w-full min-w-0 flex-wrap items-center gap-1 rounded-md border border-tertiary-300 bg-transparent px-3 py-1.5 text-sm transition-colors dark:border-tertiary-700",
                "focus-within:border-primary-500 focus-within:bg-tertiary-100 dark:focus-within:border-primary-500 dark:focus-within:bg-tertiary-800",
                (inputError || props["aria-invalid"]) && "border-primary-500 dark:border-primary-500",
                disabled && "cursor-not-allowed opacity-50",
                className,
            )}>
                {value.map(item => (
                    <button key={item} type="button" disabled={disabled} aria-label={`Remove ${item}`} title={item}
                        onClick={() => removeValue(item)} onPointerDown={event => event.preventDefault()}
                        onKeyDown={event => {
                            if (event.key === "Backspace" || event.key === "Delete") {
                                event.preventDefault();
                                removeValue(item);
                            }
                        }}
                        className="inline-flex max-w-full items-center gap-1 rounded-full bg-tertiary-200 pr-1 pl-2 text-sm transition-opacity hover:opacity-80 active:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-400 dark:bg-tertiary-700">
                        <span className="min-w-0 truncate">{item}</span>
                        <span className="flex size-5 shrink-0 items-center justify-center"><MdClose aria-hidden="true"/></span>
                    </button>
                ))}
                <input {...props} ref={inputRef} type="text" disabled={disabled} value={input}
                    inputMode={integerOnly ? "numeric" : props.inputMode} pattern={integerOnly ? "[0-9]*" : props.pattern}
                    aria-invalid={inputError ? true : props["aria-invalid"]}
                    aria-describedby={[hintId, props["aria-describedby"], inputError && errorId].filter(Boolean).join(" ")}
                    onChange={event => updateInput(event.target.value)}
                    onBlur={event => {addValues(input); onBlur?.(event);}}
                    onKeyDown={event => {
                        onKeyDown?.(event);
                        if (event.defaultPrevented || event.nativeEvent.isComposing) return;
                        if (event.key === "Enter" || event.key === ",") {
                            event.preventDefault();
                            addValues(input);
                        } else if (event.key === "Tab" || event.key === "Escape") {
                            addValues(input);
                        } else if (event.key === "Backspace" && !input && value.length && !event.repeat) {
                            event.preventDefault();
                            onValueChange(value.slice(0, -1));
                        }
                    }}
                    onPaste={event => {
                        onPaste?.(event);
                        if (event.defaultPrevented) return;
                        const text = event.clipboardData.getData("text");
                        const isList = /[,\r\n]/.test(text);
                        if (!integerOnly && !isList) return;
                        event.preventDefault();
                        const start = event.currentTarget.selectionStart ?? input.length;
                        const end = event.currentTarget.selectionEnd ?? input.length;
                        const nextInput = input.slice(0, start) + text + input.slice(end);
                        if (isList) addValues(nextInput);
                        else updateInput(nextInput.trim());
                    }}
                    placeholder={props.placeholder ?? (integerOnly ? "Enter an ID and press Enter" : "Type and press Enter")}
                    className="h-5 min-w-16 flex-1 basis-24 bg-transparent text-sm outline-none placeholder:text-tertiary-600 dark:placeholder:text-tertiary-400"/>
                <span id={hintId} className="sr-only">Enter or comma adds a value. Backspace removes the last value when the input is empty.</span>
            </div>
            {inputError && <p id={errorId} role="status" className="mt-1.5 text-xs text-primary-500 dark:text-primary-400">{inputError}</p>}
        </>
    );
}
