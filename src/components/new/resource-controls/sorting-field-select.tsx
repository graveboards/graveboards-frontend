"use client";

import type {IconType} from "react-icons";
import {
    MdCheckCircleOutline, MdFavoriteBorder, MdKeyboardArrowRight,
    MdMusicNote, MdOutlineCalendarToday, MdOutlineEditCalendar, MdOutlineNumbers,
    MdOutlineQueueMusic, MdOutlineStarBorder, MdOutlineTextFormat, MdOutlineTimer, MdPersonOutline, MdPlayArrow,
} from "react-icons/md";
import {Select, SelectCollapsibleGroup, SelectContent, SelectItem, SelectTrigger, SelectValue} from "@/components/ui/select";

const categories: Record<string, {label: string; icon: IconType}> = {
    User: {label: "User", icon: MdPersonOutline},
    Profile: {label: "Mapper", icon: MdPersonOutline},
    Request: {label: "Request", icon: MdPersonOutline},
    Queue: {label: "Queue", icon: MdOutlineQueueMusic},
    Beatmap: {label: "Beatmap", icon: MdMusicNote},
    BeatmapSnapshot: {label: "Beatmap", icon: MdMusicNote},
    Beatmapset: {label: "Beatmapset", icon: MdOutlineQueueMusic},
    BeatmapsetSnapshot: {label: "Beatmapset", icon: MdOutlineQueueMusic},
    BeatmapsetListing: {label: "Listing", icon: MdOutlineQueueMusic},
};

const fieldIcons: Record<string, IconType> = {
    created_at: MdOutlineCalendarToday,
    submitted_date: MdOutlineCalendarToday,
    updated_at: MdOutlineEditCalendar,
    last_updated: MdOutlineEditCalendar,
    user_id: MdPersonOutline,
    creator: MdPersonOutline,
    title: MdOutlineTextFormat,
    artist: MdOutlineTextFormat,
    name: MdOutlineTextFormat,
    version: MdOutlineTextFormat,
    comment: MdOutlineTextFormat,
    mv_checked: MdCheckCircleOutline,
    is_open: MdCheckCircleOutline,
    favourite_count: MdFavoriteBorder,
    play_count: MdPlayArrow,
    difficulty_rating: MdOutlineStarBorder,
    rating: MdOutlineStarBorder,
    hit_length: MdOutlineTimer,
};

type SortOption = {field: string; label: string};

function FieldLabel({option}: {option: SortOption}) {
    const Icon = fieldIcons[option.field.split(".")[1]] ?? MdOutlineNumbers;
    return <span className="flex min-w-0 items-center gap-1"><Icon className="size-4 shrink-0"/><span className="truncate">{option.label}</span></span>;
}

export function SortingFieldSelect({label, value, options, usedFields, onChange}: {
    label: string;
    value: string;
    options: readonly SortOption[];
    usedFields: readonly string[];
    onChange: (field: string) => void;
}) {
    const selected = options.find(option => option.field === value) ?? {field: value, label: value};
    const categoryName = value.split(".")[0];
    const category = categories[categoryName] ?? {label: categoryName, icon: MdOutlineNumbers};
    const CategoryIcon = category.icon;
    const groups = new Map<string, SortOption[]>();
    for (const option of options) {
        if (option.field !== value && usedFields.includes(option.field)) continue;
        const name = option.field.split(".")[0];
        const group = groups.get(name) ?? [];
        group.push(option);
        groups.set(name, group);
    }

    return (
        <Select expandableGroups value={value} onValueChange={onChange}>
            <SelectTrigger aria-label={label} className="w-full min-w-0">
                <SelectValue className="flex min-w-0 items-center gap-1">
                    <span className="hidden shrink-0 items-center gap-1 min-[476px]:flex">
                        <CategoryIcon className="size-4"/>{category.label}<MdKeyboardArrowRight className="size-4 text-tertiary-600"/>
                    </span>
                    <FieldLabel option={selected}/>
                </SelectValue>
            </SelectTrigger>
            <SelectContent aria-label="Choose sorting field" collisionPadding={12}>
                {Array.from(groups, ([name, fields]) => {
                    const group = categories[name] ?? {label: name, icon: MdOutlineNumbers};
                    const Icon = group.icon;
                    return (
                        <SelectCollapsibleGroup key={name} textValue={group.label}
                            label={<><Icon className="size-4"/>{group.label}</>}>
                            {fields.map(option => (
                                <SelectItem key={option.field} value={option.field} textValue={option.label}>
                                    <FieldLabel option={option}/>
                                </SelectItem>
                            ))}
                        </SelectCollapsibleGroup>
                    );
                })}
            </SelectContent>
        </Select>
    );
}
