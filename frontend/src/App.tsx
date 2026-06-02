import { Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import GamePage from "./pages/GamePage";
import LeaderboardPage from "./pages/LeaderboardPage";
import LobbyPage from "./pages/LobbyPage";
import LoginPage from "./pages/LoginPage";
import ProfilePage from "./pages/ProfilePage";
import RegisterPage from "./pages/RegisterPage";

// App — только маршрутизация, никакой логики.
// Routes — аналог switch/case для URL: первый совпавший Route рендерится.
// ProtectedRoute проверяет наличие токена — если нет, редиректит на /login.
export default function App() {
    return (
        <Routes>
            {/* Публичные маршруты — доступны без авторизации */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Защищённые маршруты — ProtectedRoute оборачивает их как родитель */}
            {/* Outlet внутри ProtectedRoute рендерит дочерний Route если токен есть */}
            <Route element={<ProtectedRoute />}>
                <Route path="/" element={<LobbyPage />} />
                <Route path="/rooms/:roomId" element={<GamePage />} />
                <Route path="/leaderboard" element={<LeaderboardPage />} />
                <Route path="/players/:playerId" element={<ProfilePage />} />
            </Route>

            {/* Любой неизвестный путь — редирект на главную */}
            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    );
}
