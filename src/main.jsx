import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { io } from "socket.io-client";
import "bootstrap/dist/css/bootstrap.min.css";
import "./styles.css";

const apiBase = "";

function formatMoney(value) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value);
}

function useCountdown(target) {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const diff = Math.max(0, new Date(target).getTime() - now);
  const hours = Math.floor(diff / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  const seconds = Math.floor((diff % 60000) / 1000);
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function AuthPanel({ auth, setAuth }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "buyer@example.com", password: "password123", role: "buyer" });
  const [message, setMessage] = useState("");

  async function submit(event) {
    event.preventDefault();
    setMessage("");
    const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
    const response = await fetch(`${apiBase}${endpoint}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form)
    });
    const data = await response.json();
    if (!response.ok) {
      setMessage(data.message || "Authentication failed.");
      return;
    }
    setAuth(data);
    localStorage.setItem("auctionAuth", JSON.stringify(data));
  }

  if (auth?.user) {
    return (
      <div className="auth-card">
        <div>
          <span className="label">Signed in</span>
          <strong>{auth.user.name}</strong>
          <span className="role">{auth.user.role}</span>
        </div>
        <button
          className="btn btn-outline-dark btn-sm"
          onClick={() => {
            localStorage.removeItem("auctionAuth");
            setAuth(null);
          }}
        >
          Sign out
        </button>
      </div>
    );
  }

  return (
    <form className="auth-card auth-form" onSubmit={submit}>
      <div className="segmented">
        <button type="button" className={mode === "login" ? "active" : ""} onClick={() => setMode("login")}>
          Login
        </button>
        <button type="button" className={mode === "register" ? "active" : ""} onClick={() => setMode("register")}>
          Register
        </button>
      </div>
      {mode === "register" && (
        <input className="form-control" placeholder="Name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
      )}
      <input className="form-control" placeholder="Email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
      <input
        className="form-control"
        placeholder="Password"
        type="password"
        value={form.password}
        onChange={(event) => setForm({ ...form, password: event.target.value })}
      />
      {mode === "register" && (
        <select className="form-select" value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })}>
          <option value="buyer">Buyer</option>
          <option value="artist">Artist</option>
        </select>
      )}
      <button className="btn btn-dark w-100">{mode === "login" ? "Sign in" : "Create account"}</button>
      {message && <p className="form-message">{message}</p>}
    </form>
  );
}

function AuctionCard({ auction, selected, onSelect }) {
  const countdown = useCountdown(auction.endsAt);
  const badge = auction.status === "live" ? "Live" : auction.status === "upcoming" ? "Upcoming" : "Ended";

  return (
    <button className={`auction-card ${selected ? "selected" : ""}`} onClick={() => onSelect(auction)}>
      <img src={auction.artwork.imageUrl} alt={auction.artwork.title} />
      <div className="auction-card-body">
        <div className="d-flex justify-content-between align-items-center gap-2">
          <span className={`status ${auction.status}`}>{badge}</span>
          <span className="timer">{auction.status === "live" ? countdown : new Date(auction.endsAt).toLocaleDateString()}</span>
        </div>
        <h3>{auction.artwork.title}</h3>
        <p>{auction.artwork.artistName}</p>
        <strong>{formatMoney(auction.currentPrice)}</strong>
      </div>
    </button>
  );
}

function BidPanel({ auth, auction, setAuction }) {
  const [amount, setAmount] = useState("");
  const [message, setMessage] = useState("");
  const countdown = useCountdown(auction.endsAt);
  const nextBid = auction.currentPrice + auction.increment;

  useEffect(() => {
    setAmount(nextBid);
    setMessage("");
  }, [auction.id, nextBid]);

  async function submitBid(event) {
    event.preventDefault();
    setMessage("");
    if (!auth?.token) {
      setMessage("Sign in as a buyer to place a bid.");
      return;
    }

    const response = await fetch(`${apiBase}/api/auctions/${auction.id}/bids`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${auth.token}`
      },
      body: JSON.stringify({ amount })
    });
    const data = await response.json();
    if (!response.ok) {
      setMessage(data.message || "Bid was not accepted.");
      return;
    }
    setAuction(data);
  }

  async function downloadCertificate() {
    setMessage("");
    const response = await fetch(`${apiBase}/api/auctions/${auction.id}/certificate`, {
      headers: { Authorization: `Bearer ${auth.token}` }
    });

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      setMessage(data.message || "Certificate is not available.");
      return;
    }

    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${auction.artwork.title}-certificate.pdf`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="bid-panel">
      <div className="artwork-preview">
        <img src={auction.artwork.imageUrl} alt={auction.artwork.title} />
      </div>
      <div className="auction-detail">
        <div className="detail-heading">
          <div>
            <span className={`status ${auction.status}`}>{auction.status}</span>
            <h2>{auction.artwork.title}</h2>
            <p>{auction.artwork.artistName} · {auction.artwork.medium} · {auction.artwork.year}</p>
          </div>
          <div className="countdown-box">
            <span>{auction.status === "live" ? "Closes in" : "Auction"}</span>
            <strong>{auction.status === "live" ? countdown : auction.status}</strong>
          </div>
        </div>

        <p className="description">{auction.artwork.description}</p>

        <div className="price-row">
          <div>
            <span>Current bid</span>
            <strong>{formatMoney(auction.currentPrice)}</strong>
          </div>
          <div>
            <span>Next minimum</span>
            <strong>{formatMoney(nextBid)}</strong>
          </div>
          <div>
            <span>Total bids</span>
            <strong>{auction.bids.length}</strong>
          </div>
        </div>

        <form className="bid-form" onSubmit={submitBid}>
          <input
            className="form-control"
            type="number"
            min={nextBid}
            step={auction.increment}
            value={amount}
            disabled={auction.status !== "live"}
            onChange={(event) => setAmount(event.target.value)}
          />
          <button className="btn btn-dark" disabled={auction.status !== "live"}>Place bid</button>
        </form>
        {message && <p className="form-message">{message}</p>}

        {auction.status === "ended" && auth?.token && (
          <button className="btn btn-outline-dark certificate-link" type="button" onClick={downloadCertificate}>
            Download certificate
          </button>
        )}

        <div className="bid-feed">
          <h3>Bid feed</h3>
          {auction.bids.length === 0 ? (
            <p className="muted">No bids yet.</p>
          ) : (
            auction.bids.map((bid) => (
              <div className="feed-item" key={bid.id || `${bid.bidderName}-${bid.amount}`}>
                <div>
                  <strong>{bid.bidderName}</strong>
                  <span>{new Date(bid.createdAt).toLocaleTimeString()}</span>
                </div>
                <strong>{formatMoney(bid.amount)}</strong>
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
}

function Portfolio({ artworks }) {
  return (
    <section className="portfolio">
      <div className="section-title">
        <span>Artist portfolios</span>
        <h2>Original works available from independent studios</h2>
      </div>
      <div className="portfolio-grid">
        {artworks.map((artwork) => (
          <article className="portfolio-card" key={artwork.id}>
            <img src={artwork.imageUrl} alt={artwork.title} />
            <div>
              <h3>{artwork.title}</h3>
              <p>{artwork.artistName}</p>
              <span>{artwork.medium}</span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function App() {
  const [auth, setAuth] = useState(() => {
    const saved = localStorage.getItem("auctionAuth");
    return saved ? JSON.parse(saved) : null;
  });
  const [auctions, setAuctions] = useState([]);
  const [artworks, setArtworks] = useState([]);
  const [selectedAuction, setSelectedAuction] = useState(null);

  const socket = useMemo(() => io({ transports: ["websocket", "polling"] }), []);

  useEffect(() => {
    async function loadData() {
      const [auctionResponse, artworkResponse] = await Promise.all([fetch("/api/auctions"), fetch("/api/artworks")]);
      const [auctionData, artworkData] = await Promise.all([auctionResponse.json(), artworkResponse.json()]);
      setAuctions(auctionData);
      setArtworks(artworkData);
      setSelectedAuction(auctionData[0]);
    }
    loadData();
  }, []);

  useEffect(() => {
    if (!selectedAuction) return;
    socket.emit("joinAuction", selectedAuction.id);
  }, [selectedAuction, socket]);

  useEffect(() => {
    function handleAuctionUpdate(updatedAuction) {
      setAuctions((items) => items.map((item) => (item.id === updatedAuction.id ? updatedAuction : item)));
      setSelectedAuction((current) => (current?.id === updatedAuction.id ? updatedAuction : current));
    }
    socket.on("auctionUpdated", handleAuctionUpdate);
    return () => socket.off("auctionUpdated", handleAuctionUpdate);
  }, [socket]);

  return (
    <main>
      <header className="app-header">
        <div>
          <span className="eyebrow">Atelier Auction House</span>
          <h1>Live auctions for original independent art</h1>
          <p>Showcase portfolios, follow the room in real time, and issue digital authenticity certificates to winning collectors.</p>
        </div>
        <AuthPanel auth={auth} setAuth={setAuth} />
      </header>

      <section className="auction-shell">
        <aside className="auction-list">
          <div className="list-heading">
            <span>Auctions</span>
            <strong>{auctions.length}</strong>
          </div>
          {auctions.map((auction) => (
            <AuctionCard
              key={auction.id}
              auction={auction}
              selected={selectedAuction?.id === auction.id}
              onSelect={setSelectedAuction}
            />
          ))}
        </aside>

        {selectedAuction && <BidPanel auth={auth} auction={selectedAuction} setAuction={setSelectedAuction} />}
      </section>

      <Portfolio artworks={artworks} />
    </main>
  );
}

createRoot(document.getElementById("root")).render(<App />);
