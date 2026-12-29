// Lo que foodie usa de Firebase. Se empaqueta en nube/firebase.js (ver README).
export { initializeApp } from 'firebase/app';
export { initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, onAuthStateChanged, signInWithEmailAndPassword, signOut, connectAuthEmulator } from 'firebase/auth';
export { initializeFirestore, persistentLocalCache, collection, doc, onSnapshot, getDocsFromServer, getDocFromServer, setDoc, updateDoc, deleteDoc, writeBatch, deleteField, arrayUnion, arrayRemove, connectFirestoreEmulator } from 'firebase/firestore';
