import type {Key, ReactNode} from "react";
import type {Layout} from "@/components/new/infinite-resource-list";
import type {InfiniteParams} from "@/hooks/use-swr-infinite-wrapper";
import type {EndpointDefinition, EndpointKey, EndpointSpecification} from "@/types/endpoints";

/** One resource of the endpoint's list. */
export type ResourceItem<K extends EndpointKey> = EndpointSpecification[K]["page"][number];

/** What every resource list takes, however it loads and pages its resources. */
export type ResourceListBaseProps<K extends EndpointKey> = {
    title: string;

    endpoint: EndpointDefinition<K>;
    defaults?: InfiniteParams<K>;
    defaultLayout?: Layout;

    showControls?: boolean;
    showLayoutSwitch?: boolean;
    showSearch?: boolean;
    showFilters?: boolean;
    showSorting?: boolean;
    showGrouping?: boolean;
    editMode?: boolean;
    /** Page-level buttons shown after the list controls. */
    actions?: ReactNode;

    loader: (view: Layout) => ReactNode;
    /** Return a stable resource identity. */
    itemKey: (item: ResourceItem<K>, index: number) => Key;
    renderItem: (item: ResourceItem<K>, view: Layout, editMode?: boolean) => ReactNode;
};
