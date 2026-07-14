import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getDatabase } from "firebase/database";

// ============================================================
//  Firebase 설정값 — 아래 따옴표 안의 값들을 본인 프로젝트 값으로 교체하세요.
//  Firebase Console > 프로젝트 설정 > 일반 > 내 앱 > SDK 설정 및 구성
// ============================================================
const firebaseConfig = {
  apiKey: "AIzaSyBWJnXATI8UFtqJ5JXlkhYDXnqBVKdxhsA",
  authDomain: "vibe-coding-58109.firebaseapp.com",
  databaseURL:
    "https://vibe-coding-58109-default-rtdb.asia-southeast1.firebasedatabase.app/",
  projectId: "vibe-coding-58109",
  storageBucket: "vibe-coding-58109.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID",
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const db = getFirestore(app);
export const rtdb = getDatabase(app);
