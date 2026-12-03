import type {Metadata} from 'next';
import {BeatmapSnapshotSortingEnum, Order} from "@/types/sorting";
import BeatmapListings from "@/components/new/beatmap-listings";
import PageContent from "@/components/new/layout/page-content";

export const metadata: Metadata = {
    title: 'Beatmaps | Graveboards',
};

const Home = () => {
    return (
        <PageContent className="flex flex-col gap-6">
            <BeatmapListings
                title="Latest Beatmaps"
                defaultSorting={[
                    {
                        field: BeatmapSnapshotSortingEnum.LastUpdated,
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
