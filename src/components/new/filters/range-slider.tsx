import React, {useRef, useState} from 'react';
import * as Slider from '@radix-ui/react-slider';

const RangeSlider = ({
    values,
    setValues,
    min,
    max,
    step = 0.01,
    label = "Range",
}: {
    values: number[];
    setValues: React.Dispatch<React.SetStateAction<number[]>>;
    min: number;
    max: number;
    step?: number;
    label?: string;
}) => {
    const [previewValues, setPreviewValues] = useState<number[] | null>(null);
    const dragging = useRef(false);
    const displayedValues = previewValues ?? values;
    const finishDrag = () => {
        dragging.current = false;
        setPreviewValues(null);
    };
    const isRange = values.length === 2;

    const clamp = (value: number) => Math.min(max, Math.max(min, value));
    const first = Number.isFinite(displayedValues[0]) ? clamp(displayedValues[0]) : min;
    const second = Number.isFinite(displayedValues[1]) ? clamp(displayedValues[1]) : max;
    const normalizedValues = isRange
        ? [Math.min(first, second), Math.max(first, second)]
        : [first];

    const handleValuesChange = (nextValues: number[]) => {
        setPreviewValues(null);
        if (isRange) {
            const nextStart = clamp(Math.min(nextValues[0], nextValues[1]));
            const nextEnd = clamp(Math.max(nextValues[0], nextValues[1]));
            setValues([nextStart, nextEnd]);
            return;
        }

        setValues([clamp(nextValues[0])]);
    };

    return (
        <div className="flex flex-col gap-2">
            <Slider.Root
                className="relative flex items-center select-none touch-none w-full h-6"
                min={min}
                max={max}
                step={step}
                value={normalizedValues}
                onValueChange={nextValues => { if (dragging.current) setPreviewValues(nextValues); }}
                onValueCommit={handleValuesChange}
                onPointerDown={() => { dragging.current = true; }}
                onPointerUp={finishDrag}
                onPointerCancel={finishDrag}
                minStepsBetweenThumbs={isRange ? 1 : undefined}
            >
                <Slider.Track className="relative grow bg-tertiary-300 dark:bg-tertiary-800 h-1 rounded-full">
                    <Slider.Range className="absolute h-full overflow-hidden rounded-full bg-primary-500"/>
                </Slider.Track>

                {normalizedValues.map((_, index) => (
                    <Slider.Thumb
                        key={index}
                        aria-label={`${label} ${index === 0 ? "minimum" : "maximum"}`}
                        className="relative rounded-full flex items-center justify-center size-4 bg-primary-500"
                    />
                ))}
            </Slider.Root>

            <div className="flex justify-between items-center w-full">
                <div className="whitespace-nowrap text-xs text-tertiary-400">
                    {min}
                </div>
                <div className="whitespace-nowrap text-xs text-tertiary-400">
                    {max}
                </div>
            </div>
        </div>
    );
};

export default RangeSlider;
