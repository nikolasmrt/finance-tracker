/**
 * AUTENTICAÇÃO RESILIENTE, COOKIE HTTP-ONLY & CONTROLES DE LEITURA — FINANCETRACKER 4.0
 */
const API_URL =
    window.location.protocol === "file:" ||
    window.location.port === "5500" ||
    window.location.port === "5501"
        ? "http://127.0.0.1:8000/api"
        : "/api";

const SESSION_KEYS = ["accessToken", "userId", "userName", "userEmail", "isDemo"];

document.addEventListener("DOMContentLoaded", () => {
    if (window.FTIcons) window.FTIcons.hydrateStaticSlots();
    if (window.A11y) window.A11y.applyStoredPreferences();

    configurarControlesLeituraAuth();
    configurarMostrarSenha();
    verificarSessaoExistenteSilenciosa();

    const loginForm = document.getElementById("login-form");
    const registerForm = document.getElementById("register-form");
    const demoBtn = document.getElementById("btn-demo-login");

    if (loginForm) {
        loginForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            await realizarLogin();
        });
    }

    if (registerForm) {
        registerForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            await realizarRegisto();
        });
    }

    if (demoBtn) {
        demoBtn.addEventListener("click", async () => {
            await iniciarModoDemo();
        });
    }
});

async function verificarSessaoExistenteSilenciosa() {
    try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 6000);
        const res = await fetch(`${API_URL}/me`, {
            method: "GET",
            credentials: "include",
            cache: "no-store",
            signal: controller.signal
        });
        clearTimeout(timer);
        if (res.ok) {
            const user = await res.json();
            saveUserSessionMeta(user);
            window.location.replace("index.html");
        }
    } catch (_) {
        // Se estiver offline ou sem sessão, permanece normalmente na tela de login.
    }
}

function configurarControlesLeituraAuth() {
    const themeBtn = document.getElementById("auth-theme-btn");
    const themeLabel = document.getElementById("auth-theme-label");
    const fontBtn = document.getElementById("auth-font-btn");
    const fontLabel = document.getElementById("auth-font-label");

    const syncLabels = () => {
        if (!window.A11y) return;
        const theme = window.A11y.getTheme();
        const font = window.A11y.getFontSize();
        if (themeLabel) themeLabel.textContent = `Tema: ${window.A11y.THEME_LABELS[theme]}`;
        if (fontLabel) fontLabel.textContent = window.A11y.FONT_LABELS[font];
    };

    syncLabels();

    if (themeBtn && window.A11y) {
        themeBtn.addEventListener("click", () => {
            window.A11y.cycleTheme();
            syncLabels();
        });
    }

    if (fontBtn && window.A11y) {
        fontBtn.addEventListener("click", () => {
            window.A11y.cycleFontSize();
            syncLabels();
        });
    }
}

function configurarMostrarSenha() {
    document.querySelectorAll("[data-toggle-password]").forEach((btn) => {
        btn.addEventListener("click", () => {
            const targetId = btn.getAttribute("data-toggle-password");
            const input = document.getElementById(targetId);
            if (!input) return;
            const show = input.type === "password";
            input.type = show ? "text" : "password";
            btn.textContent = show ? "Ocultar" : "Mostrar";
            btn.setAttribute("aria-pressed", show ? "true" : "false");
        });
    });
}

function showAuthToast(message, type = "info") {
    let container = document.getElementById("toast-container");
    if (!container) {
        container = document.createElement("div");
        container.id = "toast-container";
        container.className = "toast-container";
        container.setAttribute("role", "status");
        container.setAttribute("aria-live", "polite");
        document.body.appendChild(container);
    }

    const toast = document.createElement("div");
    toast.className = `cyber-toast toast-${type}`;

    const textSpan = document.createElement("span");
    textSpan.className = "toast-text";
    textSpan.textContent = message;

    toast.appendChild(textSpan);
    container.appendChild(toast);

    setTimeout(() => {
        toast.classList.add("fade-out");
        setTimeout(() => toast.remove(), 300);
    }, 3800);
}

