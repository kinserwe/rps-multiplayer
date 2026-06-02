import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/axios";
import { useAuthStore } from "../store/auth";

export default function LoginPage() {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const { setAuth } = useAuthStore();
    const navigate = useNavigate();

    const handleSubmit = async (e: React.SubmitEvent) => {
        e.preventDefault();
        setError("");
        setLoading(true);
        try {
            const tokenRes = await api.post("auth/login", { username, password });
            const { access_token, refresh_token } = tokenRes.data;
            const meRes = await api.get("auth/me", {
                headers: { Authorization: `Bearer ${access_token}` },
            });
            setAuth(access_token, refresh_token, meRes.data);
            navigate("/");
        } catch {
            setError("Неверное имя пользователя или пароль");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
            <div className="w-full max-w-sm">
                <div className="text-center mb-8">
                    <h1 className="text-2xl font-bold text-gray-900">С возвращением</h1>
                    <p className="text-gray-500 text-sm mt-1">Войдите в аккаунт</p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-3">
                    <input
                        type="text"
                        placeholder="Имя пользователя"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        className="w-full bg-white border border-gray-200 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 text-gray-900 text-sm px-4 py-3 rounded-xl outline-none placeholder-gray-400 transition-all"
                        required
                    />
                    <input
                        type="password"
                        placeholder="Пароль"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full bg-white border border-gray-200 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 text-gray-900 text-sm px-4 py-3 rounded-xl outline-none placeholder-gray-400 transition-all"
                        required
                    />

                    {error && <p className="text-red-500 text-xs text-center">{error}</p>}

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 active:scale-95 text-white font-semibold py-3 rounded-xl transition-all text-sm"
                    >
                        {loading ? "Вход..." : "Войти"}
                    </button>
                </form>

                <p className="text-center text-sm text-gray-500 mt-5">
                    Нет аккаунта?{" "}
                    <Link to="/register" className="text-indigo-600 hover:text-indigo-500 font-medium">
                        Зарегистрироваться
                    </Link>
                </p>
            </div>
        </div>
    );
}
