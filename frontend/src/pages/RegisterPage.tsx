import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/axios";

export default function RegisterPage() {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");
        setLoading(true);
        try {
            await api.post("auth/register", { username, password });
            navigate("/login");
        } catch (err: unknown) {
            const msg =
                (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
            setError(msg ?? "Ошибка регистрации");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
            <div className="w-full max-w-sm">
                <div className="text-center mb-8">
                    <h1 className="text-2xl font-bold text-gray-900">Регистрация</h1>
                    <p className="text-gray-500 text-sm mt-1">Создайте аккаунт и начните играть</p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-3">
                    <input
                        type="text"
                        placeholder="Имя пользователя (от 3 символов)"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        className="w-full bg-white border border-gray-200 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 text-gray-900 text-sm px-4 py-3 rounded-xl outline-none placeholder-gray-400 transition-all"
                        minLength={3}
                        required
                    />
                    <input
                        type="password"
                        placeholder="Пароль (от 8 символов)"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full bg-white border border-gray-200 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 text-gray-900 text-sm px-4 py-3 rounded-xl outline-none placeholder-gray-400 transition-all"
                        minLength={8}
                        required
                    />

                    {error && <p className="text-red-500 text-xs text-center">{error}</p>}

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 active:scale-95 text-white font-semibold py-3 rounded-xl transition-all text-sm"
                    >
                        {loading ? "Создание..." : "Создать аккаунт"}
                    </button>
                </form>

                <p className="text-center text-sm text-gray-500 mt-5">
                    Уже есть аккаунт?{" "}
                    <Link to="/login" className="text-indigo-600 hover:text-indigo-500 font-medium">
                        Войти
                    </Link>
                </p>
            </div>
        </div>
    );
}
