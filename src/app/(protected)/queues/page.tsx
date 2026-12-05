import React from 'react';
import CreateQueueButton from "@/components/new/queues/create-queue-button";
import Queues from "@/components/new/queues";
import PageContent from "@/components/new/layout/page-content";

const QueuesPage = () => {
    return (
        <PageContent>
            <Queues title="Queues" showLayoutSwitch={false} actions={<CreateQueueButton/>}/>
        </PageContent>
    );
};

export default QueuesPage;
