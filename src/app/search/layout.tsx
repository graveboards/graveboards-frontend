import React, {Suspense} from 'react';
import {Metadata} from "next";
import SearchScopeBar from "@/components/new/layout/search/search-scope-bar";
import PageContent from "@/components/new/layout/page-content";

export const metadata: Metadata = {
    title: 'Search | Graveboards',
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
