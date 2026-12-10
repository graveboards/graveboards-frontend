import React from 'react';
import SearchContent from "@/components/new/search/search-content";
import {isSearchScope} from "@/lib/search-url";

interface PageProps {
    searchParams: Promise<{ scope?: string }>;
}

const Page = async ({searchParams}: PageProps) => {
    const sp = await searchParams;

    const requestedScope = sp.scope ?? null;
    const scope = isSearchScope(requestedScope) ? requestedScope : "beatmapsets";

    return <SearchContent scope={scope}/>;
};

export default Page;
