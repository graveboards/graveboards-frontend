import type {EndpointKey, EndpointSpecification} from "@/types/endpoints";
import type {FilterOperators} from "@/types/filter";
import {Genre, GenreInt, Language, LanguageInt} from "@/types/beatmapset";
import type {IconType} from "react-icons";
import {BsTextareaT} from "react-icons/bs";
import {
    MdOutlineCalendarToday, MdOutlineEditCalendar, MdOutlineNumbers, MdPersonOutline,
} from "react-icons/md";
import {
    BeatmapSortingEnum, BeatmapsetSortingEnum, BeatmapSnapshotSortingEnum,
    BeatmapsetSnapshotSortingEnum, QueueSortingEnum, RequestSortingEnum, UserSortingEnum,
} from "@/types/sorting";
import {getRequestStatusPresentation} from "@/components/requests/request-status";
import {orderedStatuses as orderedRequestStatuses} from "@/lib/request-status-actions";

export type Operator = keyof FilterOperators<unknown>;
export type FieldType = "string" | "number" | "boolean" | "date" | "enum";
export type Choice = {value: string | number; label: string};
export type FilterField = {
    path: string;
    label: string;
    icon?: IconType;
    type: FieldType;
    choices?: readonly Choice[];
    choiceBadge?: "request-status" | "beatmap-status" | "ruleset";
    checkboxes?: boolean;
    operators?: readonly Operator[];
    integer?: boolean;
    /** The value is a user ID that can also be entered as a username. */
    lookup?: "user";
};
export type FilterGroup = {title: string; fields: readonly FilterField[]};

// Check paths against each endpoint's filter type without coupling the UI to API models.
type FilterPath<T> = {
    [K in keyof T & string]: Extract<NonNullable<T[K]>, string | number | boolean> extends never
        ? NonNullable<T[K]> extends object ? `${K}.${FilterPath<NonNullable<T[K]>>}` : never
        : K;
}[keyof T & string];
type GroupsFor<K extends EndpointKey> = readonly {
    title: string;
    fields: readonly (Omit<FilterField, "path"> & {path: FilterPath<EndpointSpecification[K]["filters"]>})[];
}[];

export const operatorLabels: Record<Operator, string> = {
    eq: "Equals", neq: "Does not equal", gt: "Greater than", gte: "At least",
    lt: "Less than", lte: "At most", in: "Is one of", not_in: "Is not one of",
    is_null: "Is empty", regex: "Matches pattern", not_regex: "Does not match pattern",
};

export function getOperatorLabel(field: FilterField | undefined, operator: Operator): string {
    if (field?.type === "date") {
        if (operator === "gte") return "On or after";
        if (operator === "lte") return "On or before";
        if (operator === "gt") return "After";
        if (operator === "lt") return "Before";
    }
    return operatorLabels[operator];
}

export const fieldOperators: Record<FieldType, readonly Operator[]> = {
    string: ["eq", "neq", "regex", "not_regex", "in", "not_in", "is_null"],
    number: ["eq", "neq", "gte", "lte", "gt", "lt", "in", "not_in", "is_null"],
    boolean: ["eq", "neq", "is_null"],
    date: ["gte", "lte", "gt", "lt", "is_null"],
    enum: ["eq", "neq", "is_null"],
};

export function getFieldOperators(field: FilterField): readonly Operator[] {
    return field.operators ?? fieldOperators[field.type];
}

// Ranges over user IDs stay numeric inputs.
export function usesUserLookup(field: FilterField | undefined, operator: Operator): boolean {
    return field?.lookup === "user" && ["eq", "neq", "in", "not_in"].includes(operator);
}

// Requests use the backend's IntegerField, StringField and RequestStatusField schemas.
const enumOperators = ["eq", "neq", "in", "not_in", "is_null"] as const;
const requestCommentOperators = [...fieldOperators.string, "gt", "gte", "lt", "lte"] as const;

const requestStatusChoices = orderedRequestStatuses
    .map(value => ({value, label: getRequestStatusPresentation(value).label}));

const statusChoices = ["graveyard", "wip", "pending", "ranked", "approved", "qualified", "loved"]
    .map(value => ({value, label: value === "wip" ? "WIP" : value[0].toUpperCase() + value.slice(1)}));
