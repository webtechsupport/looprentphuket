import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getDatabase } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyD5isUnqRW5BGZjwsOz8Hv2hru1n8jk3fk",
  authDomain: "looprent-706b8.firebaseapp.com",
  databaseURL: "https://looprent-706b8-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "looprent-706b8",
  storageBucket: "looprent-706b8.firebasestorage.app",
  messagingSenderId: "1072145580515",
  appId: "1:1072145580515:web:3006fedc77f6e4dcd260d6",
  measurementId: "G-L9JZEW68ZD"
};

export const app = initializeApp(firebaseConfig);
export const db = getDatabase(app);
export const auth = getAuth(app);