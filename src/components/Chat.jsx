import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import { createSocketConnection } from "../utils/socket";
import { BASE_URL } from "../utils/constants";
import axios from "axios";

const Chat = () => {
    const { targetUserId } = useParams();
    const navigate = useNavigate();
    const [message, setMessage] = useState("");
    const [messages, setMessages] = useState([]);
    const user = useSelector((state) => state.user);
    const userId = user?._id || null;
    const socketRef = useRef(null);
    const messagesEndRef = useRef(null);
    const location = useLocation();
    const fallbackPhoto = "https://img.daisyui.com/images/stock/photo-1534528741775-53994a69daeb.webp";
    const name = location.state?.name || "Member";
    const receiverPhoto = location.state?.photoURL || fallbackPhoto;

    useEffect(() => {
        if (!userId || !targetUserId) return;
        const loadChatHistory = async () => {
            try {
                const response = await axios.post(`${BASE_URL}/chat/history`, {
                    recieverUserId: targetUserId
                }, {
                    withCredentials: true
                });
                setMessages(response?.data?.messages || []);
            } catch (error) {
                console.error("Failed to fetch chat history:", error);
                setMessages([]);
            }
        };
        loadChatHistory();
        const socket = createSocketConnection();
        socketRef.current = socket;
        socket.emit("joinChat", { userId, targetUserId });

        const handleReceiveMessage = (newMessage) => {
            setMessages((currentMessages) => [...currentMessages, newMessage]);
        };
        socket.on("receiveMessage", handleReceiveMessage);

        return () => {
            socket.emit("leaveChat", { userId, targetUserId });
            socket.off("receiveMessage", handleReceiveMessage);
            socket.disconnect();
            socketRef.current = null;
        };
    }, [userId, targetUserId]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    const sendMessage = (event) => {
        event.preventDefault();
        const text = message.trim();
        if (!text || !socketRef.current) return;

        socketRef.current.emit("sendMessage", {
            userId,
            targetUserId,
            text,
        });
        setMessage("");
    };

    return (
        <>
            <div
                aria-hidden="true"
                className="fixed inset-0 z-30 bg-slate-950/30 backdrop-blur-[2px]"
            />
            <section
                data-conversation-id={targetUserId}
                className="fixed left-1/2 top-1/2 z-40 flex h-[min(76vh,680px)] max-h-[calc(100dvh-2rem)] w-[92vw] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-2xl sm:w-[min(70vw,760px)] lg:w-[min(50vw,760px)]"
            >
                {/* Chat Header */}
                <header className="z-10 flex shrink-0 items-center gap-3 border-b border-slate-200 bg-white px-3 py-3 shadow-sm sm:px-6 lg:px-10">

                    <button
                        type="button"
                        onClick={() => navigate(-1)}
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-600 transition hover:bg-slate-100"
                        aria-label="Go back"
                    >
                        <svg
                            className="h-5 w-5"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="2"
                                d="M15 19l-7-7 7-7"
                            />
                        </svg>
                    </button>

                    <img
                        src={receiverPhoto}
                        alt={`${name}'s profile`}
                        className="h-10 w-10 shrink-0 rounded-full object-cover"
                    />

                    <div className="min-w-0 flex-1">
                        <h1 className="truncate text-sm font-semibold text-slate-900 sm:text-base">
                            {name || "User"}
                        </h1>
                        {/* <p className="text-xs text-slate-500">
                    Direct message
                </p> */}
                    </div>
                </header>

                {/* Chat Messages */}
                <main
                    className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-5 sm:px-6 lg:px-10"
                    aria-label="Messages"
                    aria-live="polite"
                >
                    <div className="mx-auto flex min-h-full w-full max-w-4xl flex-col justify-end gap-4">

                        {messages.length === 0 ? (
                            <div className="m-auto flex flex-col items-center justify-center px-4 text-center">
                                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-indigo-100 text-2xl font-bold text-indigo-600">
                                    {(name || "M").charAt(0).toUpperCase()}
                                </div>

                                <h2 className="text-base font-semibold text-slate-800">
                                    Start a conversation
                                </h2>

                                <p className="mt-1 text-sm text-slate-500">
                                    Send your first message to {name || "this user"}.
                                </p>
                            </div>
                        ) : (
                            messages.map((item) => {
                                const isSender = typeof item.senderId !== "string" ? String(item.senderId) : String(item.senderId) === String(userId);
                                return (
                                    <div
                                        key={item?.id ? item.id : item._id}
                                        className={`flex w-full flex-col ${isSender ? "items-end" : "items-start"
                                            }`}
                                    >
                                        <div
                                            className={`mb-1 flex items-center gap-2 px-1 text-[11px] text-slate-500 ${isSender ? "flex-row-reverse" : ""
                                                }`}
                                        >
                                            <span className="font-medium">
                                                {isSender ? "You" : name}
                                            </span>

                                            {item.createdAt && (
                                                <time>
                                                    {new Date(item.createdAt).toLocaleTimeString([], {
                                                        hour: "2-digit",
                                                        minute: "2-digit",
                                                    })}
                                                </time>
                                            )}
                                        </div>

                                        <div
                                            className={`max-w-[88%] wrap-break-word whitespace-pre-wrap px-4 py-3 text-sm leading-relaxed shadow-sm sm:max-w-[75%] lg:max-w-[65%] ${isSender
                                                ? "rounded-2xl rounded-br-sm bg-indigo-600 text-white"
                                                : "rounded-2xl rounded-bl-sm border border-slate-200 bg-white text-slate-800"
                                                }`}
                                        >
                                            {item.text}
                                        </div>
                                    </div>
                                );
                            })
                        )}

                        <div ref={messagesEndRef} />
                    </div>
                </main>

                {/* Message Input */}
                <footer className="z-10 shrink-0 border-t border-slate-200 bg-white px-3 py-3 pb-[max(12px,env(safe-area-inset-bottom))] sm:px-6 sm:py-4 lg:px-10">
                    <form
                        onSubmit={sendMessage}
                        className="mx-auto flex w-full max-w-4xl items-center gap-2 sm:gap-3"
                    >
                        <label
                            htmlFor="chat-message"
                            className="sr-only"
                        >
                            Write a message
                        </label>

                        <input
                            id="chat-message"
                            type="text"
                            value={message}
                            onChange={(event) => setMessage(event.target.value)}
                            placeholder="Write a message..."
                            autoComplete="off"
                            className="h-12 min-w-0 flex-1 rounded-full border border-slate-300 bg-slate-50 px-5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
                        />

                        <button
                            type="submit"
                            disabled={!message.trim()}
                            className="flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300 sm:px-6"
                        >
                            <span>Send</span>

                            <svg
                                className="h-4 w-4"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth="2"
                                    d="M22 2L11 13"
                                />
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth="2"
                                    d="M22 2L15 22l-4-9-9-4 20-7z"
                                />
                            </svg>
                        </button>
                    </form>
                </footer>
            </section>
        </>
    );
};

export default Chat;