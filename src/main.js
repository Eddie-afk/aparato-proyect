// Bootstrap desde npm
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap/dist/js/bootstrap.bundle.min.js";
import "./style.css";

// Firebase (ya configurado en archivo aparte)
import { auth, db } from "./firebaseconfing"; // 🔹 AHORA importamos también db
import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  sendEmailVerification,
} from "firebase/auth";
import {
  collection,
  addDoc,
  query,
  orderBy,
  getDocs,
} from "firebase/firestore";

/* =============================
   CONFIG
============================= */
const API_BASE = "https://trabajo-wbdc.onrender.com"; // tu API

/* =============================
   DOM REFS
============================= */
const loginView = document.querySelector("#loginView");
const registerView = document.querySelector("#registerView");
const dashboardView = document.querySelector("#dashboardView");
const lightView = document.querySelector("#lightView");

const loginForm = document.querySelector("#loginForm");
const emailInput = document.querySelector("#email");
const passInput = document.querySelector("#password");
const loginError = document.querySelector("#loginError");

const registerForm = document.querySelector("#registerForm");
const regEmailInput = document.querySelector("#regEmail");
const regPassInput = document.querySelector("#regPassword");
const registerError = document.querySelector("#registerError");
const showRegisterLink = document.querySelector("#showRegister");

const loginBtn = document.querySelector("#loginBtn");
const logoutBtn = document.querySelector("#logoutBtn");
const userEmailSpan = document.querySelector("#userEmail");

const links = Array.from(document.querySelectorAll("[data-view]"));

const lightBulb = document.querySelector("#lightBulb");
const lightText = document.querySelector("#lightStateText");
const lightError = document.querySelector("#lightError");
const lightStatusBadge = document.querySelector("#lightStatusBadge");
const btnOn = document.querySelector("#btnOn");
const btnOff = document.querySelector("#btnOff");

/* =============================
   UI STATE
============================= */
function isAuthenticated() {
  return Boolean(auth.currentUser);
}

function showView(view) {
  loginView.classList.add("d-none");
  registerView.classList.add("d-none");
  dashboardView.classList.add("d-none");
  lightView.classList.add("d-none");

  if (!isAuthenticated() && (view === "dashboard" || view === "light")) {
    loginView.classList.remove("d-none");
    return;
  }

  if (view === "login") loginView.classList.remove("d-none");
  if (view === "register") registerView.classList.remove("d-none");
  if (view === "dashboard") {
    dashboardView.classList.remove("d-none");
    loadHistory();
  }
  if (view === "light") {
    lightView.classList.remove("d-none");
    getStatus();
  }
}

function updateNav() {
  const user = auth.currentUser;
  if (user) {
    userEmailSpan.textContent = user.email || "Usuario";
    userEmailSpan.classList.remove("d-none");
    loginBtn.classList.add("d-none");
    logoutBtn.classList.remove("d-none");
  } else {
    userEmailSpan.textContent = "";
    userEmailSpan.classList.add("d-none");
    loginBtn.classList.remove("d-none");
    logoutBtn.classList.add("d-none");
  }
}

/* =============================
   EVENTOS GENERALES
============================= */
links.forEach((a) => {
  a.addEventListener("click", (e) => {
    e.preventDefault();
    const view = a.getAttribute("data-view");
    links.forEach((l) => l.classList.remove("active"));
    a.classList.add("active");
    showView(view);
  });
});

loginBtn.addEventListener("click", () => {
  links.forEach((l) => l.classList.remove("active"));
  const loginLink = document.querySelector('[data-view="login"]');
  if (loginLink) loginLink.classList.add("active");
  showView("login");
});
showRegisterLink.addEventListener("click", (e) => {
  e.preventDefault();
  loginView.classList.add("d-none");
  registerView.classList.remove("d-none");
});

/* =============================
   LOGIN CON FIREBASE
============================= */
// Evento de inicio de sesión
loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  loginError.classList.add("d-none");

  const email = emailInput.value.trim();
  const pass = passInput.value;

  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, pass);
    const user = userCredential.user;

    if (!user.emailVerified) {
      await signOut(auth);
      throw new Error(
        "⚠ Debes verificar tu correo antes de iniciar sesión. Revisa tu bandeja de entrada."
      );
    }

    updateNav();
    links.forEach((l) => l.classList.remove("active"));
    const dashLink = document.querySelector('[data-view="dashboard"]');
    if (dashLink) dashLink.classList.add("active");
    showView("dashboard");
  } catch (error) {
    console.error("Error en login:", error);
    loginError.textContent = error.message;
    loginError.classList.remove("d-none");
  }
});
/* =============================
   REGISTRO CON FIREBASE
============================= */
registerForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  registerError.classList.add("d-none");

  const email = regEmailInput.value.trim();
  const pass = regPassInput.value;

  try {
    const userCredential = await createUserWithEmailAndPassword(
      auth,
      email,
      pass
    );
    const user = userCredential.user;

    await sendEmailVerification(user);

    alert(
      `✅ Registro exitoso. Se ha enviado un correo a ${email}. Por favor verifica tu correo antes de iniciar sesión.`
    );

    await signOut(auth);
    updateNav();
    links.forEach((l) => l.classList.remove("active"));
    const loginLink = document.querySelector('[data-view="login"]');
    if (loginLink) loginLink.classList.add("active");
    showView("login");
    registerForm.reset();
  } catch (err) {
    console.error("Error al registrarse:", err);
    if (err.code === "auth/email-already-in-use") {
      registerError.textContent = "⚠ Este correo ya está registrado.";
    } else if (err.code === "auth/invalid-email") {
      registerError.textContent = "⚠ El correo no es válido.";
    } else if (err.code === "auth/weak-password") {
      registerError.textContent =
        "⚠ La contraseña debe tener al menos 6 caracteres.";
    } else {
      registerError.textContent = "⚠ Error al registrarse: " + err.message;
    }
    registerError.classList.remove("d-none");
  }
});

