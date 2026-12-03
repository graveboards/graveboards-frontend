import React, {useRef, useState} from 'react';
import * as Slider from '@radix-ui/react-slider';
import {ColorUtils} from "@/utils/color-utils";

const StarRatingRangeSlider = ({values, setValues, label = "Star rating"}: { values: number[], setValues: React.Dispatch<React.SetStateAction<number[]>>, label?: string }) => {
    const [previewValues, setPreviewValues] = useState<number[] | null>(null);
    const dragging = useRef(false);
    const displayedValues = previewValues ?? values;
    const finishDrag = () => {
        dragging.current = false;
        setPreviewValues(null);
    };

    const min = 0;
    const max = 10.01;

    const first = Number.isFinite(displayedValues[0]) ? displayedValues[0] : 5;
    const second = Number.isFinite(displayedValues[1]) ? displayedValues[1] : max;
    const start = Math.min(max, Math.max(min, Math.min(first, second)));
    const end = Math.min(max, Math.max(min, Math.max(first, second)));

    const startPercent = ((start - min) / (max - min)) * 100;
    const endPercent = ((end - min) / (max - min)) * 100;

    const handleValuesChange = (values: number[]) => {
        const first = Number.isFinite(values[0]) ? values[0] : 5;
        const second = Number.isFinite(values[1]) ? values[1] : max;
        const nextStart = Math.min(max, Math.max(min, Math.min(first, second)));
        const nextEnd = Math.min(max, Math.max(min, Math.max(first, second)));
        setValues([nextStart, nextEnd]);
        setPreviewValues(null);
    }

    return (
        <div className="flex flex-col gap-2">
            <Slider.Root
                className="relative flex items-center select-none touch-none w-full h-6"
                min={min}
                max={max}
                step={0.01}
                value={[start, end]}
                onValueChange={nextValues => { if (dragging.current) setPreviewValues(nextValues); }}
                onPointerDown={() => { dragging.current = true; }}
                onPointerUp={finishDrag}
                onPointerCancel={finishDrag}
                minStepsBetweenThumbs={1}
                onValueCommit={handleValuesChange}
            >
                <Slider.Track className="relative grow overflow-hidden bg-tertiary-300 dark:bg-tertiary-800 h-1 rounded-full">
                    <div
                        className="absolute inset-0 star-rating"
                        style={{clipPath: `inset(0 ${100 - endPercent}% 0 ${startPercent}% round 999px)`}}
                    />
                </Slider.Track>
                <Slider.Thumb
                    aria-label={`${label} minimum`}
                    className="relative rounded-full flex items-center justify-center px-2 py-0.5 text-xs whitespace-nowrap transition-[color]"
                    style={{
                        backgroundColor: ColorUtils.forStarRating(start),
                        color: ColorUtils.forStarRatingText(start),
                    }}
                >
                    ★ {start.toFixed(2)}
                </Slider.Thumb>
                <Slider.Thumb
                    aria-label={`${label} maximum`}
                    className="relative rounded-full flex items-center justify-center px-2 py-0.5 text-xs whitespace-nowrap transition-[color]"
                    style={{
                        backgroundColor: ColorUtils.forStarRating(end),
                        color: ColorUtils.forStarRatingText(end),
                    }}
                >
                    ★ {end.toFixed(2) === "10.01" ? "10.00+" : end.toFixed(2)}
                </Slider.Thumb>
            </Slider.Root>
            <div className="flex justify-between items-center w-full">
                <div className="whitespace-nowrap text-xs text-tertiary-400">
                    ★ 0
                </div>
                <div className="whitespace-nowrap text-xs text-tertiary-400">
                    ★ 10
                </div>
            </div>
        </div>

    );
};

export default StarRatingRangeSlider;
