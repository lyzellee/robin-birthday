import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import API from "../services/api";
import "./Home.css";

const MAX_MESSAGE_LENGTH = 10000;

/* Bunting flags hang along a sagging string.
   The SVG string is "M0,0 Q50,28 100,0" in a 100x14 box, so the curve's
   height at horizontal position x (0..1) is 56 * x * (1 - x) px. */
const FLAGS = Array.from({ length: 11 }, (_, i) => {
  const x = 0.04 + i * 0.092;
  return { x: x * 100, y: 56 * x * (1 - x), delay: (i % 4) * 0.35 };
});

/* Confetti for the thank-you screen (fixed values, so no re-randomizing) */
const CONFETTI = Array.from({ length: 18 }, (_, i) => ({
  left: (i * 53) % 100,
  delay: (i % 6) * 0.18,
  drift: (i % 2 ? 1 : -1) * (20 + (i % 5) * 8),
  heart: i % 4 === 0,
}));

function Home() {
  const [isOpen, setIsOpen] = useState(false); // envelope animation
  const [showModal, setShowModal] = useState(false); // letter modal
  const timerRef = useRef(null);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const openEnvelope = () => {
    if (isOpen) return;
    setIsOpen(true);
    setError("");

    // Let the envelope animation play, then bring in the letter
    const reduceMotion = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    timerRef.current = setTimeout(
      () => setShowModal(true),
      reduceMotion ? 0 : 1100,
    );
  };

  const closeLetter = () => {
    if (loading) return;
    clearTimeout(timerRef.current);
    setShowModal(false);
    setIsOpen(false);
    setError("");
  };

  useEffect(() => () => clearTimeout(timerRef.current), []);

  // Close modal with Escape + lock page scroll while it's open
  useEffect(() => {
    if (!showModal) return;

    const onKeyDown = (e) => {
      if (e.key === "Escape" && !loading) closeLetter();
    };

    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showModal, loading]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!name.trim() || !message.trim()) {
      setError("Please enter your name and birthday wish.");
      return;
    }

    try {
      setLoading(true);

      await API.post("/messages", {
        name: name.trim(),
        message: message.trim(),
      });

      setShowModal(false);
      setIsOpen(false);
      setIsSubmitted(true);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "We couldn't send your message. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setName("");
    setMessage("");
    setShowModal(false);
    setIsOpen(false);
    setIsSubmitted(false);
    setError("");
  };

  return (
    <main className="birthday-page">
      {/* Bunting garland across the top */}
      <div className="bunting" aria-hidden="true">
        <svg
          className="bunting-string"
          viewBox="0 0 100 14"
          preserveAspectRatio="none"
        >
          <path d="M0,0 Q50,28 100,0" />
        </svg>
        {FLAGS.map((flag, i) => (
          <span
            key={i}
            className="bunting-flag"
            style={{
              left: `${flag.x}%`,
              top: `${flag.y}px`,
              animationDelay: `${flag.delay}s`,
            }}
          />
        ))}
      </div>

      {/* Decorative elements */}
      <span className="decoration decoration-one" aria-hidden="true">
        ✦
      </span>
      <span className="decoration decoration-two" aria-hidden="true">
        ♡
      </span>
      <span className="decoration decoration-three" aria-hidden="true">
        ✧
      </span>
      <span className="decoration decoration-four" aria-hidden="true">
        ♡
      </span>

      <section className="birthday-content">
        {!isSubmitted ? (
          <>
            <header className="hero-heading">
              <p className="eyebrow">A LITTLE LOVE FOR ROBIN</p>

              <h1>
                Make Robin's
                <br />
                birthday extra special.
              </h1>

              <p className="subtitle">
                Send him a little message to make his day more memorable.
              </p>
            </header>

            {/* Envelope (the letter itself lives in the modal) */}
            <div className={`envelope-scene ${isOpen ? "opened" : ""}`}>
              <div className="envelope">
                <div className="envelope-back" />
                <div className="envelope-paper" aria-hidden="true" />
                <div className="envelope-front" />
                <div className="envelope-flap" />

                {/* Stationery details on the front of the envelope */}
                <span className="envelope-address" aria-hidden="true">
                  For Robin
                </span>
                <div className="postmark" aria-hidden="true" />
                <div className="postage-stamp" aria-hidden="true">
                  <span>♡</span>
                </div>

                <div className="wax-seal" aria-hidden="true">
                  ♡
                </div>

                <button
                  type="button"
                  className="envelope-open-trigger"
                  onClick={openEnvelope}
                  aria-label="Open envelope and write a birthday wish"
                  disabled={isOpen}
                />

                {/* Little hearts that float up when the envelope opens */}
                {isOpen && (
                  <div className="heart-burst" aria-hidden="true">
                    <span>♡</span>
                    <span>♡</span>
                    <span>✦</span>
                    <span>♡</span>
                    <span>✧</span>
                  </div>
                )}
              </div>
            </div>

            <div className="action-stack">
              <p className="instruction">
                CLICK THE ENVELOPE TO LEAVE A BIRTHDAY WISH
              </p>
            </div>

            <p className="footer-text">A little love, from you to Robin ♡</p>
          </>
        ) : (
          <div className="thank-you-screen">
            {/* One-time confetti shower */}
            <div className="confetti" aria-hidden="true">
              {CONFETTI.map((piece, i) => (
                <span
                  key={i}
                  className={piece.heart ? "confetti-heart" : undefined}
                  style={{
                    left: `${piece.left}%`,
                    animationDelay: `${piece.delay}s`,
                    "--drift": `${piece.drift}px`,
                  }}
                >
                  {piece.heart ? "♡" : ""}
                </span>
              ))}
            </div>

            <div className="thank-you-icon">♡</div>

            <p className="eyebrow">MESSAGE DELIVERED</p>

            <h1>
              Thank you,
              <br />
              {name.trim()}!
            </h1>

            <p className="thank-you-description">
              Your birthday wish has been safely delivered to Robin. Thank you
              for taking the time to make his day a little more special!
            </p>

            <div className="thank-you-decoration">✧</div>

            <button
              type="button"
              className="another-message-button"
              onClick={resetForm}
            >
              Send another message ♡
            </button>

            <p className="footer-text">A little love, from you to Robin ♡</p>
          </div>
        )}
      </section>

      {/* Letter modal */}
      {showModal && !isSubmitted && (
        <div className="modal-backdrop" onClick={closeLetter}>
          <div
            className="letter-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="letter-title"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="modal-close"
              onClick={closeLetter}
              aria-label="Close letter"
              disabled={loading}
            >
              ×
            </button>

            <h2 id="letter-title" className="letter-heading">
              A Little Note for Robin
            </h2>

            <div className="letter-divider" aria-hidden="true">
              <span>✦</span>
            </div>

            <p className="letter-intro">
              Birthdays become more special with the people who make life
              meaningful. Leave Robin a message he can look back on and
              remember.
            </p>

            <form onSubmit={handleSubmit} className="letter-form">
              <div className="form-group">
                <label htmlFor="guest-name">Your name</label>
                <input
                  id="guest-name"
                  type="text"
                  placeholder="Enter your name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={60}
                  autoComplete="name"
                  autoFocus
                  required
                  disabled={loading}
                />
              </div>

              <div className="form-group">
                <label htmlFor="guest-message">Your birthday wish</label>
                <textarea
                  id="guest-message"
                  placeholder="Write something special for Robin..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  maxLength={MAX_MESSAGE_LENGTH}
                  rows={5}
                  required
                  disabled={loading}
                />
                <p className="character-count">
                  {message.length.toLocaleString()}/
                  {MAX_MESSAGE_LENGTH.toLocaleString()} characters
                </p>
              </div>

              {error && (
                <p className="form-error" role="alert">
                  {error}
                </p>
              )}

              <div className="form-actions">
                <button
                  type="button"
                  className="cancel-button"
                  onClick={closeLetter}
                  disabled={loading}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="submit-button"
                  disabled={loading}
                >
                  {loading ? "Sending..." : "Send Birthday Wish ♡"}
                </button>
              </div>
            </form>

            <p className="letter-footer">With love, for Robin ♡</p>
          </div>
        </div>
      )}

      <Link to="/robin-login" className="robin-login-link">
        For Robin ♡
      </Link>
    </main>
  );
}

export default Home;
