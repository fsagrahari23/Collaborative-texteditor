// Simplified Collaborative Textarea — Only typing + active users
import React, { useEffect, useRef, useState } from "react";
import * as Y from "yjs";
import { WebrtcProvider } from "y-webrtc";
import { IndexeddbPersistence } from "y-indexeddb";
import { v4 as uuidv4 } from "uuid";

export default function Editor({ roomName }) {
  const textareaRef = useRef(null);
  const ydocRef = useRef(null);
  const providerRef = useRef(null);
  const ytextRef = useRef(null);
  const awareness = useRef(null);
  const typingTimeoutRef = useRef(null);

  const [users, setUsers] = useState([]);
  const [effectiveRoomName] = useState(roomName || uuidv4());
  const localUserIdRef = useRef(null);

  useEffect(() => {
    // Create Y.Doc
    const ydoc = new Y.Doc();
    ydocRef.current = ydoc;

    // Shared text type
    const ytext = ydoc.getText("textarea");
    ytextRef.current = ytext;

    // Offline persistence
    new IndexeddbPersistence(effectiveRoomName, ydoc);

    // WebRTC provider
    const provider = new WebrtcProvider(effectiveRoomName, ydoc, {
      signaling: ["wss://signaling.yjs.dev"],
    });
    providerRef.current = provider;

    // Awareness
    const aw = provider.awareness;
    awareness.current = aw;

    // Local user setup
    const userId = uuidv4();
    localUserIdRef.current = userId;

    const userColor = `hsl(${Math.random() * 360}, 80%, 60%)`;
    aw.setLocalStateField("user", {
      id: userId,
      name: `User-${userId.slice(0, 4)}`,
      color: userColor,
      typing: false,
    });

    // Update active user list
    const updateUsers = () => {
      const arr = Array.from(aw.getStates().values())
        .map((s) => s.user)
        .filter(Boolean);
      setUsers(arr);
    };
    aw.on("change", updateUsers);
    updateUsers();

    // Load initial text
    textareaRef.current.value = ytext.toString();

    // Observe remote text changes
    ytext.observe(() => {
      const area = textareaRef.current;
      if (area) area.value = ytext.toString();
    });

    return () => {
      aw.off("change", updateUsers);
      provider.destroy();
      ydoc.destroy();
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    };
  }, [effectiveRoomName]);

  // Send typing status to awareness
  const updateTypingStatus = (isTyping) => {
    const currentState = awareness.current.getLocalState();
    if (currentState?.user) {
      awareness.current.setLocalStateField("user", {
        ...currentState.user,
        typing: isTyping,
      });
    }
  };

  // Local typing handler
  const handleChange = (e) => {
    const text = e.target.value;
    const ytext = ytextRef.current;

    // Replace entire text
    ytext.delete(0, ytext.length);
    ytext.insert(0, text);

    // Show typing indicator
    updateTypingStatus(true);
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      updateTypingStatus(false);
    }, 2000);
  };

  return (
    <div style={{ display: "flex", gap: "12px" }}>
      {/* Sidebar */}
      <aside style={{ width: "200px", padding: "10px", background: "#0b1220", color: "#cbd5e1", borderRadius: "8px" }}>
        <h3>Active Users</h3>

        {!roomName && (
          <p style={{ fontSize: "14px", marginBottom: "10px", color: "#94a3b8" }}>
            New Room Created: <strong>{effectiveRoomName}</strong>
          </p>
        )}

        <ul>
          {users
            .filter((u) => u.id !== localUserIdRef.current)
            .map((u) => (
              <li key={u.id} style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "4px" }}>
                <span
                  style={{
                    background: u.color,
                    display: "inline-block",
                    width: 12,
                    height: 12,
                    borderRadius: 6,
                    marginRight: 6,
                    ...(u.typing && { animation: "pulse 1s infinite" }),
                  }}
                />
                <span>{u.name}</span>
                {u.typing && <span style={{ color: "#10b981", fontSize: "12px" }}>typing...</span>}
              </li>
            ))}
        </ul>

        {localUserIdRef.current && (
          <p style={{ fontSize: "12px", color: "#64748b", marginTop: "10px" }}>
            You: {users.find((u) => u.id === localUserIdRef.current)?.name}
          </p>
        )}
      </aside>

      {/* Textarea */}
      <div style={{ flex: 1 }}>
        <h2>Collaborative Textarea</h2>

        <textarea
          ref={textareaRef}
          onChange={handleChange}
          style={{
            width: "100%",
            height: "400px",
            padding: "12px",
            fontSize: "16px",
            background: "#0f172a",
            color: "white",
            border: "1px solid #334155",
            borderRadius: "6px",
            resize: "vertical",
          }}
        />
      </div>
    </div>
  );
}