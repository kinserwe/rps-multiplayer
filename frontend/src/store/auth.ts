import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface AuthPlayer {
    id: string;
    username: string;
    elo: number;
    peak_elo: number;
}

// Глобальное состояние авторизации — доступно в любом компоненте без передачи через пропсы.
// persist сохраняет стор в localStorage: после перезагрузки страницы пользователь остаётся залогинен.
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
            // После logout ProtectedRoute увидит accessToken=null и перенаправит на /login
            logout: () => set({ accessToken: null, refreshToken: null, player: null }),
        }),
        { name: "rps-auth" }
    )
);
