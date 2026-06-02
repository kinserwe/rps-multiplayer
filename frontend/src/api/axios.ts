import axios from "axios";
import { useAuthStore } from "../store/auth";

const BASE = import.meta.env.VITE_API_URL ?? "http://localhost:8001/api/";

const api = axios.create({ baseURL: BASE });

// Перед каждым запросом берём актуальный токен из стора и добавляем в заголовок.
// Токен может обновиться (после refresh) — поэтому читаем его в момент запроса, не заранее.
api.interceptors.request.use((config) => {
    const token = useAuthStore.getState().accessToken;
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

// Защита от гонки: если несколько запросов одновременно получили 401,
// делаем только один refresh, остальные ждут и повторяются после обновления токена.
let refreshing = false;
let queue: Array<() => void> = [];

// Когда сервер вернул 401 (токен истёк) — автоматически обновляем токены и повторяем запрос.
// Пользователь этого не замечает: запрос просто выполняется чуть позже.
api.interceptors.response.use(
    (res) => res,
    async (error) => {
        const original = error.config;
        // _retry — защита от бесконечной петли если сам refresh вернёт 401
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
            // Используем чистый axios (не api) — иначе попадём в этот же интерсептор снова
            const res = await axios.post(`${BASE}auth/refresh`, {
                refresh_token: refreshToken,
            });
            const { access_token, refresh_token } = res.data;
            setAuth(access_token, refresh_token, player!);
            queue.forEach((cb) => cb());
            queue = [];
            return api(original);  // повторяем исходный запрос с новым токеном
        } catch {
            // Refresh провалился (refresh token тоже истёк) — выкидываем на логин
            logout();
            return Promise.reject(error);
        } finally {
            refreshing = false;
        }
    }
);

export default api;