const modeChoices = [
    {value: "osu", label: "osu!"}, {value: "taiko", label: "osu!taiko"},
    {value: "fruits", label: "osu!catch"}, {value: "mania", label: "osu!mania"},
];
const genreChoices = Object.entries(Genre).map(([key, label]) => ({value: GenreInt[key as keyof typeof GenreInt], label}));
const languageChoices = Object.entries(Language).map(([key, label]) => ({value: LanguageInt[key as keyof typeof LanguageInt], label}));

const beatmapsetGroups = [
    {title: "Metadata", fields: [
        {path: "artist", label: "Artist", type: "string"},
        {path: "artist_unicode", label: "Artist (Unicode)", type: "string"},
        {path: "title", label: "Title", type: "string"},
        {path: "title_unicode", label: "Title (Unicode)", type: "string"},
        {path: "creator", label: "Creator", type: "string", icon: MdPersonOutline},
        {path: "source", label: "Source", type: "string"},
        {path: "tags", label: "Tags", type: "string"},
        // The beatmapset description is a JSON column, which the backend cannot compare to text.
        {path: "status",label: "Status", type: "enum", choices: statusChoices, checkboxes: true, choiceBadge: "beatmap-status", operators: enumOperators},
        {path: "track_id", label: "Featured Artist track ID", type: "number", integer: true},
    ]},
    {title: "Genre & language", fields: [
        {path: "genre_id", label: "Genre", type: "enum", choices: genreChoices, checkboxes: true, operators: enumOperators},
        {path: "language_id", label: "Language", type: "enum", choices: languageChoices, checkboxes: true, operators: enumOperators},
    ]},
    {title: "Statistics", fields: [
        {path: "bpm", label: "BPM", type: "number"},
        {path: "rating", label: "User rating", type: "number"},
        {path: "play_count", label: "Plays", type: "number"},
        {path: "favourite_count", label: "Favourites", type: "number"},
        {path: "num_difficulties", label: "Difficulty count", type: "number"},
        {path: "sr_gaps_min", label: "Minimum star rating gap", type: "number"},
        {path: "sr_gaps_max", label: "Maximum star rating gap", type: "number"},
        {path: "sr_gaps_avg", label: "Average star rating gap", type: "number"},
        {path: "hit_lengths_min", label: "Minimum drain time (seconds)", type: "number"},
        {path: "hit_lengths_max", label: "Maximum drain time (seconds)", type: "number"},
        {path: "hit_lengths_avg", label: "Average drain time (seconds)", type: "number"},
    ]},
    {title: "Flags & dates", fields: [
        {path: "nsfw", label: "NSFW", type: "boolean"},
        {path: "video", label: "Has video", type: "boolean"},
        {path: "is_scoreable", label: "Scoreable", type: "boolean"},
        {path: "spotlight", label: "Spotlight", type: "boolean"},
        {path: "discussion_enabled", label: "Discussion enabled", type: "boolean"},
        {path: "discussion_locked", label: "Discussion locked", type: "boolean"},
        {path: "submitted_date", label: "Submitted", type: "date"},
        {path: "last_updated", label: "Last updated", type: "date"},
        {path: "deleted_at", label: "Deleted", type: "date"},
    ]},
] satisfies GroupsFor<"BeatmapsetListings">;