function saveUserSessionMeta(user) {
    SESSION_KEYS.forEach((k) => localStorage.removeItem(k));
    localStorage.setItem("userId", String(user.id));
    localStorage.setItem("userName", user.name);
    localStorage.setItem("userEmail", user.email);
    localStorage.setItem("isDemo", user.is_demo ? "true" : "false");
}

async function iniciarModoDemo() {
    const btnDemo = document.getElementById("btn-demo-login");
    const originalHtml = btnDemo ? btnDemo.innerHTML : "";
    if (btnDemo) {
        btnDemo.disabled = true;
        btnDemo.textContent = "Preparando ambiente de teste...";
    }

    try {
        const response = await fetch(`${API_URL}/demo`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include"
        });

        const data = await response.json();
        if (!response.ok) {
            throw new Error(data.detail || "Não foi possível abrir o modo teste.");
        }

        saveUserSessionMeta(data.user);
        showAuthToast("Ambiente de teste pronto! Abrindo painel...", "success");
        setTimeout(() => {
            window.location.href = "index.html";
        }, 400);
    } catch (error) {
        showAuthToast(error.message || "Falha de conexão ao abrir o modo teste.", "error");
        if (btnDemo) {
            btnDemo.disabled = false;
            btnDemo.innerHTML = originalHtml;
        }
    }
}

async function realizarLogin() {
    const btnSubmit = document.querySelector("#login-form button[type='submit']");
    const originalText = btnSubmit ? btnSubmit.textContent : "Entrar na minha conta";
    if (btnSubmit) {
        btnSubmit.disabled = true;
        btnSubmit.textContent = "Conectando...";
    }

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    const rememberCheckbox = document.getElementById("remember-me");
    const remember_me = rememberCheckbox ? rememberCheckbox.checked : true;

    try {
        const response = await fetch(`${API_URL}/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({ email, password, remember_me })
        });

        const data = await response.json();
        if (!response.ok) {
            throw new Error(data.detail || "E-mail ou senha incorretos.");
        }

        saveUserSessionMeta(data.user);
        showAuthToast("Entrada confirmada! Abrindo suas finanças...", "success");
        setTimeout(() => {
            window.location.href = "index.html";
        }, 400);
    } catch (error) {
        showAuthToast(error.message || "Não foi possível conectar agora. Tente novamente.", "error");
    } finally {
        if (btnSubmit) {
            btnSubmit.disabled = false;
            btnSubmit.textContent = originalText;
        }
    }
}

async function realizarRegisto() {
    const btnSubmit = document.querySelector("#register-form button[type='submit']");
    const originalText = btnSubmit ? btnSubmit.textContent : "Criar Conta e Entrar";
    if (btnSubmit) {
        btnSubmit.disabled = true;
        btnSubmit.textContent = "Criando sua conta...";
    }

    const name = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    if (password.length < 8) {
        showAuthToast("A senha precisa ter pelo menos 8 caracteres.", "warning");
        if (btnSubmit) {
            btnSubmit.disabled = false;
            btnSubmit.textContent = originalText;
        }
        return;
    }

    try {
        const response = await fetch(`${API_URL}/register`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({ name, email, password })
        });

        const data = await response.json();
        if (!response.ok) {
            throw new Error(data.detail || "Não foi possível criar sua conta.");
        }

        saveUserSessionMeta(data.user);
        showAuthToast("Conta criada com sucesso! Entrando...", "success");
        setTimeout(() => {
            window.location.href = "index.html";
        }, 500);
    } catch (error) {
        showAuthToast(error.message || "Falha ao criar conta. Tente novamente.", "error");
    } finally {
        if (btnSubmit) {
            btnSubmit.disabled = false;
            btnSubmit.textContent = originalText;
        }
    }
}
