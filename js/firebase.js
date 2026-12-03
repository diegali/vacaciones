import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
    initializeFirestore,
    persistentLocalCache,
    persistentMultipleTabManager
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

const firebaseConfig = {
    apiKey: "AIzaSyDncQvMAN5rWCxmMCMFv3FBqVtklxxBVQM",
    authDomain: "vacaciones-4a79b.firebaseapp.com",
    projectId: "vacaciones-4a79b",
    storageBucket: "vacaciones-4a79b.firebasestorage.app",
    messagingSenderId: "107692555175",
    appId: "1:107692555175:web:e2647632fbc5ccb7aed482"
};

const app = initializeApp(firebaseConfig);
export const db = initializeFirestore(app, {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() })
});
export const auth = getAuth(app);