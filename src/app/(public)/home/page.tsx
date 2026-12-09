import type {Metadata} from 'next';
import BeatmapsetListings from "@/components/new/beatmapset-listings";
import {BeatmapsetSnapshotSortingEnum, Order} from "@/types/sorting";
import PageContent from "@/components/new/layout/page-content";
import {fetchFirstPage} from "@/lib/server-resource-page";
import {BeatmapsetListingsEndpoint} from "@/types/endpoints";

export const metadata: Metadata = {
    title: 'Home',
    alternates: {
        canonical: '/home',
    },
};

const DEFAULT_SORTING = [
    {
        field: BeatmapsetSnapshotSortingEnum.ListingUpdatedAt,
        order: Order.Descending,
    },
];

const Home = async () => {
    const initialPage = await fetchFirstPage(BeatmapsetListingsEndpoint, {}, {sorting: DEFAULT_SORTING});

    return (
        <PageContent className="flex flex-col gap-6">
            <BeatmapsetListings
                title="Latest Beatmapsets"
                defaultSorting={DEFAULT_SORTING}
                initialPage={initialPage}
                showSorting={false}
                showGrouping={false}
                showFilters={false}
                showSearch={false}
            />
        </PageContent>
    );
};

export default Home;
