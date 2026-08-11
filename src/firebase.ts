import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyD5wN7-WXs1dRU1KUjUGgXmXfZW798Q7EY",
  authDomain: "trading-toolkit-app-f75cc.firebaseapp.com",
  projectId: "trading-toolkit-app-f75cc",
  storageBucket: "trading-toolkit-app-f75cc.firebasestorage.app",
  messagingSenderId: "590621918857",
  appId: "1:590621918857:web:b474494c790a93243f2858",
  measurementId: "G-4Z28Q8RG0W",
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);

export default app;

