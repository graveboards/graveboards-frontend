import {API_URL} from "@/lib/constants";
import type {UserProfile} from "@/types/user";
import {fetcher} from "@/utils/fetcher";

// Some profiles have no username yet; they can still be selected by ID.
export type LookupUser = UserProfile & {user_id: number};

export const splitUserInput = (input: string): string[] => input.split(/[,\r\n]+/).map(value => value.trim()).filter(Boolean);

export function matchesUserInput(user: LookupUser, input: string): boolean {
    return /^\d+$/.test(input)
        ? user.user_id === Number(input)
        : user.username?.toLowerCase() === input.replace(/^@/, "").toLowerCase();
}

async function fetchProfiles(params: URLSearchParams): Promise<LookupUser[]> {
    params.set("include[user_id]", "true");
    params.set("include[username]", "true");
    params.set("include[avatar_url]", "true");
    const profiles = await fetcher<UserProfile[]>(`${API_URL}/profiles?${params}`).catch(() => {
        throw new Error("Could not look up users. Please try again.");
    });
    return profiles.filter((profile): profile is LookupUser => Number.isSafeInteger(profile.user_id));
}

export async function getLookupUsers(ids: readonly string[]): Promise<LookupUser[]> {
    const validIds = [...new Set(ids.filter(id => /^\d+$/.test(id) && Number.isSafeInteger(Number(id))))];
    const users: LookupUser[] = [];
    for (let offset = 0; offset < validIds.length; offset += 100) {
        const params = new URLSearchParams({limit: "100"});
        validIds.slice(offset, offset + 100).forEach(id => params.append("filters[user_id][in]", id));
        users.push(...await fetchProfiles(params));
    }
    return users;
}

export async function lookupUsers(input: string): Promise<LookupUser[]> {
    const entries = [...new Set(splitUserInput(input))];
    if (entries.length > 50) throw new Error("Look up no more than 50 users at a time.");
    const users = await getLookupUsers(entries.filter(entry => /^\d+$/.test(entry)));
    const names = entries.filter(entry => !/^\d+$/.test(entry)).map(entry => entry.replace(/^@/, ""))
        .filter(name => /^[a-zA-Z0-9_\[\] -]{1,15}$/.test(name));

    // Literal, case-insensitive exact matches within the API's restricted regex syntax.
    // Small batches bound concurrent requests, including when a list is pasted.
    for (let offset = 0; offset < names.length; offset += 4) {
        const results = await Promise.all(names.slice(offset, offset + 4).map(name => {
            const pattern = [...name].map(character => /[a-z]/i.test(character)
                ? `[${character.toLowerCase()}${character.toUpperCase()}]`
                : character.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("");
            return fetchProfiles(new URLSearchParams({limit: "1", "filters[username][regex]": `^${pattern}$`}));
        }));
        users.push(...results.flat());
    }
    return [...new Map(users.map(user => [user.user_id, user])).values()];
}
