import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface AuthPlayer {
    id: string;
    username: string;
    elo: number;
    peak_elo: number;
}

interface AuthState {
    accessToken: string | null;
    refreshToken: string | null;
    player: AuthPlayer | null;
    setAuth: (accessToken: string, refreshToken: string, player: AuthPlayer) => void;
    logout: () => void;
}

export const useAuthStore = create<AuthState>()(
    persist(
        (set) => ({
            accessToken: null,
            refreshToken: null,
            player: null,
            setAuth: (accessToken, refreshToken, player) =>
                set({ accessToken, refreshToken, player }),
            logout: () => set({ accessToken: null, refreshToken: null, player: null }),
        }),
        { name: "rps-auth" }
    )
);
