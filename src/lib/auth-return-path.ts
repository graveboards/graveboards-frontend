export const AUTH_RETURN_PATH_COOKIE = "auth_return_path";

const FALLBACK_RETURN_PATH = "/home";
const RETURN_PATH_ORIGIN = "https://graveboards.local";

export const safeAuthReturnPath = (value?: string | null) => {
    if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
        return FALLBACK_RETURN_PATH;
    }

    try {
        const url = new URL(value, RETURN_PATH_ORIGIN);

        if (
            url.origin !== RETURN_PATH_ORIGIN
            || !url.pathname.startsWith("/")
            || url.pathname.startsWith("//")
            || url.pathname === "/callback"
            || url.pathname.startsWith("/callback/")
        ) {
            return FALLBACK_RETURN_PATH;
        }

        return `${url.pathname}${url.search}`;
    } catch {
        return FALLBACK_RETURN_PATH;
    }
};

export const decodeAuthReturnPath = (value?: string | null) => {
    try {
        return safeAuthReturnPath(value ? decodeURIComponent(value) : value);
    } catch {
        return FALLBACK_RETURN_PATH;
    }
};
