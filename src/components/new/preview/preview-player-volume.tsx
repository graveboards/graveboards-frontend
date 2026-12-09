"use client";

import React, {useEffect, useRef, useState} from "react";
import {useBeatmapPreview} from "@/context/preview-context";
import {MdVolumeOff, MdVolumeUp} from "react-icons/md";
import * as Slider from "@radix-ui/react-slider";
import {Popover, PopoverContent, PopoverTrigger} from "@/components/ui/popover";
import {cn} from "@/lib/utils";

interface PreviewPlayerVolumeProps {
    disabled: boolean;
}

const PreviewPlayerVolume = ({disabled}: PreviewPlayerVolumeProps) => {
    const {volume, setVolume} = useBeatmapPreview();
    const previousVolumeRef = useRef(0.5);
    const [open, setOpen] = useState(false);
    const triggerRef = useRef<HTMLButtonElement | null>(null);
    const inlineRef = useRef<HTMLDivElement | null>(null);

    // A player that grows wide enough for the inline controls hides the trigger; the open popover goes with it.
    useEffect(() => {
        const trigger = triggerRef.current;

        if (!open || !trigger) {
            return;
        }

        const observer = new ResizeObserver(([entry]) => {
            if (entry.contentRect.width === 0) {
                setOpen(false);
            }
        });

        observer.observe(trigger);

        return () => observer.disconnect();
    }, [open]);

    useEffect(() => {
        if (volume > 0) {
            previousVolumeRef.current = volume;
        }
    }, [volume]);

    const toggleMuted = () => {
        if (volume === 0) {
            setVolume(previousVolumeRef.current);
        } else {
            previousVolumeRef.current = volume;
            setVolume(0);
        }
    };

    const icon = volume === 0 ? <MdVolumeOff className="size-6"/> : <MdVolumeUp className="size-6"/>;
    const mute = (
        <button
            type="button"
            aria-label={volume === 0 ? "Unmute preview" : "Mute preview"}
            onClick={toggleMuted}
            disabled={disabled}
            className="shrink-0 disabled:cursor-not-allowed disabled:opacity-40"
        >
            {icon}
        </button>
    );
    const slider = (width: string) => (
        <Slider.Root
            min={0}
            max={1}
            step={0.01}
            value={[volume]}
            onValueChange={(values) => setVolume(values[0])}
            disabled={disabled}
            className={cn(
                "relative flex items-center select-none touch-none h-6",
                width,
                disabled && "opacity-50",
            )}
        >
            <Slider.Track className="relative grow bg-tertiary-300 dark:bg-tertiary-700 h-1 rounded-full">
                <Slider.Range className="absolute h-full overflow-hidden rounded-full bg-primary-500"/>
            </Slider.Track>
            <Slider.Thumb
                aria-label="Preview volume"
                className="relative rounded-full flex items-center justify-center size-4 bg-primary-500 focus-visible:outline-2 focus-visible:outline-offset-2"
            />
        </Slider.Root>
    );

    return (
        <>
            {/* A narrow player folds the volume into a popover, which keeps its controls on one row. */}
            <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger asChild>
                    <button
                        ref={triggerRef}
                        type="button"
                        aria-label="Preview volume"
                        title="Volume"
                        disabled={disabled}
                        className="shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 disabled:cursor-not-allowed disabled:opacity-40 @min-[30rem]:hidden"
                    >
                        {icon}
                    </button>
                </PopoverTrigger>
                <PopoverContent
                    aria-label="Preview volume"
                    side="top"
                    sideOffset={12}
                    onCloseAutoFocus={(event) => {
                        // Focus returns to the trigger, unless it is the hidden one: then the inline mute button takes it.
                        if (triggerRef.current?.offsetParent === null) {
                            event.preventDefault();
                            inlineRef.current?.querySelector("button")?.focus();
                        }
                    }}
                    className="flex w-auto items-center gap-2 px-3 py-2"
                >
                    {mute}
                    {slider("w-28")}
                </PopoverContent>
            </Popover>

            <div ref={inlineRef} className="hidden items-center gap-2 @min-[30rem]:flex">
                {mute}
                {slider("w-16 sm:w-20")}
            </div>
        </>
    );
};

export default PreviewPlayerVolume;
