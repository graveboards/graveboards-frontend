import type {Metadata} from 'next';
import BeatmapsetListings from "@/components/new/beatmapset-listings";
import {BeatmapsetSnapshotSortingEnum, Order} from "@/types/sorting";
import PageContent from "@/components/new/layout/page-content";

export const metadata: Metadata = {
    title: 'Home',
    alternates: {
        canonical: '/home',
    },
};

const Home = () => {
    return (
        <PageContent className="flex flex-col gap-6">
            <BeatmapsetListings
                title="Latest Beatmapsets"
                defaultSorting={[
                    {
                        field: BeatmapsetSnapshotSortingEnum.ListingUpdatedAt,
                        order: Order.Descending,
                    }
                ]}
                showSorting={false}
                showGrouping={false}
                showFilters={false}
                showSearch={false}
            />
        </PageContent>
    );
};

export default Home;
