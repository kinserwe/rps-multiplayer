import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import Navbar from "../components/Navbar";
import type { Move, Room } from "../types";

const EMOJI: Record<Move, string> = { rock: "🪨", paper: "📄", scissors: "✂️" };

export default function LobbyPage() {
    const [rooms, setRooms] = useState<Room[]>([]);
    const [joining, setJoining] = useState<string | null>(null);
    const navigate = useNavigate();

    const fetchRooms = useCallback(() => {
        api.get<Room[]>("rooms").then((r) => setRooms(r.data));
    }, []);

    useEffect(() => {
        fetchRooms();
        const id = setInterval(fetchRooms, 3000);
        return () => clearInterval(id);
    }, [fetchRooms]);

    const createRoom = async () => {
        const res = await api.post<Room>("rooms");
        navigate(`/rooms/${res.data.id}`);
    };

    const joinRoom = (roomId: string) => {
        if (joining) return;
        setJoining(roomId);
        navigate(`/rooms/${roomId}`);
    };

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col">
            <Navbar />
            <div className="flex-1 flex flex-col items-center justify-center p-8">
                <div className="w-full max-w-sm">
                    <div className="text-center mb-8">
                        <div className="flex justify-center gap-3 mb-5">
                            {(["rock", "paper", "scissors"] as Move[]).map((m) => (
                                <div
                                    key={m}
                                    className="w-14 h-14 rounded-2xl bg-white border border-gray-200 shadow-sm flex items-center justify-center text-2xl"
                                >
                                    {EMOJI[m]}
                                </div>
                            ))}
                        </div>
                        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
                            Камень Ножницы Бумага
                        </h1>
                        <p className="text-gray-400 text-xs mt-1 tracking-wide uppercase">
                            Мультиплеер · Лучший из 5
                        </p>
                    </div>

                    <div className="flex gap-2 mb-4">
                        <button
                            onClick={createRoom}
                            className="flex-1 bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white font-semibold py-2.5 rounded-xl text-sm transition-all shadow-sm"
                        >
                            + Новая комната
                        </button>
                        <button
                            onClick={fetchRooms}
                            title="Refresh"
                            className="bg-white hover:bg-gray-50 border border-gray-200 text-gray-400 py-2.5 px-4 rounded-xl text-sm transition-colors shadow-sm"
                        >
                            ↻
                        </button>
                    </div>

                    <div className="space-y-2">
                        {rooms.length === 0 ? (
                            <div className="text-center py-10 text-gray-400 text-sm rounded-2xl border border-gray-200 bg-white">
                                Нет открытых комнат — создайте первую!
                            </div>
                        ) : (
                            rooms.map((room) => {
                                const playerCount = [room.player1, room.player2].filter(Boolean).length;
                                const full = playerCount >= 2;
                                const disabled = full || joining !== null;
                                return (
                                    <div
                                        key={room.id}
                                        onClick={() => !disabled && joinRoom(room.id)}
                                        className={`flex items-center justify-between px-4 py-3 rounded-xl border bg-white transition-all shadow-sm ${
                                            disabled
                                                ? "border-gray-100 opacity-50 cursor-not-allowed"
                                                : "border-gray-200 hover:border-indigo-300 hover:shadow-md cursor-pointer"
                                        }`}
                                    >
                                        <div>
                                            <span className="font-mono text-xs text-gray-500">
                                                {room.id.slice(0, 8)}…
                                            </span>
                                            <div className="flex items-center gap-1.5 mt-1">
                                                {[0, 1].map((i) => (
                                                    <div
                                                        key={i}
                                                        className={`w-1.5 h-1.5 rounded-full ${
                                                            i < playerCount
                                                                ? "bg-emerald-500"
                                                                : "bg-gray-200"
                                                        }`}
                                                    />
                                                ))}
                                                <span className="text-[10px] text-gray-400">
                                                    {playerCount}/2
                                                </span>
                                            </div>
                                        </div>
                                        <span
                                            className={`text-xs font-semibold ${
                                                full
                                                    ? "text-gray-300"
                                                    : joining
                                                    ? "text-gray-400"
                                                    : "text-indigo-600"
                                            }`}
                                        >
                                            {full ? "Занято" : joining ? "…" : "Войти →"}
                                        </span>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
