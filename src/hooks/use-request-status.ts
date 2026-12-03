import {startTransition, useActionState} from "react";
import toast from "react-hot-toast";
import {patchRequest} from "@/actions/requests";
import {useRevalidateRequests} from "@/hooks/use-revalidate-requests";
import type {Request, RequestStatus} from "@/types/request";

/** Changes a request's status and shows the new one while the lists refetch. */
export const useRequestStatus = (request: Request) => {
    const revalidateRequests = useRevalidateRequests();

    const [state, dispatch, isPending] = useActionState(async (prevState: {
        baseStatus: RequestStatus;
        status: RequestStatus;
    }, status: RequestStatus) => {
        const currentStatus = prevState.baseStatus === request.status ? prevState.status : request.status;
        const unchanged = {baseStatus: request.status, status: currentStatus};

        if (status === currentStatus) return unchanged;

        let succeeded = false;
        try {
            succeeded = Boolean(await patchRequest(request.id, {status}));
        } catch {
            succeeded = false;
        }

        if (succeeded) {
            toast.success("Request status updated");
        } else {
            toast.error("Failed to update request status");
        }

        // Also after a failure: it usually means the request changed since it was loaded.
        await revalidateRequests();
        return succeeded ? {baseStatus: request.status, status} : unchanged;
    }, {baseStatus: request.status, status: request.status});

    return {
        status: state.baseStatus === request.status ? state.status : request.status,
        isPending,
        changeStatus: (status: RequestStatus) => startTransition(() => dispatch(status)),
    };
};
