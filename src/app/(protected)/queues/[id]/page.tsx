import React, {FC} from "react";
import type {Metadata} from "next";
import {notFound} from "next/navigation";
import {QueueContent} from "@/components/new/queues/queue-content";
import {getQueueRouteAccess} from "@/lib/queue-route-access";

interface QueuePageProps {
    params: Promise<{ id: string }>;
}

export const generateMetadata = async ({params}: QueuePageProps): Promise<Metadata> => {
    const id = Number((await params).id);

    if (!Number.isInteger(id) || id < 0) {
        return {};
    }

    const {queue} = await getQueueRouteAccess(id);

    return {title: queue.name};
};

const QueuePage: FC<QueuePageProps> = async ({params}) => {
    const id = Number((await params).id);

    if (!Number.isInteger(id) || id < 0) {
        notFound();
    }

    const {queue} = await getQueueRouteAccess(id);

    return <QueueContent queue={queue}/>;
};

export default QueuePage;

