"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AuthScreen } from "@/components/AuthScreen";
import { ConfirmEmail } from "@/components/ConfirmEmail";
import { CityField } from "@/components/CityField";
import { MapView } from "@/components/MapView";
import { OnboardingWizard } from "@/components/OnboardingWizard";
import { SlimeHub, SlimePill } from "@/components/SlimeHub";
import { cohortLabel, cohortRange } from "@/lib/age";
import { fileToPhoto, photoSrc } from "@/lib/photo";
import { GENDER_OPTIONS, INTERESTS, type ChatMessage, type ChatPreview, type ChatRequest, type Profile, type SlimeState } from "@/lib/types";

type Tab = "swipe" | "map" | "chats" | "profile";
type InboxTab = "chats" | "requests";

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    credentials: "include",
    headers: { "content-type": "application/json", ...(init?.headers ?? {}) },
  });
  const data = (await response.json().catch(() => ({}))) as T & { error?: string };
  if (!response.ok) throw new Error(data.error || "Something went wrong");
  return data;
}

export function SlattzApp() {
  const [loading, setLoading] = useState(true);
  const [blocked, setBlocked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [appleConfigured, setAppleConfigured] = useState(false);
  const [emailVerified, setEmailVerified] = useState(true);
  const [mailConfigured, setMailConfigured] = useState(false);
  const [accountEmail, setAccountEmail] = useState("");
  const [testCode, setTestCode] = useState("");
  const [testLink, setTestLink] = useState("");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [slime, setSlime] = useState<SlimeState | null>(null);
  const [slimeOpen, setSlimeOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [tab, setTab] = useState<Tab>("swipe");
  const [cards, setCards] = useState<Profile[]>([]);
  const [chats, setChats] = useState<ChatPreview[]>([]);
  const [requests, setRequests] = useState<ChatRequest[]>([]);
  const [activeChat, setActiveChat] = useState<string | null>(null);
  const [activeRequest, setActiveRequest] = useState<string | null>(null);
  const [inboxTab, setInboxTab] = useState<InboxTab>("chats");
  const [toast, setToast] = useState("");

  const refreshChats = useCallback(async () => {
    const data = await api<{ chats: ChatPreview[]; requests: ChatRequest[] }>("/api/chats");
    setChats(data.chats);
    setRequests(data.requests);
    setUnread(data.chats.reduce((sum, chat) => sum + chat.unread, 0) + data.requests.length);
  }, []);

  const refreshDeck = useCallback(async () => {
    const data = await api<{ cards: Profile[] }>("/api/discover");
    setCards(data.cards);
  }, []);

  const applySession = useCallback((data: {
    authenticated: boolean;
    appleConfigured?: boolean;
    email?: string;
    emailVerified?: boolean;
    mailConfigured?: boolean;
    testCode?: string;
    testLink?: string;
    profile?: Profile;
    unread?: number;
    slime?: SlimeState | null;
  }) => {
    setAuthenticated(Boolean(data.authenticated));
    setAppleConfigured(Boolean(data.appleConfigured));
    setEmailVerified(data.authenticated ? data.emailVerified !== false : true);
    setMailConfigured(Boolean(data.mailConfigured));
    setAccountEmail(data.email ?? "");
    setTestCode(data.testCode ?? "");
    setTestLink(data.testLink ?? "");
    setProfile(data.profile ?? null);
    setUnread(data.unread ?? 0);
    setSlime(data.slime ?? null);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const verify = params.get("verify");
    const start = async () => {
      if (verify && verify !== "error") {
        await api("/api/auth/verify", {
          method: "POST",
          body: JSON.stringify({ token: verify }),
        }).catch(() => undefined);
        window.history.replaceState({}, "", "/");
      }
      const data = await api<{
        authenticated: boolean;
        appleConfigured?: boolean;
        email?: string;
        emailVerified?: boolean;
        mailConfigured?: boolean;
        testCode?: string;
        testLink?: string;
        profile?: Profile;
        unread?: number;
        slime?: SlimeState | null;
      }>("/api/session");
      applySession(data);
    };
    start().catch(() => undefined).finally(() => setLoading(false));
  }, [applySession]);

  useEffect(() => {
    if (!profile?.onboardingComplete) return;
    refreshDeck().catch(() => undefined);
    refreshChats().catch(() => undefined);
  }, [profile?.onboardingComplete, refreshChats, refreshDeck]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 1800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  async function signOut() {
    await api("/api/auth/logout", { method: "POST" });
    setAuthenticated(false);
    setEmailVerified(true);
    setAccountEmail("");
    setTestCode("");
    setTestLink("");
    setProfile(null);
    setSlime(null);
    setUnread(0);
    setTab("swipe");
    setSlimeOpen(false);
  }

  if (loading) {
    return (
      <div className="shell">
        <div className="phone empty">Loading Slattz…</div>
      </div>
    );
  }

  if (blocked) {
    return (
      <div className="shell">
        <div className="phone blocked">
          <h1 className="brand" style={{ fontSize: 40, margin: "12px 0" }}>Come back later</h1>
          <p>Slattz is for ages 13 and up.</p>
        </div>
      </div>
    );
  }

  if (!authenticated || !profile) {
    return (
      <AuthScreen
        appleConfigured={appleConfigured}
        onAuthed={(payload) => {
          setAuthenticated(true);
          setProfile(payload.profile);
          setEmailVerified(payload.emailVerified !== false);
          setMailConfigured(Boolean(payload.mailConfigured));
          setAccountEmail(payload.email ?? "");
          setTestCode(payload.testCode ?? "");
          setTestLink(payload.testLink ?? "");
        }}
      />
    );
  }

  if (!emailVerified) {
    return (
      <ConfirmEmail
        email={accountEmail}
        mailConfigured={mailConfigured}
        testCode={testCode}
        testLink={testLink}
        onConfirmed={(next) => {
          setProfile(next);
          setEmailVerified(true);
          setTestCode("");
          setTestLink("");
        }}
        onSignOut={() => void signOut()}
      />
    );
  }

  if (!profile.onboardingComplete) {
    return (
      <OnboardingWizard
        profile={profile}
        onBlocked={() => setBlocked(true)}
        onComplete={(next, nextUnread, nextSlime) => {
          setProfile(next);
          setUnread(nextUnread);
          setSlime(nextSlime);
        }}
      />
    );
  }

  return (
    <div className="shell">
      <div className="phone">
        <div className="app">
          <div className="stage">
            {tab === "swipe" ? (
              <SwipeDeck
                cards={cards}
                viewer={profile}
                slimeBalance={slime?.balance ?? profile.slimeBalance}
                onOpenSlime={() => setSlimeOpen(true)}
                onToast={setToast}
                onOpenFilters={() => setTab("profile")}
                onMessage={async (targetId, body, glow) => {
                  const result = await api<{ requestSent: boolean; profile: Profile; slime: SlimeState }>("/api/messages", {
                    method: "POST",
                    body: JSON.stringify({ targetId, body, glow }),
                  });
                  setProfile(result.profile);
                  setSlime(result.slime);
                  await refreshChats();
                  await refreshDeck();
                  setToast(result.requestSent ? (glow ? "Glow request sent" : "Chat request sent") : "Sent to Chats");
                }}
                onSafety={async (targetId, action, extra) => {
                  await api("/api/safety", {
                    method: "POST",
                    body: JSON.stringify({ targetId, action, ...extra }),
                  });
                  if (action === "block" || action === "report") {
                    setCards((current) => current.filter((card) => card.id !== targetId));
                  }
                  await refreshChats();
                  setToast(action === "report" ? "Reported and blocked" : action === "block" ? "Blocked" : "Muted");
                }}
                onReload={async () => {
                  const data = await api<{ cards: Profile[] }>("/api/discover");
                  setCards(data.cards);
                }}
              />
            ) : null}
            {tab === "chats" ? (
              <ChatsView
                viewer={profile}
                chats={chats}
                requests={requests}
                inboxTab={inboxTab}
                activeChat={activeChat}
                activeRequest={activeRequest}
                onInboxTab={setInboxTab}
                onOpenChat={setActiveChat}
                onOpenRequest={setActiveRequest}
                onBack={() => {
                  setActiveChat(null);
                  setActiveRequest(null);
                  refreshChats().catch(() => undefined);
                }}
                onAccept={async (conversationId) => {
                  await api("/api/requests", {
                    method: "POST",
                    body: JSON.stringify({ conversationId, action: "accept" }),
                  });
                  await refreshChats();
                  setActiveRequest(null);
                  setInboxTab("chats");
                  setActiveChat(conversationId);
                  setToast("Request accepted");
                }}
                onDecline={async (conversationId) => {
                  await api("/api/requests", {
                    method: "POST",
                    body: JSON.stringify({ conversationId, action: "decline" }),
                  });
                  await refreshChats();
                  setActiveRequest(null);
                  setInboxTab("requests");
                  setToast("Request declined");
                }}
                onSafety={async (targetId, action, extra) => {
                  await api("/api/safety", {
                    method: "POST",
                    body: JSON.stringify({ targetId, action, ...extra }),
                  });
                  await refreshChats();
                  if (action === "block" || action === "report") {
                    setActiveChat(null);
                    setActiveRequest(null);
                  }
                  setToast(action === "report" ? "Reported and blocked" : action === "block" ? "Blocked" : "Updated");
                }}
              />
            ) : null}
            {tab === "map" ? (
              <MapView
                onToast={setToast}
                onRequested={() => {
                  refreshChats().catch(() => undefined);
                  refreshDeck().catch(() => undefined);
                }}
              />
            ) : null}
            {tab === "profile" && profile ? (
              <ProfileView
                profile={profile}
                slime={slime}
                onOpenSlime={() => setSlimeOpen(true)}
                onSignOut={() => void signOut()}
                onSaved={(next) => {
                  setProfile(next);
                  refreshDeck().catch(() => undefined);
                  setToast("Profile saved");
                }}
              />
            ) : null}
            {slimeOpen && slime ? (
              <SlimeHub
                slime={slime}
                onClose={() => setSlimeOpen(false)}
                onUpdate={(nextSlime, nextProfile) => {
                  setSlime(nextSlime);
                  if (nextProfile) setProfile(nextProfile);
                  refreshDeck().catch(() => undefined);
                  refreshChats().catch(() => undefined);
                }}
              />
            ) : null}
            {toast ? <div className="toast">{toast}</div> : null}
          </div>
          <nav className="tabs">
            <button className={`tab ${tab === "swipe" ? "active" : ""}`} onClick={() => setTab("swipe")}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5 14.2 9l5.8.4-4.4 3.7 1.4 5.6L12 15.8 6.999 18.7l1.4-5.6L4 9.4 9.8 9z" /></svg>
              Swipe
            </button>
            <button className={`tab ${tab === "map" ? "active" : ""}`} onClick={() => setTab("map")}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s6-5.2 6-10a6 6 0 1 0-12 0c0 4.8 6 10 6 10z" /><circle cx="12" cy="11" r="2.2" /></svg>
              Map
            </button>
            <button
              className={`tab ${tab === "chats" ? "active" : ""}`}
              onClick={() => {
                setTab("chats");
                refreshChats().catch(() => undefined);
              }}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5.5h14a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 19 16.5H9l-4.5 3v-3H5A1.5 1.5 0 0 1 3.5 15V7A1.5 1.5 0 0 1 5 5.5z" /></svg>
              Chats
              {unread > 0 ? <span className="dot">{unread}</span> : null}
            </button>
            <button className={`tab ${tab === "profile" ? "active" : ""}`} onClick={() => setTab("profile")}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.5" r="3.2" /><path d="M5.5 19c.8-3.2 3.2-5 6.5-5s5.7 1.8 6.5 5" /></svg>
              Profile
            </button>
          </nav>
        </div>
      </div>
    </div>
  );
}

function SwipeDeck({
  cards,
  viewer,
  slimeBalance,
  onOpenSlime,
  onToast,
  onMessage,
  onSafety,
  onReload,
  onOpenFilters,
}: {
  cards: Profile[];
  viewer: Profile;
  slimeBalance: number;
  onOpenSlime: () => void;
  onToast: (value: string) => void;
  onMessage: (targetId: string, body: string, glow: boolean) => Promise<void>;
  onSafety: (targetId: string, action: string, extra?: Record<string, unknown>) => Promise<void>;
  onReload: () => Promise<void>;
  onOpenFilters: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [dx, setDx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [draft, setDraft] = useState("");
  const [glow, setGlow] = useState(false);
  const [menu, setMenu] = useState(false);
  const [report, setReport] = useState(false);
  const startX = useRef(0);
  const card = cards[Math.min(index, Math.max(cards.length - 1, 0))];

  useEffect(() => {
    setIndex((current) => (cards.length === 0 ? 0 : Math.min(current, cards.length - 1)));
  }, [cards.length]);

  useEffect(() => {
    setDx(0);
    setDraft("");
    setMenu(false);
    setReport(false);
  }, [card?.id]);

  function browse(direction: -1 | 1) {
    if (cards.length === 0) return;
    setIndex((current) => (current + direction + cards.length) % cards.length);
    setDx(0);
  }

  if (!card) {
    return (
      <div className="empty">
        <div>
          <h1 className="brand">That is everyone nearby</h1>
          <p className="muted">Widen your age, distance, and interest filters to see more people.</p>
          <div className="stack">
            <button className="primary" onClick={() => onReload()}>See people again</button>
          </div>
        </div>
      </div>
    );
  }

  const showMiles = viewer.showMilesOnCards && card.distanceMiles != null;

  return (
    <div className="deck">
      <article
        className="card"
        style={{
          transform: `translateX(${dx}px)`,
          transition: dragging ? "none" : "transform 160ms ease",
        }}
        onPointerDown={(event) => {
          if ((event.target as HTMLElement).closest("input,button,textarea")) return;
          startX.current = event.clientX;
          setDragging(true);
          (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          if (!dragging) return;
          setDx(event.clientX - startX.current);
        }}
        onPointerUp={() => {
          if (!dragging) return;
          setDragging(false);
          if (dx > 70) browse(-1);
          else if (dx < -70) browse(1);
          else setDx(0);
        }}
      >
        <img className="hero" src={photoSrc(card.photo)} alt={`${card.displayName}, ${card.age}`} draggable={false} />
        <div className="card-top">
          <div className="card-top-main">
            <div className="brand-row">
              <div className="brand" style={{ fontSize: 22 }}>Slattz</div>
              <SlimePill balance={slimeBalance} onClick={onOpenSlime} />
            </div>
            {card.boosted ? <div className="boost-badge">Boosted</div> : null}
            {viewer.boosted ? <div className="boost-badge self">Your Boost is on</div> : null}
            <button className="filter-bar" onClick={onOpenFilters}>
              Ages {viewer.prefMinAge}–{viewer.prefMaxAge}
              {viewer.showMilesOnCards ? ` · ${viewer.prefMaxDistance} mi` : ""}
              {viewer.prefInterests.length ? ` · ${viewer.prefInterests.length} interests` : " · all interests"}
            </button>
            <div className="identity">
              <div className="who">
                <h2>{card.displayName}</h2>
                <span>{card.age}</span>
                {card.photoVerified ? <span className="verified-badge">Verified</span> : null}
              </div>
              <p className="meta-line">
                {card.gender ? `${card.gender} · ` : ""}
                {card.city}
                {showMiles ? ` · ${card.distanceMiles} mi` : ""}
              </p>
            </div>
          </div>
          <button className="icon-btn" onClick={() => setMenu(true)} aria-label="Safety">•••</button>
        </div>
        <div className="card-bottom">
          <div className="browse-actions">
            <button className="round" onClick={() => browse(-1)} aria-label="Previous">‹</button>
            <button className="round" onClick={() => browse(1)} aria-label="Next">›</button>
          </div>
          <form
            className={`composer ${glow ? "glow" : ""}`}
            onSubmit={(event) => {
              event.preventDefault();
              if (!draft.trim()) return;
              const text = draft.trim();
              setDraft("");
              void onMessage(card.id, text, glow).catch((err: Error) => onToast(err.message));
            }}
          >
            <input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Say something..."
              maxLength={500}
            />
            <button
              type="button"
              className={`glow-toggle ${glow ? "on" : ""}`}
              aria-pressed={glow}
              onClick={() => setGlow((current) => !current)}
            >
              Glow
            </button>
            <button type="submit" aria-label="Send">➤</button>
          </form>
        </div>
      </article>
      {menu ? (
        <SafetySheet
          name={card.displayName}
          reporting={report}
          onClose={() => { setMenu(false); setReport(false); }}
          onMute={() => onSafety(card.id, "mute")}
          onBlock={() => onSafety(card.id, "block")}
          onReport={() => setReport(true)}
          onSubmitReport={(reason) => onSafety(card.id, "report", { reason })}
        />
      ) : null}
    </div>
  );
}

function ChatsView({
  viewer,
  chats,
  requests,
  inboxTab,
  activeChat,
  activeRequest,
  onInboxTab,
  onOpenChat,
  onOpenRequest,
  onBack,
  onAccept,
  onDecline,
  onSafety,
}: {
  viewer: Profile;
  chats: ChatPreview[];
  requests: ChatRequest[];
  inboxTab: InboxTab;
  activeChat: string | null;
  activeRequest: string | null;
  onInboxTab: (tab: InboxTab) => void;
  onOpenChat: (id: string) => void;
  onOpenRequest: (id: string) => void;
  onBack: () => void;
  onAccept: (conversationId: string) => Promise<void>;
  onDecline: (conversationId: string) => Promise<void>;
  onSafety: (targetId: string, action: string, extra?: Record<string, unknown>) => Promise<void>;
}) {
  if (activeChat) {
    return <ThreadView conversationId={activeChat} onBack={onBack} onSafety={onSafety} />;
  }
  const request = requests.find((item) => item.id === activeRequest) ?? null;
  if (request) {
    return (
      <RequestDetail
        viewer={viewer}
        request={request}
        onBack={onBack}
        onAccept={() => onAccept(request.id)}
        onDecline={() => onDecline(request.id)}
        onSafety={onSafety}
      />
    );
  }

  return (
    <div className="panel">
      <h1>Chats</h1>
      <p className="muted">Accepted chats stay here. New hellos wait in Requests until you check their pic.</p>
      <div className="inbox-tabs">
        <button className={`inbox-tab ${inboxTab === "chats" ? "on" : ""}`} onClick={() => onInboxTab("chats")}>
          Chats
        </button>
        <button className={`inbox-tab ${inboxTab === "requests" ? "on" : ""}`} onClick={() => onInboxTab("requests")}>
          Requests
          {requests.length > 0 ? <span className="unread">{requests.length}</span> : null}
        </button>
      </div>
      {inboxTab === "requests" ? (
        <>
          {requests.length === 0 ? <p className="muted">No incoming requests right now.</p> : null}
          {requests.map((item) => (
            <button className={`chat-row ${item.glow ? "glow" : ""}`} key={item.id} onClick={() => onOpenRequest(item.id)}>
              <img src={photoSrc(item.other.photo)} alt="" />
              <div>
                <strong>
                  {item.other.displayName}, {item.other.age}
                  {item.other.photoVerified ? <span className="verified-badge">Verified</span> : null}
                </strong>
                <span>
                  {item.other.gender ? `${item.other.gender} · ` : ""}
                  {item.glow ? "Glow · " : ""}
                  {item.openingMessage}
                </span>
              </div>
              <span className="unread">1</span>
            </button>
          ))}
        </>
      ) : (
        <>
          {chats.length === 0 ? <p className="muted">No chats yet. Send a hello from a card, or accept a request.</p> : null}
          {chats.map((chat) => (
            <button className={`chat-row ${chat.glow ? "glow" : ""}`} key={chat.id} onClick={() => onOpenChat(chat.id)}>
              <img src={photoSrc(chat.other.photo)} alt="" />
              <div>
                <strong>{chat.other.displayName}, {chat.other.age}</strong>
                <span>
                  {chat.requestSent ? "Request sent · " : chat.muted ? "Muted · " : ""}
                  {chat.lastMessage || "Say something..."}
                </span>
              </div>
              {chat.unread > 0 ? <span className="unread">{chat.unread}</span> : <span />}
            </button>
          ))}
        </>
      )}
    </div>
  );
}

function RequestDetail({
  viewer,
  request,
  onBack,
  onAccept,
  onDecline,
  onSafety,
}: {
  viewer: Profile;
  request: ChatRequest;
  onBack: () => void;
  onAccept: () => Promise<void>;
  onDecline: () => Promise<void>;
  onSafety: (targetId: string, action: string, extra?: Record<string, unknown>) => Promise<void>;
}) {
  const [menu, setMenu] = useState(false);
  const [report, setReport] = useState(false);
  const [busy, setBusy] = useState(false);
  const shared = request.other.interests.filter((interest) => viewer.interests.includes(interest));
  const otherInterests = request.other.interests.filter((interest) => !shared.includes(interest));

  async function run(action: () => Promise<void>) {
    setBusy(true);
    try {
      await action();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="request-detail">
      <div className="thread-head">
        <button className="icon-btn" onClick={onBack} aria-label="Back">←</button>
        <strong>Request</strong>
        <button className="icon-btn" onClick={() => setMenu(true)} aria-label="Safety">•••</button>
      </div>
      <img className={`request-photo ${request.glow ? "glow" : ""}`} src={photoSrc(request.other.photo)} alt={`${request.other.displayName}, ${request.other.age}`} />
      <div className="request-body">
        <div className="who">
          <h2>{request.other.displayName}</h2>
          <span>{request.other.age}</span>
          {request.other.photoVerified ? <span className="verified-badge">Verified</span> : null}
        </div>
        <p className="meta-line">
          {request.other.gender ? `${request.other.gender} · ` : ""}
          {request.other.city}
        </p>
        {request.glow ? <p className="shared-label">Slime Glow request</p> : null}
        {shared.length ? <p className="shared-label">{shared.length} shared interest{shared.length === 1 ? "" : "s"}</p> : null}
        <div className="badges">
          {shared.map((interest) => (
            <span className="badge shared" key={interest}>{interest}</span>
          ))}
          {otherInterests.map((interest) => (
            <span className="badge tag" key={interest}>{interest}</span>
          ))}
        </div>
        <p className="bio">{request.other.bio}</p>
        <div className="opening">
          <span>Opening message</span>
          <p>{request.openingMessage}</p>
        </div>
        <div className="request-actions">
          <button className="primary" disabled={busy} onClick={() => void run(onAccept)}>Accept</button>
          <button className="ghost" disabled={busy} onClick={() => void run(onDecline)}>Decline</button>
        </div>
      </div>
      {menu ? (
        <SafetySheet
          name={request.other.displayName}
          reporting={report}
          onClose={() => { setMenu(false); setReport(false); }}
          onMute={() => onSafety(request.other.id, "mute")}
          onBlock={() => onSafety(request.other.id, "block")}
          onReport={() => setReport(true)}
          onSubmitReport={(reason) => onSafety(request.other.id, "report", { reason })}
        />
      ) : null}
    </div>
  );
}

function ThreadView({
  conversationId,
  onBack,
  onSafety,
}: {
  conversationId: string;
  onBack: () => void;
  onSafety: (targetId: string, action: string, extra?: Record<string, unknown>) => Promise<void>;
}) {
  const [other, setOther] = useState<Profile | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [muted, setMuted] = useState(false);
  const [draft, setDraft] = useState("");
  const [menu, setMenu] = useState(false);
  const [report, setReport] = useState(false);
  const [pending, setPending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    const data = await api<{ other: Profile; messages: ChatMessage[]; muted: boolean }>(
      `/api/messages?conversationId=${encodeURIComponent(conversationId)}`,
    );
    setOther(data.other);
    setMessages(data.messages);
    setMuted(data.muted);
  }, [conversationId]);

  useEffect(() => {
    load().catch(() => undefined);
    const timer = window.setInterval(() => load().catch(() => undefined), 2200);
    return () => window.clearInterval(timer);
  }, [load]);

  useEffect(() => {
    api<{ chats: ChatPreview[] }>("/api/chats")
      .then((data) => setPending(Boolean(data.chats.find((chat) => chat.id === conversationId)?.requestSent)))
      .catch(() => undefined);
  }, [conversationId, messages.length]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  return (
    <div className="thread">
      <div className="thread-head">
        <button className="icon-btn" onClick={onBack} aria-label="Back">←</button>
        {other ? <img src={photoSrc(other.photo)} alt="" /> : null}
        <div style={{ flex: 1 }}>
          <strong>{other ? `${other.displayName}, ${other.age}` : "Chat"}</strong>
          <div className="muted" style={{ fontSize: 12 }}>
            {pending ? "Request sent" : muted ? "Muted" : other?.city}
          </div>
        </div>
        <button className="icon-btn" onClick={() => setMenu(true)} aria-label="Safety">•••</button>
      </div>
      <div className="messages">
        {pending ? <p className="muted">Chat request sent. You can keep browsing while they decide.</p> : null}
        {messages.map((message) => (
          <div key={message.id} className={`bubble ${message.mine ? "mine" : "theirs"}`}>{message.body}</div>
        ))}
        <div ref={endRef} />
      </div>
      <form
        className="chat-input"
        onSubmit={(event) => {
          event.preventDefault();
          if (!other || !draft.trim()) return;
          const text = draft.trim();
          setDraft("");
          void api("/api/messages", {
            method: "POST",
            body: JSON.stringify({ targetId: other.id, body: text }),
          }).then(() => load());
        }}
      >
        <input value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Say something..." maxLength={500} />
        <button type="submit" aria-label="Send">➤</button>
      </form>
      {menu && other ? (
        <SafetySheet
          name={other.displayName}
          reporting={report}
          muted={muted}
          onClose={() => { setMenu(false); setReport(false); }}
          onMute={() => onSafety(other.id, muted ? "unmute" : "mute").then(() => load())}
          onBlock={() => onSafety(other.id, "block")}
          onReport={() => setReport(true)}
          onSubmitReport={(reason) => onSafety(other.id, "report", { reason })}
        />
      ) : null}
    </div>
  );
}

function ProfileView({
  profile,
  slime,
  onOpenSlime,
  onSignOut,
  onSaved,
}: {
  profile: Profile;
  slime: SlimeState | null;
  onOpenSlime: () => void;
  onSignOut: () => void;
  onSaved: (profile: Profile) => void;
}) {
  const [form, setForm] = useState(profile);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => setForm(profile), [profile]);

  const range = cohortRange(profile.age);
  const teenLocked = profile.age < 18;
  const ages = range ? Array.from({ length: range.max - range.min + 1 }, (_, index) => range.min + index) : [];

  async function save() {
    setSaving(true);
    setError("");
    try {
      const data = await api<{ profile: Profile }>("/api/me", {
        method: "PATCH",
        body: JSON.stringify(form),
      });
      onSaved(data.profile);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save");
    } finally {
      setSaving(false);
    }
  }

  function toggleInterest(list: "interests" | "prefInterests", value: string) {
    setForm((current) => {
      const has = current[list].includes(value);
      const next = has ? current[list].filter((item) => item !== value) : [...current[list], value].slice(0, 6);
      return { ...current, [list]: next };
    });
  }

  async function onPhoto(file: File | undefined) {
    if (!file) return;
    const photo = await fileToPhoto(file);
    setForm((current) => ({ ...current, photo }));
  }

  return (
    <div className="panel">
      <h1>Profile</h1>
      <p className="muted">Find friends nearby by age, distance, and shared interests.</p>
      <div className="profile-slime-row">
        <SlimePill balance={slime?.balance ?? profile.slimeBalance} onClick={onOpenSlime} />
        {profile.boosted ? <span className="boost-badge">Boost on</span> : null}
      </div>
      <div className="locked-range">{cohortLabel(profile.age)}</div>
      {teenLocked ? null : <p className="muted">Adult filters stay at 18 and up.</p>}
      <div className="filter-card">
        <strong>Friend filters</strong>
        <div className="muted">Show ages {form.prefMinAge}–{form.prefMaxAge} · within {form.prefMaxDistance} mi</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 8 }}>
          <select
            className="field"
            value={form.prefMinAge}
            disabled={teenLocked}
            onChange={(event) => setForm({ ...form, prefMinAge: Number(event.target.value) })}
          >
            {ages.map((age) => <option key={age} value={age}>Min {age}</option>)}
          </select>
          <select
            className="field"
            value={form.prefMaxAge}
            disabled={teenLocked}
            onChange={(event) => setForm({ ...form, prefMaxAge: Number(event.target.value) })}
          >
            {ages.map((age) => <option key={age} value={age}>Max {age}</option>)}
          </select>
        </div>
        <input
          className="field"
          style={{ marginTop: 8 }}
          type="range"
          min={1}
          max={50}
          value={form.prefMaxDistance}
          onChange={(event) => setForm({ ...form, prefMaxDistance: Number(event.target.value) })}
        />
        <button
          className={`miles-toggle ${form.showMilesOnCards ? "on" : ""}`}
          type="button"
          aria-pressed={form.showMilesOnCards}
          onClick={() => setForm({ ...form, showMilesOnCards: !form.showMilesOnCards })}
        >
          Show miles on swipe cards
          <span>{form.showMilesOnCards ? "On" : "Off"}</span>
        </button>
        <div className="muted" style={{ marginTop: 8 }}>Interest filter</div>
        <div className="chips">
          {INTERESTS.map((interest) => (
            <button key={interest} className={form.prefInterests.includes(interest) ? "on" : ""} onClick={() => toggleInterest("prefInterests", interest)} type="button">
              {interest}
            </button>
          ))}
        </div>
      </div>
      <div className="form-grid">
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <img className="photo-edit" src={photoSrc(form.photo)} alt="" />
          <label className="ghost" style={{ display: "inline-block" }}>
            Change photo
            <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(event) => void onPhoto(event.target.files?.[0])} />
          </label>
        </div>
        <input className="field" value={form.displayName} onChange={(event) => setForm({ ...form, displayName: event.target.value })} placeholder="Display name" />
        <select className="field" value={form.age} onChange={(event) => setForm({ ...form, age: Number(event.target.value) })}>
          {ages.map((age) => <option key={age} value={age}>{age}</option>)}
        </select>
        <CityField
          city={form.city}
          shareLocation={form.shareLocation}
          onCity={(place) => setForm({ ...form, city: place.city, lat: place.lat || form.lat, lng: place.lng || form.lng })}
          onShare={(value) => setForm({ ...form, shareLocation: value })}
        />
        <select className="field" value={form.gender} onChange={(event) => setForm({ ...form, gender: event.target.value })}>
          <option value="">Gender</option>
          {GENDER_OPTIONS.filter((option) => option !== "Custom").map((option) => (
            <option key={option} value={option}>{option}</option>
          ))}
          {form.gender && !["Female", "Male", "Non-binary"].includes(form.gender) ? (
            <option value={form.gender}>{form.gender}</option>
          ) : null}
        </select>
        {!["Female", "Male", "Non-binary", ""].includes(form.gender) || form.gender === "Custom" ? (
          <input className="field" value={form.gender === "Custom" ? "" : form.gender} onChange={(event) => setForm({ ...form, gender: event.target.value })} placeholder="Custom gender" />
        ) : (
          <button className="ghost" type="button" onClick={() => setForm({ ...form, gender: "Custom" })}>Custom gender</button>
        )}
        {form.photoVerified ? <span className="verified-badge">Verified</span> : null}
        <input className="field" value={form.vibe} onChange={(event) => setForm({ ...form, vibe: event.target.value })} placeholder="Vibe" />
        <textarea className="field" value={form.bio} onChange={(event) => setForm({ ...form, bio: event.target.value })} placeholder="Short bio" />
        <div>
          <div className="muted">Interests</div>
          <div className="chips">
            {INTERESTS.map((interest) => (
              <button key={interest} className={form.interests.includes(interest) ? "on" : ""} onClick={() => toggleInterest("interests", interest)} type="button">
                {interest}
              </button>
            ))}
          </div>
        </div>
        {error ? <p className="error">{error}</p> : null}
        <button className="primary" onClick={() => void save()} disabled={saving}>{saving ? "Saving…" : "Save"}</button>
        <button className="ghost" type="button" onClick={onSignOut}>Sign out</button>
      </div>
    </div>
  );
}

function SafetySheet({
  name,
  reporting,
  muted,
  onClose,
  onMute,
  onBlock,
  onReport,
  onSubmitReport,
}: {
  name: string;
  reporting: boolean;
  muted?: boolean;
  onClose: () => void;
  onMute: () => void;
  onBlock: () => void;
  onReport: () => void;
  onSubmitReport: (reason: string) => void;
}) {
  return (
    <div className="sheet" onClick={onClose}>
      <div className="sheet-card" onClick={(event) => event.stopPropagation()}>
        <strong>{name}</strong>
        {reporting ? (
          <>
            {["Spam", "Harassment", "Fake profile", "Underage concern", "Other"].map((reason) => (
              <button key={reason} className="ghost" onClick={() => onSubmitReport(reason)}>{reason}</button>
            ))}
          </>
        ) : (
          <>
            <button className="ghost" onClick={onMute}>{muted ? "Unmute" : "Mute"}</button>
            <button className="ghost" onClick={onBlock}>Block</button>
            <button className="danger" onClick={onReport}>Report</button>
          </>
        )}
        <button className="ghost" onClick={onClose}>Cancel</button>
      </div>
    </div>
  );
}
