import React, { FC } from "react";
import { useAuth } from "@/context/auth-context";
import Link from "next/link";
import {Button} from "@/components/ui/button";
import { MdEdit } from "react-icons/md";
import { Queue } from "@/types/queue";
import {canManageQueue} from "@/lib/queue-permissions";

interface ManageQueueButtonProps {
    queue: Queue;
}

const ManageQueueButton: FC<ManageQueueButtonProps> = ({ queue }) => {
    const { user, isAdmin } = useAuth();
    const canManage = canManageQueue(queue, user, isAdmin);

    return canManage && (
        <Button asChild rounded="full" size="lg">
            <Link href={`/queues/${queue.id}/manage`} aria-label="Manage Queue">
                <MdEdit className="size-6" aria-hidden="true"/>
                <span className="lg:block hidden">Manage Queue</span>
            </Link>
        </Button>
    );
};

export default ManageQueueButton;
