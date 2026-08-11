import {
  ChangeEvent,
  FormEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from "firebase/firestore";
import { useAuth } from "../auth/AuthContext";
import { db } from "../firebase";

type Profile = {
  displayName?: string;
  photoDataUrl?: string;
};

type ReplyPreview = {
  id: string;
  displayName: string;
  text: string;
};

type CommunityMessage = {
  id: string;
  uid: string;
  displayName: string;
  userPhoto?: string;
  text?: string;
  imageDataUrl?: string;
  replyTo?: ReplyPreview | null;
  createdAt?: Timestamp | null;
  editedAt?: Timestamp | null;
};

type CommunityReaction = {
  uid: string;
  messageId: string;
  emoji: string;
};

type TypingUser = {
  uid: string;
  displayName: string;
  updatedAt?: Timestamp | null;
};

const REACTION_OPTIONS = ["👍", "❤️", "🔥", "🎯"];

function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "U"
  );
}

function dayLabel(date: Date) {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const target = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const diff = Math.round((today - target) / 86_400_000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Yesterday";
  return date.toLocaleDateString([], { month: "short", day: "numeric", year: date.getFullYear() !== now.getFullYear() ? "numeric" : undefined });
}

async function compressImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Unable to read image."));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error("Unable to load image."));
      image.onload = () => {
        const maxSide = 1280;
        const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const context = canvas.getContext("2d");
        if (!context) return reject(new Error("Image processing is unavailable."));
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.72));
      };
      image.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  });
}

