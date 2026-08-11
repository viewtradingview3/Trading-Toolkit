import { useEffect, useState } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import { useLocation } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { db } from "../firebase";

const names: Record<string, string> = {
  "/": "Dashboard",
  "/journal": "Trading Journal",
  "/risk": "Risk Calculator",
  "/lotsize": "Lot Size Calculator",
  "/statistics": "Statistics & Analytics",
  "/strategies": "Strategy Lab",
  "/plan": "Trading Plan",
  "/goals": "Goals / Prop Firm Tracker",
  "/profile": "My Profile",
  "/settings": "Settings & Backup",
};

type MiniProfile = { displayName?: string; photoDataUrl?: string };

export default function Topbar() {
  const location = useLocation();
  const { user } = useAuth();
  const [profile, setProfile] = useState<MiniProfile>({});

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

  return (
    <header className="topbar">
      <div><span className="crumb">Trading Toolkit /</span><strong>{names[location.pathname] || "Workspace"}</strong></div>
      <div className="topbar-right">
        <div className="search-pill">⌕ <span>Search tools</span><kbd>Ctrl K</kbd></div>
        <div className="top-user">
          <span className="status-dot"/>
          {profile.photoDataUrl && <img className="top-user-photo" src={profile.photoDataUrl} alt="Profile" />}
          <span>{profile.displayName?.trim() || user?.displayName || user?.email}</span>
        </div>
      </div>
    </header>
  );
}