const beatmapGroups = [
    {title: "Beatmap settings", fields: [
        {path: "difficulty_rating", label: "Star rating", type: "number"},
        {path: "ar", label: "AR", type: "number"},
        {path: "cs", label: "CS", type: "number"},
        {path: "drain", label: "HP", type: "number"},
        {path: "accuracy", label: "OD", type: "number"},
        {path: "bpm", label: "BPM", type: "number"},
        {path: "hit_length", label: "Drain time (seconds)", type: "number"},
        {path: "total_length", label: "Total length (seconds)", type: "number"},
    ]},
    {title: "Beatmap", fields: [
        {path: "user_id", label: "Mapper", type: "number", integer: true, lookup: "user"},
        {path: "version", label: "Difficulty name", type: "string"},
        {path: "mode", label: "Ruleset", type: "enum", choices: modeChoices, checkboxes: true, choiceBadge: "ruleset", operators: enumOperators},
        {path: "max_combo", label: "Max combo", type: "number"},
        {path: "status", label: "Status", type: "enum", choices: statusChoices, checkboxes: true, choiceBadge: "beatmap-status", operators: enumOperators},
        {path: "is_scoreable", label: "Scoreable", type: "boolean"},
        {path: "last_updated", label: "Last updated", type: "date"},
        {path: "deleted_at", label: "Deleted", type: "date"},
        {path: "checksum", label: "Checksum", type: "string"},
        {path: "url", label: "Beatmap URL", type: "string"},
    ]},
    {title: "Beatmap statistics", fields: [
        {path: "count_circles", label: "Circle count", type: "number"},
        {path: "count_sliders", label: "Slider count", type: "number"},
        {path: "count_spinners", label: "Spinner count", type: "number"},
        {path: "passcount", label: "Pass count", type: "number"},
        {path: "playcount", label: "Play count", type: "number"},
    ]},
] satisfies GroupsFor<"BeatmapListings">;

function relatedGroups<P extends string, G extends readonly FilterGroup[]>(prefix: P, label: string, groups: G) {
    return groups.map(group => ({
        title: `Included ${label.toLowerCase()} · ${group.title}`,
        fields: group.fields.map(field => ({
            ...field,
            path: `${prefix}.${field.path}` as `${P}.${G[number]["fields"][number]["path"]}`,
            label: `${label} · ${field.label}`,
        })),
    }));
}

const beatmapsetListingGroups = [
    ...beatmapsetGroups,
    ...relatedGroups("beatmap_snapshots", "Beatmaps", beatmapGroups),
] satisfies GroupsFor<"BeatmapsetListings">;
const beatmapListingGroups = [
    ...beatmapGroups,
    ...relatedGroups("beatmapset_snapshots", "Beatmapsets", beatmapsetGroups),
] satisfies GroupsFor<"BeatmapListings">;

export const filterGroups = {
    Users: [{title: "User", fields: [
        {path: "id", label: "User ID", type: "number", integer: true},
        {path: "profile.username", label: "Username", type: "string"},
        {path: "profile.country_code", label: "Country code", type: "string"},
        {path: "profile.is_restricted", label: "Restricted", type: "boolean"},
    ]}],
    Beatmapsets: [{title: "Beatmapset", fields: [
        {path: "id", label: "Set ID", type: "number", integer: true},
        {path: "user_id", label: "Uploader", type: "number", integer: true, lookup: "user"},
    ]}, ...beatmapsetGroups.map(group => ({...group, fields: group.fields.map(field => ({
        ...field, path: `snapshots.${field.path}` as const,
    }))}))],
    Beatmaps: [{title: "IDs", fields: [
        {path: "id", label: "Beatmap ID", type: "number", integer: true},
        {path: "beatmapset_id", label: "Set ID", type: "number", integer: true},
    ]}, ...beatmapGroups.map(group => ({...group, fields: group.fields.map(field => ({
        ...field, path: `snapshots.${field.path}` as const,
    }))}))],
    BeatmapsetListings: beatmapsetListingGroups,
    BeatmapListings: beatmapListingGroups,
    Queues: [{title: "Queue", fields: [
        {path: "user_id", label: "Owner", icon: MdPersonOutline, type: "number", integer: true, lookup: "user"},
        {path: "name", label: "Name", type: "string"},
        {path: "description", label: "Description", type: "string"},
        {path: "is_open", label: "Open", type: "boolean"},
        {path: "visibility", label: "Visibility", type: "enum", choices: [
            {value: 0, label: "Public"}, {value: 1, label: "Unlisted"}, {value: 2, label: "Private"},
        ]},
        {path: "created_at", label: "Created", type: "date"},
        {path: "updated_at", label: "Updated", type: "date"},
    ]}],
    Requests: [{title: "Request", fields: [
        {path: "user_id", label: "User", icon: MdPersonOutline, type: "number", integer: true, lookup: "user"},
        {path: "beatmapset_id", label: "Beatmapset ID", icon: MdOutlineNumbers, type: "number", integer: true},
        {path: "queue_id", label: "Queue ID", icon: MdOutlineNumbers, type: "number", integer: true},
        // No range operators: the status numbers are identifiers, not a ranking.
        {path: "status", label: "Request Status", icon: MdOutlineNumbers, type: "enum", choiceBadge: "request-status", operators: enumOperators, choices: requestStatusChoices},
        {path: "comment", label: "Comment", icon: BsTextareaT, type: "string", operators: requestCommentOperators},
        {path: "mv_checked", label: "MV checked", type: "boolean"},
        // Calendar inputs offer day boundaries, not exact timestamp equality or membership.
        {path: "created_at", label: "Request Creation Date", icon: MdOutlineCalendarToday, type: "date"},
        {path: "updated_at", label: "Request Update Date", icon: MdOutlineEditCalendar, type: "date"},
    ]}],
} satisfies {[K in EndpointKey]: GroupsFor<K>};

