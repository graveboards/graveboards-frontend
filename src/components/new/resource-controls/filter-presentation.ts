import {
    MdAccessTime, MdDescription, MdFavoriteBorder, MdFlag, MdLanguage, MdMusicNote,
    MdOutlineCalendarToday, MdOutlineNumbers, MdPersonOutline, MdSpeed, MdStarOutline,
    MdTitle, MdToggleOn, MdTune, MdVideogameAsset,
} from "react-icons/md";
import type {IconType} from "react-icons";
import type {FilterField} from "./fields";

const fieldIcons: Record<string, IconType> = {
    artist: MdMusicNote, artist_unicode: MdMusicNote, title: MdTitle, title_unicode: MdTitle,
    creator: MdPersonOutline, user_id: MdPersonOutline, username: MdPersonOutline,
    status: MdFlag, genre_id: MdMusicNote, language_id: MdLanguage, country_code: MdLanguage,
    mode: MdVideogameAsset, difficulty_rating: MdStarOutline, rating: MdStarOutline,
    bpm: MdSpeed, ar: MdSpeed, cs: MdTune, drain: MdFavoriteBorder, accuracy: MdTune,
    hit_length: MdAccessTime, total_length: MdAccessTime,
};

export const fieldName = (field: FilterField) => field.path.split(".").at(-1) ?? field.path;
export function getFieldIcon(field: FilterField): IconType {
    return field.icon ?? fieldIcons[fieldName(field)] ?? (field.type === "date" ? MdOutlineCalendarToday
        : field.type === "boolean" ? MdToggleOn : field.type === "number" ? MdOutlineNumbers : MdDescription);
}

export type FilterRange = {min: number; max: number; step: number; stars?: boolean};
const ranges: Record<string, FilterRange> = {
    difficulty_rating: {min: 0, max: 10.01, step: 0.01, stars: true},
    bpm: {min: 0, max: 400, step: 1},
    rating: {min: 0, max: 10, step: 0.1},
    ar: {min: 0, max: 10, step: 0.1}, cs: {min: 0, max: 10, step: 0.1},
    drain: {min: 0, max: 10, step: 0.1}, accuracy: {min: 0, max: 10, step: 0.1},
};
export const getFilterRange = (field: FilterField) => ranges[fieldName(field)];
export const isLengthField = (field: FilterField) => ["hit_length", "total_length"].includes(fieldName(field));

export const lengthPresets = [
    {label: "TV size", description: "Up to 2:00", operator: "lte", value: "120"},
    {label: "<3:00", description: "Less than 3 minutes", operator: "lt", value: "180"},
    {label: "<5:00", description: "Less than 5 minutes", operator: "lt", value: "300"},
    {label: "5:00+", description: "5 minutes or longer", operator: "gte", value: "300"},
] as const;
