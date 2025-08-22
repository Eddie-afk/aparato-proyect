// Importa Firebase core
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

// ⚠️ Reemplaza con los datos de tu proyecto en Firebase Console
const firebaseConfig = {
  apiKey: "AIzaSyAd6onb12MTpsXwLp9UCgLyeLB5qQ5YFB4",
  authDomain: "fir-aplicacion-dcb79.firebaseapp.com",
  projectId: "fir-aplicacion-dcb79",
  storageBucket: "fir-aplicacion-dcb79.firebasestorage.app",
  messagingSenderId: "656275088365",
  appId: "1:656275088365:web:1b8adb71e68f7ac36bbde4",
  measurementId: "G-7VY9338CBL",
};

// Inicializar Firebase
const app = initializeApp(firebaseConfig);

// Exportar auth para usarlo en otros archivos
export const auth = getAuth(app);
