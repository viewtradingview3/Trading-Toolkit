import {
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import { ReactNode, createContext, useContext, useEffect, useState } from "react";
import { auth } from "../firebase";

type AuthContextType = {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function gmailOnly(email: string) {
  return /^[a-zA-Z0-9._%+-]+@gmail\.com$/i.test(email.trim());
}

function authError(code: string, message: string) {
  const error = new Error(message) as Error & { code?: string };
  error.code = code;
  return error;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    return onAuthStateChanged(auth, (nextUser) => {
      // Only verified Gmail accounts are allowed into the workspace.
      if (
        nextUser &&
        nextUser.emailVerified &&
        gmailOnly(nextUser.email || "")
      ) {
        setUser(nextUser);
      } else {
        setUser(null);
      }
      setLoading(false);
    });
  }, []);

  async function login(email: string, password: string) {
    const cleanEmail = email.trim().toLowerCase();
    if (!gmailOnly(cleanEmail)) {
      throw authError("auth/gmail-required", "A valid Gmail address is required.");
    }

    const credential = await signInWithEmailAndPassword(auth, cleanEmail, password);

    if (!credential.user.emailVerified) {
      try {
        await sendEmailVerification(credential.user);
      } catch {
        // If Firebase rate-limits repeat verification emails, still block access.
      }
      await signOut(auth);
      throw authError(
        "auth/email-not-verified",
        "Your Gmail address is not verified. A verification email has been sent."
      );
    }
  }

  async function register(email: string, password: string) {
    const cleanEmail = email.trim().toLowerCase();
    if (!gmailOnly(cleanEmail)) {
      throw authError("auth/gmail-required", "Please use a valid Gmail address ending in @gmail.com.");
    }

    const credential = await createUserWithEmailAndPassword(auth, cleanEmail, password);
    await sendEmailVerification(credential.user);
    await signOut(auth);
  }

  async function logout() {
    await signOut(auth);
  }

  async function resetPassword(email: string) {
    const cleanEmail = email.trim().toLowerCase();
    if (!gmailOnly(cleanEmail)) {
      throw authError("auth/gmail-required", "Please enter your Gmail address.");
    }
    await sendPasswordResetEmail(auth, cleanEmail);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, resetPassword }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider.");
  return context;
}
