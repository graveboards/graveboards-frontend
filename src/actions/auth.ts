"use server";

import {createSession, deleteSession, verifySession} from "@/actions/session";
import {headers} from "next/headers";
import {cache} from "react";
import {User} from "@/types/user";
import {JWTPayload} from "jose";
import {SERVER_API_URL} from "@/lib/server-api-url";
import {LoginRateLimitedError} from "@/lib/errors";
import {cookies} from "next/headers";
import {AUTH_RETURN_PATH_COOKIE, safeAuthReturnPath} from "@/lib/auth-return-path";

const API_URL = SERVER_API_URL;

const getClientIp = async (): Promise<string | undefined> => {
    const forwardedFor = (await headers()).get("x-forwarded-for");

    if (!forwardedFor) {
        return undefined;
    }

    // Traefik appends the immediate peer (the real client at the edge) as the
    // last value, so take the final segment to avoid trusting client-supplied
    // entries.
    return forwardedFor.split(",").pop()?.trim();
};

const clientIpHeader = async (): Promise<Record<string, string>> => {
    const clientIp = await getClientIp();

    return clientIp ? {"X-Real-IP": clientIp} : {};
};

export interface LoginResponse {
    authorization_url: string;
    state: string;
}

export const startOAuth = async (
    _previousState: LoginResponse | null,
    returnPath: string,
): Promise<LoginResponse | null> => {
    const response = await fetch(`${API_URL}/login`, {
        method: "GET",
        headers: {
            "Content-Type": "application/json",
            ...await clientIpHeader(),
        }
    });

    if (!response.ok) {
        return null;
    }

    const login = await response.json() as LoginResponse;
    const cookieStore = await cookies();

    cookieStore.set(AUTH_RETURN_PATH_COOKIE, encodeURIComponent(safeAuthReturnPath(returnPath)), {
        httpOnly: true,
        maxAge: 10 * 60,
        path: "/",
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
    });

    return login;
};

export interface CodeResponse {
    token: string;
}

export const loginUser = async (code: string, state: string) => {
    const response = await fetch(`${API_URL}/token`, {
        method: "POST",
        headers: {
            "Content-Type": "application/x-www-form-urlencoded",
            ...await clientIpHeader(),
        },
        body: new URLSearchParams({code, state}).toString()
    });

    if (response.status === 429) {
        throw new LoginRateLimitedError("osu! is rate limiting this app");
    }

    if (!response.ok) {
        throw new Error("Failed to fetch token");
    }

    const {token} = await response.json() as CodeResponse;

    try {
        const payload = await verifyToken(token);

        await createSession(token, payload);
    } catch {
        throw new Error("Authentication failed");
    }

};

export const verifyToken = async (token: string) => {
    const response = await fetch(`${API_URL}/token?token=${token}`, {
        method: "GET",
        headers: {
            "Content-Type": "application/x-www-form-urlencoded",
            ...await clientIpHeader(),
        }
    });

    if (!response.ok) {
        throw new Error("Token is invalid");
    }

    return await response.json() as JWTPayload;
};

export const logoutUser = async () => {
    await deleteSession();
}

export const fetchUser = cache(async () => {
    const session = await verifySession();

    if (!session) {
        return;
    }

    const response = await fetch(`${API_URL}/users/${session.userId}?include[profile][groups]=true&include[roles][id]=true&include[roles][name]=true`, {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session.token}`,
        },
    });

    if (!response.ok) {
        throw new Error(`Failed to fetch current user: backend returned ${response.status}.`);
    }

    return await response.json() as User;
});

