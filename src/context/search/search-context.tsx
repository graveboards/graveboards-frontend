'use client';

import React, {createContext, FC, useCallback, useContext, useRef, useState} from "react";

interface SearchContextType {
    search: string;
    setSearch: (src: string) => void;
    registerCancelPendingSearch: (cancel: (() => void) | null) => void;
    cancelPendingSearch: () => void;
}

export const SearchContext = createContext<SearchContextType>({
    search: "",
    setSearch: () => {},
    registerCancelPendingSearch: () => {},
    cancelPendingSearch: () => {},
});

export const SearchProvider: FC<{ children: React.ReactNode }> = ({children}) => {
    const [search, setSearch] = useState<string>("");
    const cancelRef = useRef<(() => void) | null>(null);

    const registerCancelPendingSearch = useCallback((cancel: (() => void) | null) => {
        cancelRef.current = cancel;
    }, []);

    const cancelPendingSearch = useCallback(() => {
        cancelRef.current?.();
    }, []);

    return (
        <SearchContext.Provider value={{
            search,
            setSearch,
            registerCancelPendingSearch,
            cancelPendingSearch,
        }}>
            {children}
        </SearchContext.Provider>
    );
};

export const useSearch = () => useContext(SearchContext);
