import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useSocket } from "../../context/SocketContext";
import { messageAPI } from "../../api";
import {
  setConversations,
  setActiveConversation,
  setMessages,
  addMessage,
} from "../../store/slices/chatSlice";
import { useParams } from "react-router-dom";
import { Send, Paperclip, X } from "lucide-react";
import { format } from "date-fns";
import "./ChatPage.css";

export default function ChatPage() {
  const dispatch = useDispatch();
  const socket = useSocket();
  const { user } = useSelector((s) => s.auth);
  const { conversations, activeConversation, messages, typingUsers } =
    useSelector((s) => s.chat);
  const { id: conversationId } = useParams();
  const [text, setText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = { current: null };
  let typingTimeout = null;

  useEffect(() => {
    messageAPI
      .getConversations()
      .then((r) => dispatch(setConversations(r.data.data || [])));
  }, []);

  useEffect(() => {
    if (conversationId && conversations.length > 0) {
      const conv = conversations.find((c) => c._id === conversationId);
      if (conv) selectConversation(conv);
    }
  }, [conversationId, conversations]);

  const selectConversation = async (conv) => {
    dispatch(setActiveConversation(conv));
    socket?.emit("conversation:join", conv._id);
    setIsLoading(true);
    const r = await messageAPI.getMessages(conv._id);
    dispatch(setMessages(r.data.data || []));
    setIsLoading(false);
    socket?.emit("message:read", { conversationId: conv._id });
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!text.trim() || !activeConversation) return;
    socket?.emit("message:send", {
      conversationId: activeConversation._id,
      text,
      type: "text",
    });
    setText("");
  };

  const handleTyping = () => {
    socket?.emit("typing:start", { conversationId: activeConversation?._id });
    clearTimeout(typingTimeout);
    typingTimeout = setTimeout(
      () =>
        socket?.emit("typing:stop", {
          conversationId: activeConversation?._id,
        }),
      1500,
    );
  };

  const otherUser = (conv) =>
    conv.participants?.find((p) => p._id !== user?._id);
  const typingList = activeConversation
    ? Object.values(typingUsers[activeConversation._id] || {})
    : [];

  return (
    <div className="chat-page">
      {/* Conversation List */}
      <aside className="conv-list">
        <div className="conv-list-header">
          <h2>Messages</h2>
        </div>
        <div className="conv-list-items">
          {conversations.length === 0 && (
            <div
              style={{
                padding: 24,
                textAlign: "center",
                color: "var(--color-text-muted)",
              }}
            >
              No conversations yet
            </div>
          )}
          {conversations.map((conv) => {
            const other = otherUser(conv);
            return (
              <div
                key={conv._id}
                className={`conv-item ${activeConversation?._id === conv._id ? "active" : ""}`}
                onClick={() => selectConversation(conv)}
              >
                {other?.avatar ? (
                  <img
                    src={other.avatar}
                    alt={other.name}
                    className="avatar avatar-md"
                  />
                ) : (
                  <div className="avatar avatar-md avatar-placeholder">
                    {other?.name?.[0]}
                  </div>
                )}
                <div className="conv-item-content">
                  <div className="conv-item-name">{other?.name}</div>
                  <div className="conv-item-last">
                    {conv.lastMessage?.text || "Start conversation"}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </aside>

      {/* Chat Window */}
      <div className="chat-window">
        {!activeConversation ? (
          <div className="chat-empty">
            <span style={{ fontSize: "3rem" }}>💬</span>
            <h3>Select a conversation</h3>
            <p>Choose from your conversations on the left</p>
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="chat-header">
              {(() => {
                const other = otherUser(activeConversation);
                return (
                  <>
                    {other?.avatar ? (
                      <img
                        src={other.avatar}
                        alt={other.name}
                        className="avatar avatar-sm"
                      />
                    ) : (
                      <div className="avatar avatar-sm avatar-placeholder">
                        {other?.name?.[0]}
                      </div>
                    )}
                    <div>
                      <div style={{ fontWeight: 600 }}>{other?.name}</div>
                      {typingList.length > 0 ? (
                        <div
                          style={{
                            fontSize: "0.8rem",
                            color: "var(--color-primary-light)",
                          }}
                        >
                          typing...
                        </div>
                      ) : (
                        <div
                          style={{
                            fontSize: "0.8rem",
                            color: "var(--color-text-dim)",
                          }}
                        >
                          Online
                        </div>
                      )}
                    </div>
                  </>
                );
              })()}
            </div>

            {/* Messages */}
            <div className="messages-area">
              {isLoading ? (
                <div style={{ textAlign: "center", padding: 40 }}>
                  <div className="spinner" style={{ margin: "0 auto" }} />
                </div>
              ) : (
                messages.map((msg) => {
                  const isMine =
                    msg.senderId?._id === user?._id ||
                    msg.senderId === user?._id;
                  return (
                    <div
                      key={msg._id}
                      className={`message-wrap ${isMine ? "mine" : ""}`}
                    >
                      {!isMine && (
                        <div
                          className="avatar avatar-sm avatar-placeholder"
                          style={{ fontSize: "0.75rem", flexShrink: 0 }}
                        >
                          {msg.senderId?.name?.[0] || "?"}
                        </div>
                      )}
                      <div className={`message-bubble ${isMine ? "mine" : ""}`}>
                        {msg.type === "file" ? (
                          <a
                            href={msg.fileUrl}
                            target="_blank"
                            rel="noopener"
                            style={{
                              color: "var(--color-primary-light)",
                              display: "flex",
                              alignItems: "center",
                              gap: 6,
                            }}
                          >
                            <Paperclip size={14} /> {msg.fileName || "File"}
                          </a>
                        ) : (
                          <span>{msg.text}</span>
                        )}
                        <div className="message-time">
                          {msg.createdAt
                            ? format(new Date(msg.createdAt), "HH:mm")
                            : ""}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={(el) => (messagesEndRef.current = el)} />
            </div>

            {/* Input */}
            <form onSubmit={sendMessage} className="chat-input-area">
              <input
                id="chat-input"
                type="text"
                className="form-input chat-input"
                placeholder="Type a message..."
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  handleTyping();
                }}
              />
              <button
                id="chat-send"
                type="submit"
                className="btn btn-primary"
                disabled={!text.trim()}
              >
                <Send size={18} />
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
