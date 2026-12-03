import {NextRequest, NextResponse} from "next/server";
import {loginUser} from "@/actions/auth";
import {LoginRateLimitedError} from "@/lib/errors";
import {absoluteUrl} from "@/lib/base-url";
import {AUTH_RETURN_PATH_COOKIE, decodeAuthReturnPath} from "@/lib/auth-return-path";

const redirectAfterAuth = (request: NextRequest, reason?: string) => {
    const returnPath = decodeAuthReturnPath(
        request.cookies.get(AUTH_RETURN_PATH_COOKIE)?.value,
    );
    const fallbackUrl = absoluteUrl(request, "/home");
    const candidateUrl = absoluteUrl(request, returnPath);
    const url = candidateUrl.origin === fallbackUrl.origin ? candidateUrl : fallbackUrl;

    if (reason) {
        url.searchParams.set("auth_error", reason);
    }

    const response = NextResponse.redirect(url);
    response.cookies.delete(AUTH_RETURN_PATH_COOKIE);

    return response;
};

export async function GET(request: NextRequest) {
    const params = request.nextUrl.searchParams;

    const code = params.get("code");
    const state = params.get("state");
    const error = params.get("error");

    if (error || !code || !state) {
        return redirectAfterAuth(request, "cancelled");
    }

    try {
        await loginUser(code, state);
    } catch (e) {
        if (e instanceof LoginRateLimitedError) {
            return redirectAfterAuth(request, "rate_limited");
        }

        return redirectAfterAuth(request, "failed");
    }

    return redirectAfterAuth(request);
}
