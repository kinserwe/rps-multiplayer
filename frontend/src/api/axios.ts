import axios from "axios";
import { useAuthStore } from "../store/auth";

const BASE = import.meta.env.VITE_API_URL ?? "http://localhost:8001/api/";

const api = axios.create({ baseURL: BASE });

api.interceptors.request.use((config) => {
    const token = useAuthStore.getState().accessToken;
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

let refreshing = false;
let queue: Array<() => void> = [];

api.interceptors.response.use(
    (res) => res,
    async (error) => {
        const original = error.config;
        if (error.response?.status !== 401 || original._retry) {
            return Promise.reject(error);
        }
        original._retry = true;

        if (refreshing) {
            return new Promise((resolve) => {
                queue.push(() => resolve(api(original)));
            });
        }

        refreshing = true;
        const { refreshToken, setAuth, logout, player } = useAuthStore.getState();
        try {
            const res = await axios.post(`${BASE}auth/refresh`, {
                refresh_token: refreshToken,
            });
            const { access_token, refresh_token } = res.data;
            setAuth(access_token, refresh_token, player!);
            queue.forEach((cb) => cb());
            queue = [];
            return api(original);
        } catch {
            logout();
            return Promise.reject(error);
        } finally {
            refreshing = false;
        }
    }
);

export default api;
