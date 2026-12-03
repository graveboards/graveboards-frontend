"use client";

import React, {createContext, useContext} from "react";
import { User } from "@/types/user";
import { fetchUser, logoutUser as logoutUser } from "@/actions/auth";
import toast from "react-hot-toast";
import {isAdminUser} from "@/lib/queue-permissions";
import useSWR from "swr";

interface AuthContextType {
    user: User | null;
    isLoading: boolean;
    isAuthenticated: boolean;
    isAdmin: boolean;
    logout: () => void;
}

export const AuthContext = createContext<AuthContextType>({
    user: null,
    isLoading: true,
    isAuthenticated: false,
    isAdmin: false,
    logout: () => {
    }
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const {
        data: user = null,
        isLoading,
        mutate,
    } = useSWR<User | null>(
        "auth/current-user",
        async () => (await fetchUser()) ?? null,
        {
            revalidateOnFocus: false,
            shouldRetryOnError: false,
            onError: () => {
                toast.error("We couldn't load your session. Please sign in again.");
            },
        },
    );

    const isAuthenticated = !!user;

    const isAdmin = isAdminUser(user);

    const logout = async () => {
        try {
            await logoutUser();
        } catch {
            toast.error("We couldn't sign you out. Please try again.");
            return;
        }

        await mutate(null, {revalidate: false});
        window.location.reload();
    };

    return (
        <AuthContext.Provider value={{ user, isLoading, isAuthenticated, isAdmin, logout }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
