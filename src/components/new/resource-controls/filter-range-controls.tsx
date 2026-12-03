import RangeSlider from "@/components/new/filters/range-slider";
import StarRatingRangeSlider from "@/components/new/filters/star-rating/star-rating-range-slider";
import {Button} from "@/components/ui/button";
import type {FilterField} from "./fields";
import type {DraftFilterCondition} from "./filter-state";
import {getFilterRange, isLengthField, lengthPresets} from "./filter-presentation";

export function FilterRangeControls({field, conditions, onChange}: {
    field: FilterField;
    conditions: DraftFilterCondition[];
    onChange: (conditions: DraftFilterCondition[]) => void;
}) {
    const range = getFilterRange(field);
    const compatible = conditions.every(condition => ["gte", "lte", "lt"].includes(condition.operator));
    const lower = conditions.find(condition => condition.operator === "gte");
    const upper = conditions.find(condition => condition.operator === "lte" || condition.operator === "lt");
    const values = range ? [lower?.value ? Number(lower.value) : range.min, upper?.value ? Number(upper.value) : range.max] : [];
    const max = range ? range.stars ? range.max : Math.max(range.max, ...values.filter(Number.isFinite)) : 0;
    const changeRange: React.Dispatch<React.SetStateAction<number[]>> = update => {
        if (!range) return;
        const next = typeof update === "function" ? update(values) : update;
        const result = [lower, upper].flatMap((condition, index): DraftFilterCondition[] => {
            const displayed = Math.min(max, Math.max(range.min, values[index]));
            if (next[index] === displayed) return condition ? [condition] : [];
            if (next[index] === (index === 0 ? range.min : max)) return [];
            const operator = index === 0 ? "gte" : "lte";
            return [{id: `${field.path}-${operator}`, path: field.path, operator, value: String(next[index])}];
        });
        onChange(result);
    };

    return (
        <>
            {range && compatible && (
                <div className="px-2 pt-2">
                    {range.stars ? <StarRatingRangeSlider label={field.label} values={values} setValues={changeRange}/>
                        : <RangeSlider label={field.label} values={values} setValues={changeRange}
                            min={range.min} max={max} step={range.step}/>}
                </div>
            )}
            {isLengthField(field) && (
                <div className="flex flex-wrap gap-2 px-2 pt-2" role="group" aria-label={`${field.label} presets`}>
                    {lengthPresets.map(preset => {
                        const active = conditions.length === 1 && conditions[0].operator === preset.operator && conditions[0].value === preset.value;
                        return <Button key={preset.label} type="button" size="sm" variant={active ? "fill" : "clear"}
                            aria-pressed={active} title={preset.description}
                            onClick={() => onChange(active ? [] : [{id: `${field.path}-${preset.operator}`, path: field.path, operator: preset.operator, value: preset.value}])}>
                            {preset.label}
                        </Button>;
                    })}
                </div>
            )}
        </>
    );
}
