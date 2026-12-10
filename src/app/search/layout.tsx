import React, {Suspense} from 'react';
import {Metadata} from "next";
import SearchScopeBar from "@/components/new/layout/search/search-scope-bar";
import PageContent from "@/components/new/layout/page-content";

export const metadata: Metadata = {
    title: 'Search',
    // Result pages change with every query, so only the listings they link to are indexed.
    robots: {index: false, follow: true},
}

const Layout = async ({children}: { children: React.ReactNode }) => {
    return (
        <>
            <Suspense fallback={null}>
                <SearchScopeBar/>
            </Suspense>
            <PageContent>
                {children}
            </PageContent>
        </>
    )
};

export default Layout;
