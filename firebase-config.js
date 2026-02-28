// Firebase SDK v10 — Modular Imports
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.9.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.9.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.9.0/firebase-firestore.js";

// Firebase project: clean-madurai-18c2c
const firebaseConfig = {
    apiKey: "AIzaSyCUQ8TrQnHAY21Uj6XhWGS4wiYJvBwD0DI",
    authDomain: "clean-madurai-18c2c.firebaseapp.com",
    projectId: "clean-madurai-18c2c",
    storageBucket: "clean-madurai-18c2c.firebasestorage.app",
    messagingSenderId: "589286856968",
    appId: "1:589286856968:web:403eb9384851fd796774bd",
    measurementId: "G-7YX2PLW0FG"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Export services for use across the app
export const auth = getAuth(app);
export const db = getFirestore(app);