/* =============================
   LOGOUT CON FIREBASE
============================= */
logoutBtn.addEventListener("click", async () => {
  try {
    await signOut(auth);
  } catch (err) {
    console.error("Error en logout:", err);
  }
  updateNav();
  links.forEach((l) => l.classList.remove("active"));
  const loginLink = document.querySelector('[data-view="login"]');
  if (loginLink) loginLink.classList.add("active");
  showView("login");
});

/* =============================
   CONTROL FOCO (API)
============================= */
function renderLight(state) {
  const isOn = state === "on" || state === true;
  if (isOn) {
    lightBulb.classList.add("bulb-on");
    lightBulb.classList.remove("bulb-off");
    lightText.textContent = "Encendido";
    lightStatusBadge.className = "badge text-bg-success";
    lightStatusBadge.textContent = "Encendido";
  } else {
    lightBulb.classList.add("bulb-off");
    lightBulb.classList.remove("bulb-on");
    lightText.textContent = "Apagado";
    lightStatusBadge.className = "badge text-bg-secondary";
    lightStatusBadge.textContent = "Apagado";
  }
}

async function logHistory(action) {
  const user = auth.currentUser;
  if (!user) return;

  try {
    await addDoc(collection(db, "lightHistory"), {
      email: user.email,
      action,
      timestamp: new Date(),
    });
  } catch (err) {
    console.error("Error registrando historial:", err);
  }
}

async function loadHistory() {
  try {
    const q = query(
      collection(db, "lightHistory"),
      orderBy("timestamp", "desc")
    );
    const querySnapshot = await getDocs(q);

    const tbody = document.querySelector("#historyTableBody");
    if (!tbody) return;
    tbody.innerHTML = "";

    querySnapshot.forEach((doc) => {
      const item = doc.data();
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${item.email}</td>
        <td>${item.action === "on" ? "Encendido" : "Apagado"}</td>
        <td>${
          item.timestamp.toDate
            ? item.timestamp.toDate().toLocaleString()
            : new Date(item.timestamp).toLocaleString()
        }</td>
      `;
      tbody.appendChild(tr);
    });
  } catch (err) {
    console.error("Error cargando historial:", err);
  }
}

async function getStatus() {
  try {
    lightError.classList.add("d-none");
    const res = await fetch(`${API_BASE}/status`, {
      headers: await authHeaders(),
    });
    if (!res.ok) throw new Error("Error en la petición");
    const data = await res.json();
    renderLight(data.status);
  } catch (err) {
    console.error("Error al obtener estado:", err);
    lightError.textContent = "No se pudo obtener el estado del foco";
    lightError.classList.remove("d-none");
  }
}

async function turnOn() {
  try {
    lightError.classList.add("d-none");
    const res = await fetch(`${API_BASE}/turn-on`, {
      method: "POST",
      headers: await authHeaders(),
    });
    if (!res.ok) throw new Error("Error en la petición");
    renderLight("on");
    logHistory("on");
  } catch (err) {
    console.error("Error al encender:", err);
    lightError.textContent = "No se pudo encender el foco";
    lightError.classList.remove("d-none");
  }
}

async function turnOff() {
  try {
    lightError.classList.add("d-none");
    const res = await fetch(`${API_BASE}/turn-off`, {
      method: "POST",
      headers: await authHeaders(),
    });
    if (!res.ok) throw new Error("Error en la petición");
    renderLight("off");
    logHistory("off");
  } catch (err) {
    console.error("Error al apagar:", err);
    lightError.textContent = "No se pudo apagar el foco";
    lightError.classList.remove("d-none");
  }
}

async function authHeaders() {
  const headers = { "Content-Type": "application/json" };
  const user = auth.currentUser;
  if (user) {
    const token = await user.getIdToken();
    headers["Authorization"] = `Bearer ${token}`;
  }
  return headers;
}

btnOn.addEventListener("click", turnOn);
btnOff.addEventListener("click", turnOff);

document.getElementById("wifiForm").addEventListener("submit", async (e) => {
  e.preventDefault();

  const red = document.getElementById("wifiSSID").value;
  const contrasena = document.getElementById("wifiPass").value;

  try {
    const res = await fetch("https://trabajo-wbdc.onrender.com/wifi-config", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ssid: red, password: contrasena }),
    });

    const data = await res.json();
    document.getElementById("wifiMsg").textContent = data.ok
      ? "✅ Guardado correctamente"
      : "❌ Error al guardar";
  } catch (err) {
    document.getElementById("wifiMsg").textContent =
      "⚠ No se pudo conectar al servidor";
  }
});

/* =============================
   INICIALIZACIÓN
============================= */
showView("login");
updateNav();

onAuthStateChanged(auth, (user) => {
  updateNav();
  const active = document.querySelector("[data-view].active");
  const desired =
    active?.getAttribute("data-view") || (user ? "dashboard" : "login");

  links.forEach((l) => l.classList.remove("active"));
  const link = document.querySelector(`[data-view="${desired}"]`);
  if (link) link.classList.add("active");

  showView(desired);
});
