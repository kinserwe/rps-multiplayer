import { Link, useNavigate } from "react-router-dom";
import { useAuthStore } from "../store/auth";

export default function Navbar() {
    const { player, logout } = useAuthStore();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate("/login");
    };

    return (
        <nav className="bg-white border-b border-gray-200 px-5 py-3 flex items-center justify-between">
            <Link to="/" className="font-bold text-sm text-gray-900 tracking-tight">
                Главная
            </Link>
            <div className="flex items-center gap-4">
                <Link to="/leaderboard" className="text-sm text-gray-500 hover:text-gray-900 transition-colors">
                    Рейтинг
                </Link>
                {player && (
                    <Link
                        to={`/players/${player.id}`}
                        className="text-sm text-gray-500 hover:text-gray-900 transition-colors"
                    >
                        {player.username}
                    </Link>
                )}
                <button
                    onClick={handleLogout}
                    className="text-sm text-gray-400 hover:text-red-500 transition-colors"
                >
                    Выйти
                </button>
            </div>
        </nav>
    );
}
