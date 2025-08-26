// Bootstrap desde npm
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap/dist/js/bootstrap.bundle.min.js";
import "./style.css";

// Firebase (ya configurado en archivo aparte)
import { auth, db } from "./firebaseconfing";
import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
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
const dashboardView = document.querySelector("#dashboardView");
const lightView = document.querySelector("#lightView");

const loginForm = document.querySelector("#loginForm");
const emailInput = document.querySelector("#email");
const passInput = document.querySelector("#password");
const loginError = document.querySelector("#loginError");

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
  dashboardView.classList.add("d-none");
  lightView.classList.add("d-none");

  if (!isAuthenticated() && (view === "dashboard" || view === "light")) {
    loginView.classList.remove("d-none");
    return;
  }
  if (view === "login") loginView.classList.remove("d-none");
  if (view === "dashboard") {
    dashboardView.classList.remove("d-none");
    loadHistory(); // carga historial al abrir dashboard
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

/* =============================
   LOGIN CON FIREBASE
============================= */
loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  loginError.classList.add("d-none");

  const email = emailInput.value.trim();
  const pass = passInput.value;

  try {
    await signInWithEmailAndPassword(auth, email, pass);
    updateNav();
    links.forEach((l) => l.classList.remove("active"));
    const dashLink = document.querySelector('[data-view="dashboard"]');
    if (dashLink) dashLink.classList.add("active");
    showView("dashboard");
  } catch (error) {
    console.error("Error en login:", error);
    loginError.textContent = "Credenciales inválidas o usuario no registrado.";
    loginError.classList.remove("d-none");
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

/* =============================
   HISTORIAL CON FIRESTORE
============================= */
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
        <td>${item.timestamp.toDate().toLocaleString()}</td>
      `;
      tbody.appendChild(tr);
    });
  } catch (err) {
    console.error("Error cargando historial:", err);
  }
}

/* =============================
   FUNCIONES ENCENDER/APAGAR
============================= */
async function turnOn() {
  try {
    lightError.classList.add("d-none");
    const res = await fetch(`${API_BASE}/turn-on`, {
      method: "POST",
      headers: await authHeaders(),
    });
    if (!res.ok) throw new Error("Error en la petición");

    renderLight("on");
    await logHistory("on"); // registra acción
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
    await logHistory("off"); // registra acción
  } catch (err) {
    console.error("Error al apagar:", err);
    lightError.textContent = "No se pudo apagar el foco";
    lightError.classList.remove("d-none");
  }
}

/* =============================
   AUTH HEADERS (API)
============================= */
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

/* =============================
   FORMULARIO WIFI
============================= */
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

/* =============================
   OBTENER ESTADO DEL FOCO
============================= */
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
