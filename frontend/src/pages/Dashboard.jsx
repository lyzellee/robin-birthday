import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";
import "./Dashboard.css";

const READ_KEY = "robin-read-messages";

const getId = (item) => item._id || item.id;

const loadReadIds = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(READ_KEY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
};

const saveReadIds = (ids) => {
  try {
    localStorage.setItem(READ_KEY, JSON.stringify(ids));
  } catch {
    /* storage unavailable, read state just won't persist */
  }
};

function Dashboard() {
  const navigate = useNavigate();
  const timerRef = useRef(null);

  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [view, setView] = useState("inbox"); // "inbox" | "archived"
  const [leavingId, setLeavingId] = useState(null);
  const [actionError, setActionError] = useState("");

  const [readIds, setReadIds] = useState(loadReadIds);
  const [openingId, setOpeningId] = useState(null); // envelope animating
  const [activeId, setActiveId] = useState(null); // letter modal

  const loadMessages = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await API.get("/messages");

      const result = response.data;
      const messageList = Array.isArray(result)
        ? result
        : result.data || result.messages || [];

      setMessages(messageList);
    } catch (err) {
      if (err.response?.status === 401) {
        navigate("/robin-login", { replace: true });
        return;
      }

      setError(
        err.response?.status === 429
          ? "Too many requests right now. Please wait a minute, then try again."
          : err.response?.data?.message ||
              "Unable to load your birthday messages.",
      );
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    loadMessages();
  }, [loadMessages]);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const handleLogout = async () => {
    try {
      await API.post("/auth/logout");
    } catch (err) {
      console.error("Logout error:", err);
    } finally {
      navigate("/robin-login", { replace: true });
    }
  };

  const formatDate = (date) => {
    if (!date) return "Date unavailable";

    return new Date(date).toLocaleString("en-PH", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  /* ---------- Archive ---------- */

  const toggleArchive = async (item) => {
    const id = getId(item);
    const nextArchived = !item.archived;

    setActionError("");
    setLeavingId(id);

    try {
      await Promise.all([
        API.patch(`/messages/${id}/archive`, { archived: nextArchived }),
        new Promise((resolve) => setTimeout(resolve, 300)),
      ]);

      setMessages((prev) =>
        prev.map((m) =>
          getId(m) === id ? { ...m, archived: nextArchived } : m,
        ),
      );
    } catch (err) {
      if (err.response?.status === 401) {
        navigate("/robin-login", { replace: true });
        return;
      }

      setActionError(
        err.response?.data?.message ||
          "We couldn't update that message. Please try again.",
      );
    } finally {
      setLeavingId(null);
    }
  };

  /* ---------- Envelope / letter ---------- */

  const openLetter = (item) => {
    const id = getId(item);
    if (openingId) return;

    // Already opened before: no need to replay the animation
    if (readIds.includes(id)) {
      setActiveId(id);
      return;
    }

    const next = [...readIds, id];
    setReadIds(next);
    saveReadIds(next);
    setOpeningId(id);

    const reduceMotion = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    timerRef.current = setTimeout(
      () => {
        setActiveId(id);
        setOpeningId(null);
      },
      reduceMotion ? 0 : 1000,
    );
  };

  const closeLetter = () => setActiveId(null);

  // Esc closes the letter, and the page behind it doesn't scroll
  useEffect(() => {
    if (!activeId) return;

    const onKeyDown = (e) => {
      if (e.key === "Escape") setActiveId(null);
    };

    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [activeId]);

  /* ---------- Derived data ---------- */

  const { inbox, archived } = useMemo(() => {
    const sorted = [...messages].sort(
      (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0),
    );

    return {
      inbox: sorted.filter((m) => !m.archived),
      archived: sorted.filter((m) => m.archived),
    };
  }, [messages]);

  const visibleMessages = view === "inbox" ? inbox : archived;
  const unreadCount = inbox.filter((m) => !readIds.includes(getId(m))).length;
  const activeMessage = activeId
    ? messages.find((m) => getId(m) === activeId)
    : null;

  // Short status line under the "Birthday Messages" heading
  let statusNote = "";
  if (!loading && !error) {
    if (unreadCount > 0) {
      statusNote = `${unreadCount} unopened ${
        unreadCount === 1 ? "letter" : "letters"
      }`;
    } else if (inbox.length > 0) {
      statusNote = "You've opened every letter ♡";
    }
  }

  return (
    <main className="robin-dashboard">
      <div className="dashboard-inner">
        <header className="dashboard-header">
          <div className="dashboard-topbar">
            <span className="brand-mark" aria-hidden="true">
              ♡
            </span>

            <button
              type="button"
              className="logout-button"
              onClick={handleLogout}
            >
              Log out
            </button>
          </div>

          <div className="dashboard-hero">
            <h1>Happy Birthday, Robin ♡</h1>
            <p className="dashboard-subtitle">
              Here's all the love people have sent your way.
            </p>

            {/* Hearts that float up once when the page loads */}
            <div className="hero-burst" aria-hidden="true">
              <span>♡</span>
              <span>✦</span>
              <span>♡</span>
              <span>✧</span>
              <span>♡</span>
            </div>
          </div>
        </header>

        <section className="messages-section">
          <div className="messages-heading">
            <div className="messages-title">
              <h2>Birthday Messages</h2>
              {statusNote && (
                <p
                  className={`messages-note ${unreadCount > 0 ? "has-new" : ""}`}
                >
                  {unreadCount > 0 && (
                    <span className="note-dot" aria-hidden="true" />
                  )}
                  {statusNote}
                </p>
              )}
            </div>

            {!loading && !error && (
              <div className="view-tabs" role="tablist" aria-label="Messages">
                <button
                  type="button"
                  role="tab"
                  aria-selected={view === "inbox"}
                  className={view === "inbox" ? "active" : ""}
                  onClick={() => setView("inbox")}
                >
                  Inbox <span>{inbox.length}</span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={view === "archived"}
                  className={view === "archived" ? "active" : ""}
                  onClick={() => setView("archived")}
                >
                  Archived <span>{archived.length}</span>
                </button>
              </div>
            )}
          </div>

          {actionError && (
            <p className="dashboard-error action-error" role="alert">
              {actionError}
            </p>
          )}

          {loading ? (
            <p className="dashboard-status">Loading your messages...</p>
          ) : error ? (
            <div className="dashboard-error" role="alert">
              <p>{error}</p>
              <button
                type="button"
                className="retry-button"
                onClick={loadMessages}
              >
                Try again
              </button>
            </div>
          ) : visibleMessages.length === 0 ? (
            <div className="empty-messages">
              <span>♡</span>
              {view === "inbox" ? (
                <>
                  <h3>
                    {archived.length > 0
                      ? "Your inbox is clear."
                      : "No messages just yet."}
                  </h3>
                  <p>
                    {archived.length > 0
                      ? "Every wish has been archived. You can find them in the Archived tab."
                      : "Your birthday wishes will appear here once someone sends you a message."}
                  </p>
                </>
              ) : (
                <>
                  <h3>Nothing archived.</h3>
                  <p>
                    Messages you archive are kept safe here, and you can restore
                    them anytime.
                  </p>
                </>
              )}
            </div>
          ) : (
            <div className="messages-grid">
              {visibleMessages.map((item, index) => {
                const id = getId(item);
                const isRead = readIds.includes(id);
                const isOpening = openingId === id;

                return (
                  <article
                    className={`envelope-card ${
                      leavingId === id ? "leaving" : ""
                    }`}
                    key={id}
                    style={{ "--i": Math.min(index, 8) }}
                  >
                    <button
                      type="button"
                      className="mini-envelope-btn"
                      onClick={() => openLetter(item)}
                      aria-label={`Open letter from ${item.name}`}
                    >
                      <span
                        className={`mini-envelope ${isRead ? "opened" : ""} ${
                          isOpening ? "opening" : ""
                        }`}
                      >
                        <span className="me-back" />
                        <span className="me-paper" />
                        <span className="me-front" />
                        <span className="me-flap" />
                        <span className="me-seal" aria-hidden="true">
                          ♡
                        </span>
                        {!isRead && <span className="new-badge">New</span>}
                      </span>
                    </button>

                    <div className="envelope-info">
                      <strong>From {item.name}</strong>
                      <time dateTime={item.createdAt}>
                        {formatDate(item.createdAt)}
                      </time>
                    </div>

                    <button
                      type="button"
                      className="archive-link"
                      onClick={() => toggleArchive(item)}
                      disabled={leavingId === id}
                      aria-label={`${
                        item.archived ? "Restore" : "Archive"
                      } message from ${item.name}`}
                    >
                      {item.archived ? "Restore" : "Archive"}
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <footer className="dashboard-footer">
          <span className="footer-ornament" aria-hidden="true">
            ✦
          </span>
          Made with love, just for you ♡
        </footer>
      </div>

      {/* Letter modal */}
      {activeMessage && (
        <div className="letter-overlay" onClick={closeLetter}>
          <div
            className="letter-sheet"
            role="dialog"
            aria-modal="true"
            aria-labelledby="letter-from"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="letter-close"
              onClick={closeLetter}
              aria-label="Close letter"
            >
              ×
            </button>

            <span className="letter-seal" aria-hidden="true">
              ♡
            </span>

            <p className="letter-date">{formatDate(activeMessage.createdAt)}</p>

            <div className="letter-body" tabIndex={0}>
              <p className="letter-message">{activeMessage.message}</p>
            </div>

            <p className="letter-from" id="letter-from">
              With love, <strong>{activeMessage.name}</strong> ♡
            </p>

            <div className="letter-actions">
              <button
                type="button"
                className="letter-secondary"
                onClick={() => {
                  closeLetter();
                  toggleArchive(activeMessage);
                }}
              >
                {activeMessage.archived ? "Restore" : "Archive"}
              </button>

              <button
                type="button"
                className="letter-primary"
                onClick={closeLetter}
                autoFocus
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default Dashboard;
