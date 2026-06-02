import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import api from "../api/axios";
import Navbar from "../components/Navbar";
import { useAuthStore } from "../store/auth";
import type { Match, Player } from "../types";

function formatDate(iso: string) {
    return new Date(iso).toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
    });
}

export default function ProfilePage() {
    const { playerId } = useParams<{ playerId: string }>();
    const currentPlayer = useAuthStore((s) => s.player);
    const [player, setPlayer] = useState<Player | null>(null);
    const [matches, setMatches] = useState<Match[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!playerId) return;
        Promise.all([
            api.get<Player>(`players/${playerId}`),
            api.get<Match[]>(`players/${playerId}/matches`),
        ])
            .then(([pRes, mRes]) => {
                setPlayer(pRes.data);
                setMatches(mRes.data);
            })
            .finally(() => setLoading(false));
    }, [playerId]);

    const wins = matches.filter((m) => m.winner_id === playerId).length;
    const losses = matches.filter(
        (m) => m.winner_id !== null && m.winner_id !== playerId
    ).length;
    const draws = matches.filter((m) => m.winner_id === null).length;

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col">
            <Navbar />
            <main className="flex-1 flex flex-col items-center p-8">
                <div className="w-full max-w-md space-y-5">
                    {loading ? (
                        <p className="text-gray-400 text-sm text-center py-10">Загрузка...</p>
                    ) : !player ? (
                        <p className="text-gray-400 text-sm text-center py-10">Игрок не найден</p>
                    ) : (
                        <>
                            <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm">
                                <div className="flex items-start justify-between mb-4">
                                    <div>
                                        <h2 className="text-lg font-bold text-gray-900">{player.username}</h2>
                                        {playerId === currentPlayer?.id && (
                                            <span className="text-[10px] text-indigo-500 font-medium">You</span>
                                        )}
                                    </div>
                                    <div className="text-right">
                                        <div className="text-2xl font-black text-indigo-600 tabular-nums">
                                            {player.elo}
                                        </div>
                                        <div className="text-[10px] text-gray-400">
                                            ELO · пик {player.peak_elo}
                                        </div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-3 gap-2 text-center">
                                    <div className="bg-emerald-50 border border-emerald-100 rounded-xl py-2.5">
                                        <div className="text-emerald-600 font-bold text-xl">{wins}</div>
                                        <div className="text-[10px] text-emerald-400">Победы</div>
                                    </div>
                                    <div className="bg-red-50 border border-red-100 rounded-xl py-2.5">
                                        <div className="text-red-500 font-bold text-xl">{losses}</div>
                                        <div className="text-[10px] text-red-400">Поражения</div>
                                    </div>
                                    <div className="bg-amber-50 border border-amber-100 rounded-xl py-2.5">
                                        <div className="text-amber-600 font-bold text-xl">{draws}</div>
                                        <div className="text-[10px] text-amber-400">Ничьи</div>
                                    </div>
                                </div>
                            </div>

                            <div>
                                <h3 className="text-sm font-semibold text-gray-500 mb-3">История матчей</h3>
                                {matches.length === 0 ? (
                                    <p className="text-gray-400 text-sm text-center py-6">Матчей пока нет</p>
                                ) : (
                                    <div className="space-y-2">
                                        {[...matches].reverse().map((m, i) => {
                                            const isP1 = m.player1_id === playerId;
                                            const myScore = isP1 ? m.p1_score : m.p2_score;
                                            const oppScore = isP1 ? m.p2_score : m.p1_score;
                                            const outcome =
                                                m.winner_id === null
                                                    ? "ничья"
                                                    : m.winner_id === playerId
                                                    ? "победа"
                                                    : "поражение";
                                            return (
                                                <div
                                                    key={i}
                                                    className="flex items-center justify-between px-4 py-2.5 bg-white border border-gray-200 rounded-xl shadow-sm"
                                                >
                                                    <span
                                                        className={`text-[10px] font-bold uppercase w-14 ${
                                                            outcome === "победа"
                                                                ? "text-emerald-600"
                                                                : outcome === "поражение"
                                                                ? "text-red-500"
                                                                : "text-amber-600"
                                                        }`}
                                                    >
                                                        {outcome}
                                                    </span>
                                                    <span className="font-mono text-sm font-bold text-gray-900 tabular-nums">
                                                        {myScore} — {oppScore}
                                                    </span>
                                                    <span className="text-[10px] text-gray-400">
                                                        {formatDate(m.finished_at)}
                                                    </span>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        </>
                    )}
                </div>
            </main>
        </div>
    );
}
