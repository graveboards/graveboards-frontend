import Link from "next/link";
import {MdSearchOff} from "react-icons/md";
import PageContent from "@/components/new/layout/page-content";

const NotFound = () => (
    <PageContent>
        <section className="flex min-h-80 flex-col items-center justify-center gap-2 px-6 text-center">
            <MdSearchOff className="size-10 text-tertiary-600 dark:text-tertiary-400" aria-hidden="true"/>
            <p className="text-sm font-semibold text-primary-500">404</p>
            <h1 className="text-2xl font-bold">Page not found</h1>
            <p className="max-w-md text-tertiary-600 dark:text-tertiary-400">
                This page does not exist. It may have moved, or the link may be wrong.
            </p>
            <Link href="/home" className="mt-2 font-semibold text-primary-500 hover:underline">
                Go to the home page
            </Link>
        </section>
    </PageContent>
);

export default NotFound;
