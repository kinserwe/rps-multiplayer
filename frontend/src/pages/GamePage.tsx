import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";
import { useAuthStore } from "../store/auth";
import type { Player } from "../types";
import type { Move, WebSocketEvent } from "../types";
import {
    isChatMessage,
    isGameFinishedEvent,
    isMoveAckEvent,
    isPlayerJoinEvent,
    isRoundResultEvent,
    isRoundStartEvent,
} from "../utils";

type GamePhase = "waiting" | "playing" | "moved" | "result" | "finished";

type RoundResult = {
    myChoice: Move;
    oppChoice: Move;
    winner: "you" | "opponent" | "tie";
    round: number;
};

type GameResult = {
    winner: "you" | "opponent" | "tie";
    myScore: number;
    oppScore: number;
};

const EMOJI: Record<Move, string> = { rock: "🪨", paper: "📄", scissors: "✂️" };

export default function GamePage() {
    const { roomId } = useParams<{ roomId: string }>();  // :roomId из URL /rooms/:roomId
    const navigate = useNavigate();
    const player = useAuthStore((s) => s.player);

    // useState — реактивное состояние: при изменении React перерисовывает компонент.
    const [phase, setPhaseState] = useState<GamePhase>("waiting");
    const [myScore, setMyScore] = useState(0);
    const [oppScore, setOppScore] = useState(0);
    const [currentRound, setCurrentRound] = useState(1);
    const [statusMsg, setStatusMsg] = useState("Подключение...");
    const [roundResult, setRoundResult] = useState<RoundResult | null>(null);
    const [gameResult, setGameResult] = useState<GameResult | null>(null);
    const [myLastMove, setMyLastMove] = useState<Move | null>(null);
    const [oppName, setOppName] = useState("Соперник");
    const [chatMessages, setChatMessages] = useState<string[]>([]);
    const [chatInput, setChatInput] = useState("");

    // useRef — хранит значение между рендерами БЕЗ вызова перерисовки.
    // Проблема: WebSocket-обработчик (addEventListener) замыкается на значения момента создания.
    // Если в обработчике читать phase (useState), он всегда видит начальное значение "waiting"
    // даже после обновления. useRef решает это — current всегда актуален.
    const wsRef = useRef<WebSocket | null>(null);       // само WS-соединение
    const phaseRef = useRef<GamePhase>("waiting");       // актуальная фаза для чтения в WS-обработчике
    const isP1Ref = useRef<boolean | null>(null);        // является ли текущий игрок player1
    const chatEndRef = useRef<HTMLDivElement | null>(null); // DOM-элемент для автоскролла чата
    const expectingAckRef = useRef(false);               // ждём ли move_ack от сервера

    // setPhase — обновляет и ref и state одновременно.
    // ref — для чтения в WS-замыканиях, state — для перерисовки UI.
    const setPhase = (p: GamePhase) => {
        phaseRef.current = p;
        setPhaseState(p);
    };

    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [chatMessages]);

    const leaveRoom = useCallback(() => {
        wsRef.current?.send(JSON.stringify({ event_type: "disconnect" }));
        wsRef.current?.close();
        navigate("/");
    }, [navigate]);

    useEffect(() => {
        if (!roomId || !player || wsRef.current) return;

        const pid = player.id;
        const ws = new WebSocket(
            `${import.meta.env.VITE_WS_URL ?? "ws://localhost:8001/api"}/rooms/ws/${roomId}?player_id=${pid}`
        );

        ws.addEventListener("open", () => setStatusMsg("Ожидание соперника..."));

        ws.addEventListener("message", (e) => {
            const data = JSON.parse(e.data) as WebSocketEvent;

            if (isPlayerJoinEvent(data)) {
                if (data.player_id === pid && isP1Ref.current === null) {
                    isP1Ref.current = data.room_state === "waiting";
                }
                if (data.player_id !== pid) {
                    api.get<Player>(`players/${data.player_id}`)
                        .then((r) => setOppName(r.data.username))
                        .catch(() => {});
                }
                setStatusMsg(
                    data.room_state === "ready"
                        ? "Соперник подключился! Начинаем..."
                        : "Ожидание соперника..."
                );
            } else if (isRoundStartEvent(data)) {
                expectingAckRef.current = false;
                const p1 = isP1Ref.current ?? true;
                setCurrentRound(data.round);
                setMyScore(p1 ? data.p1_score : data.p2_score);
                setOppScore(p1 ? data.p2_score : data.p1_score);
                setPhase("playing");
                setMyLastMove(null);
                setStatusMsg(`Раунд ${data.round} — Выберите ход!`);
            } else if (isMoveAckEvent(data)) {
                if (expectingAckRef.current) {
                    expectingAckRef.current = false;
                    setPhase("moved");
                    setStatusMsg("Ход зафиксирован! Ожидание соперника...");
                }
            } else if (isRoundResultEvent(data)) {
                expectingAckRef.current = false;
                const p1 = isP1Ref.current ?? true;
                const myChoice = p1 ? data.p1_choice : data.p2_choice;
                const oppChoice = p1 ? data.p2_choice : data.p1_choice;
                setMyScore(p1 ? data.p1_score : data.p2_score);
                setOppScore(p1 ? data.p2_score : data.p1_score);

                let winner: "you" | "opponent" | "tie";
                if (data.winner === null) winner = "tie";
                else if (data.winner === pid) winner = "you";
                else winner = "opponent";

                setRoundResult({ myChoice, oppChoice, winner, round: data.round });
                setPhase("result");
                setStatusMsg(
                    winner === "you"
                        ? `Вы выиграли раунд ${data.round}!`
                        : winner === "opponent"
                        ? `Соперник выиграл раунд ${data.round}`
                        : `Ничья — раунд ${data.round}`
                );
            } else if (isGameFinishedEvent(data)) {
                const p1 = isP1Ref.current ?? true;
                let winner: "you" | "opponent" | "tie";
                if (data.winner === null) winner = "tie";
                else if (data.winner === pid) winner = "you";
                else winner = "opponent";
                setGameResult({
                    winner,
                    myScore: p1 ? data.p1_score : data.p2_score,
                    oppScore: p1 ? data.p2_score : data.p1_score,
                });
                setPhase("finished");
            } else if (isChatMessage(data)) {
                setChatMessages((prev) => [...prev, data.message]);
            }
        });

        ws.addEventListener("close", () => {
            wsRef.current = null;
            if (phaseRef.current !== "finished") navigate("/");
        });

        wsRef.current = ws;
        return () => { ws.close(); };
    }, [roomId, player, navigate]);

    const sendMove = (move: Move) => {
        const ws = wsRef.current;
        if (!ws || ws.readyState !== WebSocket.OPEN || phaseRef.current !== "playing") return;
        expectingAckRef.current = true;
        setRoundResult(null);
        setMyLastMove(move);
        ws.send(JSON.stringify({ event_type: "move", move, player_id: player?.id }));
    };

    const sendChat = () => {
        const ws = wsRef.current;
        if (!ws || ws.readyState !== WebSocket.OPEN || !chatInput.trim()) return;
        ws.send(JSON.stringify({ event_type: "chat", message: `${player?.username}: ${chatInput.trim()}` }));
        setChatInput("");
    };

    const canMove = phase === "playing";

    return (
        <div className="min-h-screen bg-gray-50 text-gray-900 flex flex-col">
            <header className="bg-white border-b border-gray-200 flex items-center justify-between px-5 py-3">
                <span className="font-mono text-xs text-gray-400">
                    room <span className="text-gray-500">{roomId?.slice(0, 8)}…</span>
                </span>
                <button
                    onClick={leaveRoom}
                    className="text-xs text-gray-400 hover:text-red-500 transition-colors"
                >
                    Выйти
                </button>
            </header>

            <main className="flex-1 flex flex-col items-center justify-between p-6 max-w-sm mx-auto w-full gap-6">
                {/* Scoreboard */}
                <div className="w-full flex items-center bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm">
                    <div className="flex-1 text-center py-5">
                        <div className="text-[9px] font-bold text-indigo-600 uppercase tracking-widest mb-1">{player?.username ?? "You"}</div>
                        <div className="text-5xl font-black tabular-nums text-gray-900">{myScore}</div>
                    </div>
                    <div className="flex flex-col items-center px-4 border-x border-gray-100">
                        <span className="text-[9px] text-gray-300 uppercase tracking-widest">vs</span>
                        <span className="text-xs text-gray-400 mt-1.5 font-mono">Round {currentRound}</span>
                    </div>
                    <div className="flex-1 text-center py-5">
                        <div className="text-[9px] font-bold text-rose-500 uppercase tracking-widest mb-1">{oppName}</div>
                        <div className="text-5xl font-black tabular-nums text-gray-900">{oppScore}</div>
                    </div>
                </div>

                {/* Status */}
                <div className="w-full text-center space-y-2 min-h-[4rem] flex flex-col items-center justify-center">
                    <p className="text-sm text-gray-500">{statusMsg}</p>
                    {roundResult && (
                        <div
                            className={`inline-flex items-center gap-2.5 px-4 py-1.5 rounded-xl text-xs border font-medium ${
                                roundResult.winner === "you"
                                    ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                                    : roundResult.winner === "opponent"
                                    ? "bg-red-50 border-red-200 text-red-600"
                                    : "bg-amber-50 border-amber-200 text-amber-700"
                            }`}
                        >
                            <span>You {EMOJI[roundResult.myChoice]} {roundResult.myChoice}</span>
                            <span className="text-gray-300">·</span>
                            <span>Opp {EMOJI[roundResult.oppChoice]} {roundResult.oppChoice}</span>
                        </div>
                    )}
                </div>

                {/* Move cards */}
                <div className="flex gap-3">
                    {(["rock", "paper", "scissors"] as Move[]).map((move) => {
                        const selected = myLastMove === move && (phase === "moved" || phase === "result");
                        return (
                            <button
                                key={move}
                                onClick={() => sendMove(move)}
                                disabled={!canMove}
                                className={`flex flex-col items-center gap-2 p-3 rounded-2xl border-2 transition-all duration-150 select-none ${
                                    selected
                                        ? "border-indigo-500 bg-indigo-50 scale-105 shadow-md shadow-indigo-100"
                                        : canMove
                                        ? "border-gray-200 bg-white hover:border-indigo-300 hover:bg-indigo-50 hover:scale-105 shadow-sm cursor-pointer"
                                        : "border-gray-100 bg-gray-50 opacity-40 cursor-not-allowed"
                                }`}
                            >
                                <div className="w-[4.5rem] h-[4.5rem] rounded-xl bg-gray-50 border border-gray-100 flex items-center justify-center">
                                    <span className="text-4xl">{EMOJI[move]}</span>
                                </div>
                                <span className="text-[10px] font-semibold uppercase tracking-widest text-gray-400 capitalize">
                                    {move}
                                </span>
                            </button>
                        );
                    })}
                </div>

                {/* Chat */}
                <div className="w-full">
                    <div className="bg-white border border-gray-200 rounded-xl p-3 h-20 overflow-y-auto mb-2 shadow-sm">
                        {chatMessages.length === 0 ? (
                            <p className="text-center text-gray-300 text-[11px] pt-2">Нет сообщений</p>
                        ) : (
                            <>
                                {chatMessages.map((msg, i) => (
                                    <div key={i} className="text-[11px] text-gray-500 leading-5">{msg}</div>
                                ))}
                                <div ref={chatEndRef} />
                            </>
                        )}
                    </div>
                    <div className="flex gap-2">
                        <input
                            value={chatInput}
                            onChange={(e) => setChatInput(e.target.value)}
                            onKeyDown={(e) => e.key === "Enter" && sendChat()}
                            placeholder="Написать сообщение..."
                            className="flex-1 bg-white border border-gray-200 focus:border-indigo-400 text-gray-900 text-[11px] px-3 py-2 rounded-lg outline-none placeholder-gray-300 transition-colors shadow-sm"
                        />
                        <button
                            onClick={sendChat}
                            className="bg-white hover:bg-gray-50 border border-gray-200 text-gray-500 text-[11px] px-3 py-2 rounded-lg transition-colors shadow-sm"
                        >
                            Отправить
                        </button>
                    </div>
                </div>
            </main>

            {gameResult && (
                <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-20 p-6">
                    <div className="bg-white border border-gray-200 rounded-3xl p-8 text-center w-full max-w-xs shadow-xl">
                        <div className="text-6xl mb-4">
                            {gameResult.winner === "you" ? "🏆" : gameResult.winner === "opponent" ? "💀" : "🤝"}
                        </div>
                        <h2
                            className={`text-2xl font-black mb-1 ${
                                gameResult.winner === "you"
                                    ? "text-emerald-600"
                                    : gameResult.winner === "opponent"
                                    ? "text-red-500"
                                    : "text-amber-600"
                            }`}
                        >
                            {gameResult.winner === "you"
                                ? "Победа!"
                                : gameResult.winner === "opponent"
                                ? "Поражение"
                                : "Ничья"}
                        </h2>
                        <p className="text-gray-400 text-sm mb-6 font-mono">
                            {gameResult.myScore} — {gameResult.oppScore}
                        </p>
                        <button
                            onClick={() => navigate("/")}
                            className="w-full bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white font-semibold py-3 rounded-xl transition-all text-sm"
                        >
                            В лобби
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
