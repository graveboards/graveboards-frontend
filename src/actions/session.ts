import "server-only";
import {cookies} from "next/headers";
import {JWTPayload, jwtVerify, SignJWT} from "jose";

interface Session extends JWTPayload {
    userId: string;
    token: string;
    iat?: number;
    exp?: number;
    sub?: string;
    iss?: string;
}

// The fallback is public, so anyone can sign a session with it. Only local development may use it.
const sessionSecret = process.env.SESSION_SECRET || process.env.JWT_SECRET
    || (process.env.NODE_ENV === "development" ? "development-session-secret" : undefined);

// Checked on use rather than on import, because `next build` runs without secrets.
const getSessionKey = () => {
    if (!sessionSecret) {
        // Logged here because callers treat a failure as "not signed in".
        console.error("SESSION_SECRET is not set: sessions are rejected and sign-in fails.");
        throw new Error("SESSION_SECRET is not set");
    }

    return new TextEncoder().encode(sessionSecret);
};

export const decrypt = async (session?: string) => {
    try {
        if (!session) {
            return null;
        }

        const {payload} = await jwtVerify(session, getSessionKey(), {algorithms: ["HS256"]});

        return payload;
    } catch {
        return null;
    }
}

export const encrypt = async (payload: JWTPayload) => {
    return new SignJWT(payload)
        .setProtectedHeader({alg: "HS256"})
        .setIssuedAt()
        .setExpirationTime('1day')
        .sign(getSessionKey())
}

export const createSession = async (token: string, payload: JWTPayload) => {
    const expires = payload.exp ? new Date(payload.exp * 1000) : new Date(Date.now() + 1000 * 60 * 60 * 24);

    const userId = payload.sub;

    if (!userId) {
        throw new Error("User ID is missing in payload");
    }

    const session = await encrypt({
        userId,
        token,
        ...payload
    });

    (await cookies()).set("session", session, {
        httpOnly: true,
        secure: true,
        sameSite: "lax",
        path: "/",
        expires,
    });
};

export const verifySession = async () => {
    const cookie = (await cookies()).get("session")?.value;
    const session = await decrypt(cookie);

    if (!session?.userId) {
        return null;
    }

    return session as Session;
}

export const deleteSession = async () => {
    const cookieStore = await cookies();

    if (cookieStore.get("session")) {
        cookieStore.delete("session");
    }
}