export default function Community() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<Profile>({});
  const [messages, setMessages] = useState<CommunityMessage[]>([]);
  const [reactions, setReactions] = useState<Record<string, CommunityReaction[]>>({});
  const [typingUsers, setTypingUsers] = useState<TypingUser[]>([]);
  const [text, setText] = useState("");
  const [searchText, setSearchText] = useState("");
  const [imageDataUrl, setImageDataUrl] = useState("");
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");
  const [replyTo, setReplyTo] = useState<CommunityMessage | null>(null);
  const [editing, setEditing] = useState<CommunityMessage | null>(null);
  const [viewerImage, setViewerImage] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const typingTimerRef = useRef<number | null>(null);
  const typingWriteRef = useRef<number>(0);

  useEffect(() => {
    if (!user) return;
    return onSnapshot(
      doc(db, "users", user.uid, "profile", "account"),
      (snapshot) => setProfile((snapshot.data() as Profile | undefined) || {}),
      () => setProfile({})
    );
  }, [user]);

  useEffect(() => {
    const messageQuery = query(
      collection(db, "community", "main", "messages"),
      orderBy("createdAt", "desc"),
      limit(100)
    );

    return onSnapshot(
      messageQuery,
      (snapshot) => {
        setMessages(
          snapshot.docs
            .map((entry) => ({
              id: entry.id,
              ...(entry.data() as Omit<CommunityMessage, "id">),
            }))
            .reverse()
        );
        localStorage.setItem("trading-toolkit:community-last-seen", String(Date.now()));
      },
      (error) => setMessage(error.message || "Unable to load Community messages.")
    );
  }, []);

  useEffect(() => {
    return onSnapshot(
      collection(db, "communityReactions"),
      (snapshot) => {
        const next: Record<string, CommunityReaction[]> = {};
        snapshot.docs.forEach((entry) => {
          const data = entry.data() as CommunityReaction;
          if (!data.messageId) return;
          if (!next[data.messageId]) next[data.messageId] = [];
          next[data.messageId].push(data);
        });
        setReactions(next);
      },
      () => setReactions({})
    );
  }, []);

  useEffect(() => {
    const typingQuery = query(collection(db, "community", "main", "typing"), limit(50));
    return onSnapshot(
      typingQuery,
      (snapshot) => {
        const cutoff = Date.now() - 5000;
        const next = snapshot.docs
          .map((entry) => entry.data() as TypingUser)
          .filter((entry) => entry.uid !== user?.uid && (entry.updatedAt?.toMillis?.() || Date.now()) >= cutoff);
        setTypingUsers(next);
      },
      () => setTypingUsers([])
    );
  }, [user?.uid]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  useEffect(() => {
    return () => {
      if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
      if (user) deleteDoc(doc(db, "community", "main", "typing", user.uid)).catch(() => undefined);
    };
  }, [user]);

  const displayName = useMemo(
    () =>
      profile.displayName?.trim() ||
      user?.displayName?.trim() ||
      user?.email?.split("@")[0] ||
      "Trader",
    [profile.displayName, user?.displayName, user?.email]
  );

  const filteredMessages = useMemo(() => {
    const search = searchText.trim().toLowerCase();
    if (!search) return messages;
    return messages.filter((entry) =>
      [entry.displayName, entry.text, entry.replyTo?.displayName, entry.replyTo?.text]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(search))
    );
  }, [messages, searchText]);

  function setTyping(active: boolean) {
    if (!user) return;
    const typingRef = doc(db, "community", "main", "typing", user.uid);

    if (!active) {
      void deleteDoc(typingRef).catch(() => undefined);
      return;
    }

    const now = Date.now();
    // Do not write to Firestore on every keystroke. One typing update every 2.5s is enough.
    if (now - typingWriteRef.current < 2500) return;
    typingWriteRef.current = now;

    void setDoc(typingRef, {
      uid: user.uid,
      displayName,
      updatedAt: serverTimestamp(),
    }).catch(() => undefined);
  }

  function handleTextChange(value: string) {
    setText(value);
    if (value.trim()) setTyping(true);
    if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
    typingTimerRef.current = window.setTimeout(() => setTyping(false), 1600);
  }

  async function selectImage(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setMessage("Please choose an image file.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setMessage("Please choose an image smaller than 10 MB.");
      return;
    }

    try {
      setMessage("");
      const compressed = await compressImage(file);
      if (compressed.length > 650_000) {
        setMessage("This image is still too large after compression. Please choose a smaller image.");
        return;
      }
      setImageDataUrl(compressed);
    } catch {
      setMessage("Unable to prepare this image.");
    }
  }

  function send(event: FormEvent) {
    event.preventDefault();
    if (!user || sending) return;

    const cleanText = text.trim();
    if (!cleanText && !imageDataUrl) {
      setMessage("Write a message or choose a photo first.");
      return;
    }

    setSending(true);
    setMessage("");

    const outgoingImage = imageDataUrl;
    const outgoingReply = replyTo;
    const outgoingEditing = editing;
    const localTime = Timestamp.now();

    // Clear the composer immediately. Network acknowledgement happens in the background.
    setText("");
    setImageDataUrl("");
    setReplyTo(null);
    setEditing(null);
    setTyping(false);

    if (outgoingEditing) {
      const previousText = outgoingEditing.text || "";

      // Optimistic edit: update the message on screen before Firestore responds.
      setMessages((current) =>
        current.map((entry) =>
          entry.id === outgoingEditing.id
            ? { ...entry, text: cleanText, editedAt: localTime }
            : entry
        )
      );
      setSending(false);

      void updateDoc(doc(db, "community", "main", "messages", outgoingEditing.id), {
        text: cleanText,
        editedAt: localTime,
        serverEditedAt: serverTimestamp(),
      }).catch((error: any) => {
        setMessages((current) =>
          current.map((entry) =>
            entry.id === outgoingEditing.id
              ? { ...entry, text: previousText, editedAt: outgoingEditing.editedAt || null }
              : entry
          )
        );
        setText(cleanText);
        setEditing(outgoingEditing);
        setMessage(error?.message || "Message could not be updated.");
      });

      return;
    }

    const messageRef = doc(collection(db, "community", "main", "messages"));
    const optimisticMessage: CommunityMessage = {
      id: messageRef.id,
      uid: user.uid,
      displayName,
      userPhoto: profile.photoDataUrl || "",
      text: cleanText,
      imageDataUrl: outgoingImage,
      replyTo: outgoingReply
        ? {
            id: outgoingReply.id,
            displayName:
              outgoingReply.uid === user.uid
                ? "You"
                : outgoingReply.displayName || "Trader",
            text: (
              outgoingReply.text ||
              (outgoingReply.imageDataUrl ? "Photo" : "Message")
            ).slice(0, 180),
          }
        : null,
      createdAt: localTime,
    };

    // Show the outgoing message instantly, even on a slow connection.
    setMessages((current) => [...current, optimisticMessage]);
    setSending(false);

    void setDoc(messageRef, {
      uid: optimisticMessage.uid,
      displayName: optimisticMessage.displayName,
      userPhoto: optimisticMessage.userPhoto || "",
      text: optimisticMessage.text || "",
      imageDataUrl: optimisticMessage.imageDataUrl || "",
      replyTo: optimisticMessage.replyTo || null,
      createdAt: localTime,
      serverCreatedAt: serverTimestamp(),
    }).catch((error: any) => {
      // Remove the optimistic row and restore the composer if the write really fails.
      setMessages((current) => current.filter((entry) => entry.id !== messageRef.id));
      setText(cleanText);
      setImageDataUrl(outgoingImage);
      setReplyTo(outgoingReply);
      setMessage(error?.message || "Message could not be sent.");
    });
  }

  function beginReply(entry: CommunityMessage) {
    setReplyTo(entry);
    setEditing(null);
    setText("");
  }

  function beginEdit(entry: CommunityMessage) {
    setEditing(entry);
    setReplyTo(null);
    setImageDataUrl("");
    setText(entry.text || "");
  }

  async function removeMessage(id: string) {
    if (!window.confirm("Delete this message?")) return;
    try {
      await deleteDoc(doc(db, "community", "main", "messages", id));
    } catch (error: any) {
      setMessage(error?.message || "Message could not be deleted.");
    }
  }

  async function toggleReaction(messageId: string, emoji: string) {
    if (!user) return;
    const reactionRef = doc(db, "communityReactions", `${messageId}_${user.uid}`);
    const existing = (reactions[messageId] || []).find((item) => item.uid === user.uid);
    try {
      if (existing?.emoji === emoji) {
        await deleteDoc(reactionRef);
      } else {
        await setDoc(reactionRef, { uid: user.uid, messageId, emoji });
      }
    } catch (error: any) {
      setMessage(error?.message || "Reaction could not be saved.");
    }
  }

  function formatTime(value?: Timestamp | null) {
    if (!value) return "Sending...";
    return value.toDate().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  }

  function groupedReactions(messageId: string) {
    const list = reactions[messageId] || [];
    return REACTION_OPTIONS.map((emoji) => ({
      emoji,
      count: list.filter((item) => item.emoji === emoji).length,
      mine: list.some((item) => item.uid === user?.uid && item.emoji === emoji),
    })).filter((item) => item.count > 0);
  }

  return (
    <div className="page community-page">
      <div className="page-heading community-heading">
        <div>
          <span className="eyebrow">MEMBERS • CHAT • PHOTOS</span>
          <h1>Community</h1>
          <p>One shared space for signed-in Trading Toolkit members.</p>
        </div>
        <div className="community-live-badge"><span /> Live</div>
      </div>

      <section className="community-card">
        <div className="community-toolbar">
          <input
            type="search"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            placeholder="Search Community messages..."
            aria-label="Search Community messages"
          />
          <span>{filteredMessages.length} messages</span>
        </div>

        <div className="community-feed">
          {filteredMessages.length === 0 ? (
            <div className="community-empty">
              <strong>{searchText ? "No matching messages." : "Start the conversation."}</strong>
              <span>{searchText ? "Try a different search." : "Send the first message to Community."}</span>
            </div>
          ) : (
            filteredMessages.map((entry, index) => {
              const mine = entry.uid === user?.uid;
              const previous = filteredMessages[index - 1];
              const currentDate = entry.createdAt?.toDate?.();
              const previousDate = previous?.createdAt?.toDate?.();
              const showDay = Boolean(
                currentDate &&
                  (!previousDate ||
                    currentDate.toDateString() !== previousDate.toDateString())
              );
              const messageReactions = groupedReactions(entry.id);

              return (
                <div key={entry.id}>
                  {showDay && currentDate && <div className="chat-day-separator"><span>{dayLabel(currentDate)}</span></div>}
                  <article className={`chat-row ${mine ? "mine" : ""}`}>
                    {entry.userPhoto ? (
                      <img className="chat-avatar" src={entry.userPhoto} alt="" />
                    ) : (
                      <div className="chat-avatar chat-avatar-fallback">{initials(entry.displayName || "Trader")}</div>
                    )}

                    <div className="chat-content">
                      <div className="chat-meta">
                        <strong>{mine ? "You" : entry.displayName || "Trader"}</strong>
                        <span>{formatTime(entry.createdAt)}</span>
                        {entry.editedAt && <span>Edited</span>}
                      </div>

                      <div className="chat-bubble">
                        {entry.replyTo && (
                          <div className="chat-reply-preview">
                            <strong>{entry.replyTo.displayName}</strong>
                            <span>{entry.replyTo.text}</span>
                          </div>
                        )}
                        {entry.text && <p>{entry.text}</p>}
                        {entry.imageDataUrl && (
                          <button type="button" className="chat-image-button" onClick={() => setViewerImage(entry.imageDataUrl || "")}>
                            <img src={entry.imageDataUrl} alt="Shared in Community" className="chat-image" />
                          </button>
                        )}
                      </div>

                      <div className="chat-actions">
                        <button type="button" onClick={() => beginReply(entry)}>Reply</button>
                        {REACTION_OPTIONS.map((emoji) => (
                          <button key={emoji} type="button" className="reaction-quick" onClick={() => toggleReaction(entry.id, emoji)} title={`React ${emoji}`}>{emoji}</button>
                        ))}
                        {mine && entry.text && <button type="button" onClick={() => beginEdit(entry)}>Edit</button>}
                        {mine && <button type="button" className="danger-text" onClick={() => removeMessage(entry.id)}>Delete</button>}
                      </div>

                      {messageReactions.length > 0 && (
                        <div className="reaction-summary">
                          {messageReactions.map((item) => (
                            <button
                              key={item.emoji}
                              type="button"
                              className={item.mine ? "mine" : ""}
                              onClick={() => toggleReaction(entry.id, item.emoji)}
                            >
                              {item.emoji} {item.count}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </article>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        <form className="community-composer" onSubmit={send}>
          {replyTo && (
            <div className="composer-context">
              <div><strong>Replying to {replyTo.uid === user?.uid ? "yourself" : replyTo.displayName}</strong><span>{replyTo.text || (replyTo.imageDataUrl ? "Photo" : "Message")}</span></div>
              <button type="button" onClick={() => setReplyTo(null)}>×</button>
            </div>
          )}

          {editing && (
            <div className="composer-context edit">
              <div><strong>Editing your message</strong><span>Save changes by pressing Send.</span></div>
              <button type="button" onClick={() => { setEditing(null); setText(""); }}>×</button>
            </div>
          )}

          {imageDataUrl && !editing && (
            <div className="composer-image-preview">
              <img src={imageDataUrl} alt="Ready to send" />
              <button type="button" onClick={() => setImageDataUrl("")}>Remove photo</button>
            </div>
          )}

          {typingUsers.length > 0 && (
            <div className="typing-indicator">
              {typingUsers.slice(0, 2).map((entry) => entry.displayName).join(", ")}{typingUsers.length > 2 ? ` +${typingUsers.length - 2}` : ""} {typingUsers.length === 1 ? "is" : "are"} typing...
            </div>
          )}

          {message && <div className="community-message">{message}</div>}

          <div className="composer-row">
            <input
              value={text}
              onChange={(event) => handleTextChange(event.target.value)}
              placeholder={editing ? "Edit your message..." : "Write a message to Community..."}
              maxLength={1500}
              aria-label="Community message"
            />

            <input ref={fileRef} hidden type="file" accept="image/*" onChange={selectImage} />
            <button type="button" className="btn secondary community-photo-btn" disabled={Boolean(editing)} onClick={() => fileRef.current?.click()}>
              Photo
            </button>
            <button type="submit" className="btn primary community-send-btn" disabled={sending}>
              {editing ? "Save" : "Send"}
            </button>
          </div>
        </form>
      </section>

      {viewerImage && (
        <div className="image-viewer" role="dialog" aria-modal="true" onClick={() => setViewerImage("")}>
          <button type="button" className="image-viewer-close" onClick={() => setViewerImage("")}>×</button>
          <img src={viewerImage} alt="Community shared full size" onClick={(event) => event.stopPropagation()} />
        </div>
      )}
    </div>
  );
}
