import {Suspense} from "react";
import SearchBar, {SearchFilterChips} from "@/components/new/layout/topbar/search-bar";
import AuthButton from "@/components/new/layout/topbar/auth-button";
import TopbarToggle from "@/components/new/layout/topbar/topbar-toggle";
import RequestButton from "@/components/new/layout/topbar/request-button";
import TopbarFrame from "@/components/new/layout/topbar/topbar-frame";

const Topbar = () => {
    return (
        <TopbarFrame
            className="sticky top-0 z-20 -mr-[var(--player-dock-right,0px)] flex min-w-0 flex-1 flex-col gap-3 bg-white p-5 backdrop-blur-sm sm:px-5 sm:py-9 sm:[&:has(~[data-page-tabs])]:pb-5 dark:bg-transparent dark:backdrop-brightness-[0.1]">
            <div className="flex min-w-0 items-center gap-4">
                <TopbarToggle/>
                <div className="flex min-w-0 flex-1 gap-4 justify-end items-center transition-all duration-300">
                    <Suspense fallback={null}>
                        <SearchBar/>
                    </Suspense>

                    <RequestButton/>

                    <AuthButton/>
                </div>
            </div>
            <Suspense fallback={null}>
                <SearchFilterChips/>
            </Suspense>
        </TopbarFrame>
    );
}

export default Topbar;