type SortOption = {field: string; label: string};
const beatmapsetSortOptions = [
    {field: BeatmapsetSnapshotSortingEnum.Title, label: "Title"},
    {field: BeatmapsetSnapshotSortingEnum.Artist, label: "Artist"},
    {field: BeatmapsetSnapshotSortingEnum.Creator, label: "Creator"},
    {field: BeatmapsetSnapshotSortingEnum.LastUpdated, label: "Last updated"},
    {field: BeatmapsetSnapshotSortingEnum.SubmittedDate, label: "Submitted"},
    {field: BeatmapsetSnapshotSortingEnum.BPM, label: "BPM"},
    {field: BeatmapsetSnapshotSortingEnum.PlayCount, label: "Plays"},
    {field: BeatmapsetSnapshotSortingEnum.FavouriteCount, label: "Favourites"},
    {field: BeatmapsetSnapshotSortingEnum.Rating, label: "Rating"},
    {field: BeatmapsetSnapshotSortingEnum.ListingUpdatedAt, label: "Listing updated"},
];

export const sortOptions = {
    Users: [{field: UserSortingEnum.ID, label: "User ID"}],
    Beatmapsets: [
        {field: BeatmapsetSortingEnum.ID, label: "Set ID"},
        {field: BeatmapsetSortingEnum.UserID, label: "Creator ID"},
    ],
    Beatmaps: [
        {field: BeatmapSortingEnum.ID, label: "Beatmap ID"},
        {field: BeatmapSortingEnum.BeatmapsetID, label: "Set ID"},
    ],
    BeatmapsetListings: beatmapsetSortOptions,
    BeatmapListings: [
        {field: BeatmapSnapshotSortingEnum.DifficultyRating, label: "Star rating"},
        {field: BeatmapSnapshotSortingEnum.Version, label: "Difficulty name"},
        {field: BeatmapSnapshotSortingEnum.BPM, label: "BPM"},
        {field: BeatmapSnapshotSortingEnum.AR, label: "AR"},
        {field: BeatmapSnapshotSortingEnum.CS, label: "CS"},
        {field: BeatmapSnapshotSortingEnum.Drain, label: "HP"},
        {field: BeatmapSnapshotSortingEnum.Accuracy, label: "OD"},
        {field: BeatmapSnapshotSortingEnum.HitLength, label: "Drain time"},
        {field: BeatmapSnapshotSortingEnum.LastUpdated, label: "Last updated"},
    ],
    Queues: [
        {field: QueueSortingEnum.Name, label: "Name"},
        {field: QueueSortingEnum.CreatedAt, label: "Created"},
        {field: QueueSortingEnum.UpdatedAt, label: "Updated"},
        {field: QueueSortingEnum.IsOpen, label: "Open"},
        {field: QueueSortingEnum.Visibility, label: "Visibility"},
    ],
    Requests: [
        {field: RequestSortingEnum.CreatedAt, label: "Requested"},
        {field: RequestSortingEnum.UpdatedAt, label: "Updated"},
        {field: RequestSortingEnum.Status, label: "Status"},
        {field: RequestSortingEnum.UserID, label: "User ID"},
        {field: RequestSortingEnum.BeatmapsetID, label: "Beatmapset ID"},
    ],
} satisfies {[K in EndpointKey]: (Omit<SortOption, "field"> & {field: EndpointSpecification[K]["sorting"][number]["field"]})[]};
