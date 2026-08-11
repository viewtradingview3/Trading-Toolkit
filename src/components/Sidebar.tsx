import { useEffect, useMemo, useState } from "react";
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  Timestamp,
} from "firebase/firestore";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { db } from "../firebase";
import { useUi } from "../ui/UiContext";

const items = [
  ["/", "▦", "Dashboard"],
  ["/journal", "▤", "Trading Journal"],
  ["/risk", "%", "Risk Calculator"],
  ["/lotsize", "◫", "Lot Size"],
  ["/statistics", "⌁", "Statistics"],
  ["/strategies", "◆", "Strategy Lab"],
  ["/plan", "✓", "Trading Plan"],
  ["/goals", "◎", "Goals / Prop Firm"],
  ["/community", "◉", "Community"],
  ["/profile", "●", "My Profile"],
  ["/settings", "⚙", "Settings"],
];

type MiniProfile = { displayName?: string; photoDataUrl?: string };
type SidebarMessage = { uid?: string; createdAt?: Timestamp | null };

export default function Sidebar() {
  const { user, logout } = useAuth();
  const { sidebarCollapsed, toggleSidebarCollapsed } = useUi();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [profile, setProfile] = useState<MiniProfile>({});
  const [unreadCommunity, setUnreadCommunity] = useState(0);

  useEffect(() => setOpen(false), [location.pathname]);

  useEffect(() => {
    if (!user) {
      setProfile({});
      return;
    }
    return onSnapshot(
      doc(db, "users", user.uid, "profile", "account"),
      (snapshot) => setProfile((snapshot.data() as MiniProfile | undefined) || {}),
      () => setProfile({})
    );
  }, [user]);

  useEffect(() => {
    if (!user) {
      setUnreadCommunity(0);
      return;
    }

    const messageQuery = query(
      collection(db, "community", "main", "messages"),
      orderBy("createdAt", "desc"),
      limit(50)
    );

    return onSnapshot(
      messageQuery,
      (snapshot) => {
        if (location.pathname === "/community") {
          localStorage.setItem("trading-toolkit:community-last-seen", String(Date.now()));
          setUnreadCommunity(0);
          return;
        }

        const lastSeen = Number(localStorage.getItem("trading-toolkit:community-last-seen") || 0);
        const unread = snapshot.docs.reduce((count, entry) => {
          const data = entry.data() as SidebarMessage;
          const created = data.createdAt?.toMillis?.() || 0;
          return data.uid !== user.uid && created > lastSeen ? count + 1 : count;
        }, 0);
        setUnreadCommunity(unread);
      },
      () => setUnreadCommunity(0)
    );
  }, [location.pathname, user]);

  const displayName = profile.displayName?.trim() || user?.displayName?.trim() || "Logged in";
  const initials = useMemo(() => {
    const source = displayName !== "Logged in" ? displayName : user?.email || "U";
    return source.split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "U";
  }, [displayName, user?.email]);

  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  return (
    <>
      <div className="mobile-topbar">
        <button className="icon-btn mobile-menu-button" onClick={() => setOpen(true)} aria-label="Open quick menu" title="Menu">
          ⋮{unreadCommunity > 0 && <span className="mobile-unread-dot" />}
        </button>
        <div className="mobile-title"><img src="/icon-192.png" alt=""/><span>Trading Toolkit</span></div>
        <span className="mobile-dot" />
      </div>

      {open && <button className="nav-overlay" onClick={() => setOpen(false)} aria-label="Close menu" />}

      <aside className={`sidebar ${open ? "sidebar-open" : ""} ${sidebarCollapsed ? "sidebar-collapsed" : ""}`}>
        <div className="brand">
          <img src="/icon-192.png" alt="Trading Toolkit" />
          <div className="sidebar-text"><strong>Trading Toolkit</strong><span>PRO WORKSPACE</span></div>
          <button
            type="button"
            className="sidebar-collapse-btn"
            onClick={toggleSidebarCollapsed}
            aria-label={sidebarCollapsed ? "Expand menu" : "Collapse menu"}
            title={sidebarCollapsed ? "Expand menu" : "Collapse menu"}
          >
            {sidebarCollapsed ? "▶" : "◀"}
          </button>
        </div>

        <div className="sidebar-section-label sidebar-text">Workspace</div>
        <nav className="nav-list">
          {items.map(([path, icon, label]) => (
            <NavLink
              key={path}
              to={path}
              end={path === "/"}
              title={sidebarCollapsed ? label : undefined}
              className={({isActive}) => `nav-link ${isActive ? "active" : ""}`}
            >
              <span className="nav-icon">{icon}</span>
              <span className="sidebar-text nav-label-text">{label}</span>
              {path === "/community" && unreadCommunity > 0 && (
                <span className="nav-unread-badge" aria-label={`${unreadCommunity} unread Community messages`}>
                  {unreadCommunity > 99 ? "99+" : unreadCommunity}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <NavLink to="/profile" className="user-mini profile-mini-link" title={sidebarCollapsed ? displayName : undefined}>
            {profile.photoDataUrl ? <img className="avatar avatar-photo" src={profile.photoDataUrl} alt="Profile" /> : <div className="avatar">{initials}</div>}
            <div className="sidebar-text"><strong>{displayName}</strong><span>{user?.email}</span></div>
          </NavLink>
          <button className="logout-btn" onClick={handleLogout} title={sidebarCollapsed ? "Logout" : undefined}>
            <span>↪</span><span className="sidebar-text"> Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}
