import { ChangeEvent, useEffect, useMemo, useState } from "react";
import { doc, onSnapshot, setDoc } from "firebase/firestore";
import { sendPasswordResetEmail, updateProfile, verifyBeforeUpdateEmail } from "firebase/auth";
import { useAuth } from "../auth/AuthContext";
import { auth, db } from "../firebase";

type UserProfile = {
  displayName: string;
  photoDataUrl: string;
  broker: string;
  propFirm: string;
  accountLabel: string;
  currency: string;
  timezone: string;
  country: string;
  bio: string;
};

const emptyProfile: UserProfile = {
  displayName: "",
  photoDataUrl: "",
  broker: "",
  propFirm: "",
  accountLabel: "",
  currency: "USD",
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
  country: "",
  bio: "",
};

function resizeAvatar(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image."));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error("Invalid image."));
      image.onload = () => {
        const size = 320;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const context = canvas.getContext("2d");
        if (!context) return reject(new Error("Image processing is not supported."));

        const scale = Math.max(size / image.width, size / image.height);
        const width = image.width * scale;
        const height = image.height * scale;
        const x = (size - width) / 2;
        const y = (size - height) / 2;

        context.fillStyle = "#111318";
        context.fillRect(0, 0, size, size);
        context.drawImage(image, x, y, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.78));
      };
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export default function Profile() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<UserProfile>(emptyProfile);
  const [newEmail, setNewEmail] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"ok" | "error">("ok");

  useEffect(() => {
    if (!user) return;
    setNewEmail(user.email || "");
    const profileRef = doc(db, "users", user.uid, "profile", "account");
    return onSnapshot(
      profileRef,
      (snapshot) => {
        const data = snapshot.data() as Partial<UserProfile> | undefined;
        setProfile({
          ...emptyProfile,
          displayName: user.displayName || "",
          ...data,
        });
      },
      () => {
        setProfile((current) => ({ ...current, displayName: user.displayName || current.displayName }));
      }
    );
  }, [user]);

  const initials = useMemo(() => {
    const source = profile.displayName.trim() || user?.email || "U";
    return source
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "U";
  }, [profile.displayName, user?.email]);

  function updateField<K extends keyof UserProfile>(field: K, value: UserProfile[K]) {
    setProfile((current) => ({ ...current, [field]: value }));
  }

  async function handlePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setMessageType("error");
      setMessage("Please select an image file.");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setMessageType("error");
      setMessage("Profile photo must be smaller than 8 MB.");
      return;
    }
    try {
      const dataUrl = await resizeAvatar(file);
      updateField("photoDataUrl", dataUrl);
      setMessage("");
    } catch (error: any) {
      setMessageType("error");
      setMessage(error?.message || "Could not process profile photo.");
    }
    event.target.value = "";
  }

  async function saveProfile() {
    if (!user) return;
    const name = profile.displayName.trim();
    if (!name) {
      setMessageType("error");
      setMessage("Please enter your name.");
      return;
    }

    setSaving(true);
    setMessage("");
    try {
      await setDoc(
        doc(db, "users", user.uid, "profile", "account"),
        {
          ...profile,
          displayName: name,
          email: user.email || "",
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
      await updateProfile(user, { displayName: name });
      await user.reload();
      setMessageType("ok");
      setMessage("Profile updated successfully.");
    } catch (error: any) {
      setMessageType("error");
      setMessage(error?.message || "Profile could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  async function requestEmailChange() {
    if (!user) return;
    const email = newEmail.trim();
    if (!email || email === user.email) {
      setMessageType("error");
      setMessage("Enter a new email address first.");
      return;
    }
    setSaving(true);
    setMessage("");
    try {
      await verifyBeforeUpdateEmail(user, email);
      setMessageType("ok");
      setMessage("Verification email sent to the new address. Open it to complete the email change.");
    } catch (error: any) {
      setMessageType("error");
      setMessage(
        String(error?.code || "").includes("requires-recent-login")
          ? "For security, logout and login again, then retry the email change."
          : error?.message || "Email change request failed."
      );
    } finally {
      setSaving(false);
    }
  }

  async function sendPasswordReset() {
    if (!user?.email) return;
    setSaving(true);
    setMessage("");
    try {
      await sendPasswordResetEmail(auth, user.email);
      setMessageType("ok");
      setMessage("Password reset email sent.");
    } catch (error: any) {
      setMessageType("error");
      setMessage(error?.message || "Password reset email could not be sent.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">ACCOUNT • IDENTITY • PREFERENCES</span>
          <h1>My Profile</h1>
          <p>Manage your trader identity, account details, profile photo and security settings.</p>
        </div>
      </div>

      {message && <div className={`profile-message ${messageType}`}>{message}</div>}

      <div className="profile-layout">
        <section className="panel profile-card">
          <div className="profile-avatar-wrap">
            {profile.photoDataUrl ? (
              <img className="profile-avatar" src={profile.photoDataUrl} alt="Profile" />
            ) : (
              <div className="profile-avatar profile-avatar-fallback">{initials}</div>
            )}
          </div>
          <h2>{profile.displayName || "Trader Profile"}</h2>
          <p>{user?.email}</p>
          <label className="btn secondary profile-photo-button">
            Change Photo
            <input hidden type="file" accept="image/*" onChange={handlePhoto} />
          </label>
          {profile.photoDataUrl && (
            <button className="text-btn danger-text" onClick={() => updateField("photoDataUrl", "")}>Remove photo</button>
          )}
          <div className="profile-mini-list">
            <div><span>Account</span><strong>{profile.accountLabel || "Not set"}</strong></div>
            <div><span>Broker</span><strong>{profile.broker || "Not set"}</strong></div>
            <div><span>Prop Firm</span><strong>{profile.propFirm || "Not set"}</strong></div>
          </div>
        </section>

        <section className="panel">
          <div className="panel-head"><div><span className="eyebrow">PERSONAL PROFILE</span><h2>Trader Information</h2></div></div>
          <div className="profile-form-grid">
            <label>Full Name<input value={profile.displayName} onChange={(e) => updateField("displayName", e.target.value)} placeholder="Your name" /></label>
            <label>Trading Account Name<input value={profile.accountLabel} onChange={(e) => updateField("accountLabel", e.target.value)} placeholder="e.g. Main Challenge" /></label>
            <label>Broker<input value={profile.broker} onChange={(e) => updateField("broker", e.target.value)} placeholder="e.g. IC Markets" /></label>
            <label>Prop Firm<input value={profile.propFirm} onChange={(e) => updateField("propFirm", e.target.value)} placeholder="e.g. Funding Pips" /></label>
            <label>Currency<select value={profile.currency} onChange={(e) => updateField("currency", e.target.value)}><option>USD</option><option>EUR</option><option>GBP</option><option>AED</option><option>PKR</option><option>SAR</option></select></label>
            <label>Timezone<input value={profile.timezone} onChange={(e) => updateField("timezone", e.target.value)} placeholder="Asia/Karachi" /></label>
            <label>Country<input value={profile.country} onChange={(e) => updateField("country", e.target.value)} placeholder="Country" /></label>
            <label className="profile-wide">Trader Bio<textarea rows={4} value={profile.bio} onChange={(e) => updateField("bio", e.target.value)} placeholder="Trading style, goals or short profile note..." /></label>
          </div>
          <div className="profile-actions"><button className="btn primary" disabled={saving} onClick={saveProfile}>{saving ? "Saving..." : "Save Profile"}</button></div>
        </section>
      </div>

      <div className="settings-grid profile-security-grid">
        <section className="panel">
          <div className="panel-head"><div><span className="eyebrow">EMAIL</span><h2>Change Email</h2></div></div>
          <p className="left-copy">Your current login email is <strong>{user?.email}</strong>. A verification link will be sent before changing it.</p>
          <label className="profile-single-field">New Email<input type="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} placeholder="new@email.com" /></label>
          <button className="btn secondary" disabled={saving} onClick={requestEmailChange}>Send Verification</button>
        </section>

        <section className="panel">
          <div className="panel-head"><div><span className="eyebrow">SECURITY</span><h2>Password</h2></div></div>
          <p className="left-copy">Send a secure Firebase password-reset link to your current email address.</p>
          <button className="btn dark" disabled={saving} onClick={sendPasswordReset}>Send Password Reset Email</button>
        </section>
      </div>
    </div>
  );
}
