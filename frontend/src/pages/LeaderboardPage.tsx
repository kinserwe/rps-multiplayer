import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import Navbar from "../components/Navbar";
import type { Player } from "../types";

export default function LeaderboardPage() {
    const [players, setPlayers] = useState<Player[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        api.get<Player[]>("matches/leaderboard")
            .then((r) => setPlayers(r.data))
            .finally(() => setLoading(false));
    }, []);

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col">
            <Navbar />
            <main className="flex-1 flex flex-col items-center p-8">
                <div className="w-full max-w-md">
                    <h2 className="text-lg font-bold text-gray-900 mb-6">Leaderboard</h2>

                    {loading ? (
                        <p className="text-gray-400 text-sm text-center py-10">Loading...</p>
                    ) : players.length === 0 ? (
                        <p className="text-gray-400 text-sm text-center py-10">No players yet</p>
                    ) : (
                        <div className="space-y-2">
                            {players.map((p, i) => (
                                <Link
                                    key={p.id}
                                    to={`/players/${p.id}`}
                                    className="flex items-center gap-4 px-4 py-3 bg-white border border-gray-200 rounded-xl hover:border-indigo-300 hover:shadow-sm transition-all shadow-sm"
                                >
                                    <span
                                        className={`text-sm font-bold w-6 text-center tabular-nums ${
                                            i === 0
                                                ? "text-yellow-500"
                                                : i === 1
                                                ? "text-gray-400"
                                                : i === 2
                                                ? "text-amber-600"
                                                : "text-gray-300"
                                        }`}
                                    >
                                        {i + 1}
                                    </span>
                                    <span className="flex-1 text-sm font-medium text-gray-900">{p.username}</span>
                                    <div className="text-right">
                                        <span className="text-indigo-600 font-mono text-sm font-bold">{p.elo}</span>
                                        <span className="text-gray-400 text-[10px] ml-1">ELO</span>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
}
