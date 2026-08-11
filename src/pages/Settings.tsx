import { ChangeEvent, useRef } from "react";
import { useAuth } from "../auth/AuthContext";
import { useTradeStore } from "../hooks/useTradeStore";
import { downloadFile, normalizeTrade } from "../utils/trades";
import { useUi } from "../ui/UiContext";

export default function Settings() {
  const { user } = useAuth();
  const { trades, storageMode, replaceAll } = useTradeStore();
  const ref = useRef<HTMLInputElement>(null);
  const { themeMode, setThemeMode, resolvedTheme } = useUi();

  function backup(){ downloadFile(`trading-toolkit-backup-${new Date().toISOString().slice(0,10)}.json`, JSON.stringify({version:2, exportedAt:new Date().toISOString(), trades},null,2), "application/json"); }
  async function restore(event: ChangeEvent<HTMLInputElement>){ const file=event.target.files?.[0]; if(!file)return; try { const raw=JSON.parse(await file.text()); const list=Array.isArray(raw)?raw:raw.trades; if(!Array.isArray(list))throw new Error(); const normalized=list.map(normalizeTrade); if(window.confirm(`Restore ${normalized.length} trades from backup?`)){ await replaceAll(normalized); alert("Backup restored."); } } catch { alert("Invalid backup file."); } event.target.value=""; }
  function clearLocal(){ if(!user)return; if(!window.confirm("Clear local backup for this account? Cloud data will not be deleted."))return; localStorage.removeItem(`trading-toolkit:${user.uid}:trades`); alert("Local backup cleared. Refresh the app to load cloud data again."); }

  return <div className="page">
    <div className="page-heading"><div><span className="eyebrow">ACCOUNT • DATA • APP</span><h1>Settings & Backup</h1><p>Manage account information, cloud status, backups and installable app settings.</p></div></div>
    <div className="settings-grid">
      <section className="panel"><div className="panel-head"><div><span className="eyebrow">ACCOUNT</span><h2>User Profile</h2></div></div><div className="settings-list"><div><span>Email</span><strong>{user?.email}</strong></div><div><span>User ID</span><strong className="mono">{user?.uid}</strong></div><div><span>Authentication</span><strong className="good-text">Firebase Secure Login</strong></div></div></section>
      <section className="panel"><div className="panel-head"><div><span className="eyebrow">SYNC STATUS</span><h2>Journal Storage</h2></div></div><div className={`storage-card ${storageMode}`}><span className="storage-icon">{storageMode==="cloud"?"☁":"▣"}</span><div><strong>{storageMode === "cloud" ? "Cloud Sync Active" : "Local Backup Mode"}</strong><p>{storageMode === "cloud" ? "Trades sync between devices using your Firebase user account." : "The app is fully usable, but trades are currently saved in this browser only."}</p></div></div><div className="info-box">If Cloud Sync shows Local Backup Mode, publish the included <strong>firestore.rules</strong> in Firebase Console → Firestore → Rules.</div></section>

      <section className="panel"><div className="panel-head"><div><span className="eyebrow">APPEARANCE</span><h2>Theme</h2></div></div><p className="left-copy">Choose how Trading Toolkit looks on this device. Your preference is saved automatically.</p><div className="theme-options"><button type="button" className={`theme-option ${themeMode === "light" ? "active" : ""}`} onClick={()=>setThemeMode("light")}><span className="theme-preview light-preview">☀</span><strong>Light</strong><small>Professional light workspace</small></button><button type="button" className={`theme-option ${themeMode === "dark" ? "active" : ""}`} onClick={()=>setThemeMode("dark")}><span className="theme-preview dark-preview">☾</span><strong>Dark</strong><small>Low-light trading workspace</small></button><button type="button" className={`theme-option ${themeMode === "system" ? "active" : ""}`} onClick={()=>setThemeMode("system")}><span className="theme-preview system-preview">◐</span><strong>System</strong><small>Follow your device setting</small></button></div><div className="info-box">Current appearance: <strong>{resolvedTheme === "dark" ? "Dark Mode" : "Light Mode"}</strong></div></section>
      <section className="panel"><div className="panel-head"><div><span className="eyebrow">BACKUP</span><h2>Import / Export</h2></div></div><p className="left-copy">Keep an extra JSON backup before major changes or deployments.</p><div className="stack-actions"><button className="btn primary" onClick={backup}>Download Full Backup</button><input ref={ref} hidden type="file" accept="application/json" onChange={restore}/><button className="btn secondary" onClick={()=>ref.current?.click()}>Restore Backup</button><button className="btn danger-outline" onClick={clearLocal}>Clear Local Backup</button></div></section>
      <section className="panel"><div className="panel-head"><div><span className="eyebrow">PWA / MOBILE</span><h2>Install Trading Toolkit</h2></div></div><ol className="install-steps"><li>Open the deployed website in Chrome on Android.</li><li>Use Chrome menu → <strong>Install app</strong> / <strong>Add to Home screen</strong>.</li><li>The included icon and standalone mode will be used automatically.</li></ol><div className="app-preview"><img src="/icon-192.png" alt="App icon"/><div><strong>Trading Toolkit Pro</strong><span>Version 2.0 • Responsive PWA</span></div></div></section>
    </div>
  </div>;
}
