import {createContext, startTransition, useActionState, useContext} from "react";
import toast from "react-hot-toast";
import {patchRequest, type PatchRequestResult} from "@/actions/requests";
import {useRevalidateRequests} from "@/hooks/use-revalidate-requests";
import type {Request, RequestStatus} from "@/types/request";

/**
 * Lets a screen that shows many requests at once, such as the queue board, take over status changes
 * from the cards inside it, so that a request can move between its columns at once.
 */
export const RequestStatusControlContext = createContext<{
    statusOf: (request: Request) => RequestStatus;
    isBusy: (request: Request) => boolean;
    move: (request: Request, status: RequestStatus) => void;
} | null>(null);

/** Changes a request's status. The new one is shown until the request is loaded again. */
export const useRequestStatus = (request: Request) => {
    const revalidateRequests = useRevalidateRequests();
    const control = useContext(RequestStatusControlContext);

    const [state, dispatch, isPending] = useActionState(async (prevState: {
        revision: string;
        status: RequestStatus;
    }, status: RequestStatus) => {
        const currentStatus = prevState.revision === request.updated_at ? prevState.status : request.status;
        const unchanged = {revision: request.updated_at, status: currentStatus};

        if (status === currentStatus) return unchanged;

        let result: PatchRequestResult;
        try {
            result = await patchRequest(request.id, {status}, currentStatus);
        } catch {
            result = {ok: false};
        }

        if (result.ok) {
            toast.success("Request status updated");
        } else {
            toast.error(result.reason ?? "Failed to update request status");
        }

        // Also after a failure: it usually means the request changed since it was loaded.
        await revalidateRequests();
        return result.ok ? {revision: request.updated_at, status} : unchanged;
    }, {revision: request.updated_at, status: request.status});

    if (control) {
        return {
            status: control.statusOf(request),
            isPending: control.isBusy(request),
            changeStatus: (status: RequestStatus) => control.move(request, status),
        };
    }

    return {
        status: state.revision === request.updated_at ? state.status : request.status,
        isPending,
        changeStatus: (status: RequestStatus) => startTransition(() => dispatch(status)),
    };
};
