/**
 * FINANCETRACKER 4.0 — PAINEL PRINCIPAL SIMPLES, ACESSÍVEL & SESSÃO BLINDADA
 */
const API_URL =
    window.location.protocol === "file:" ||
    window.location.port === "5500" ||
    window.location.port === "5501"
        ? "http://127.0.0.1:8000/api"
        : "/api";

const SESSION_KEYS = ["accessToken", "userId", "userName", "userEmail", "isDemo"];
const CATEGORIES = [
    "Alimentação",
    "Moradia",
    "Saúde",
    "Transporte",
    "Trabalho",
    "Lazer",
    "Estudo",
    "Investimentos",
    "Outros"
];

let state = {
    userId: localStorage.getItem("userId") ? parseInt(localStorage.getItem("userId"), 10) : null,
    userName: localStorage.getItem("userName") || "Utilizador",
    userEmail: localStorage.getItem("userEmail") || "",
    isDemo: localStorage.getItem("isDemo") === "true",
    currency: localStorage.getItem("preferredCurrency") || "BRL",
    privacyMode: localStorage.getItem("privacy_mode") === "true",
    currentView: "inicio",
    lastActiveCheckAt: Date.now(),
    sessionRedirecting: false,

    transactions: [],
    pagination: { page: 1, limit: 8, total_records: 0, total_pages: 1 },
    filters: { search: "", tag: "", type: "", category: "" },

    summary: null,
    budgets: [],
    goals: [],
    bills: [],
    timelineData: null,
    timelineChartInstance: null,
    chartMode: "all",
    pendingDeleteTxId: null,
    onboardingStep: 1
};

// --- Utilitários de Sessão & Rede Resiliente ---
function clearSessionMeta() {
    SESSION_KEYS.forEach((k) => localStorage.removeItem(k));
}

function getFetchOptions(method = "GET", body = null) {
    const options = {
        method,
        credentials: "include",
        cache: "no-store"
    };
    const headers = {};
    if (body) {
        headers["Content-Type"] = "application/json";
        options.body = JSON.stringify(body);
    }
    options.headers = headers;
    return options;
}

function showConnectionBanner(message, isInfo = false) {
    const banner = document.getElementById("connection-banner");
    const msgEl = document.getElementById("connection-banner-msg");
    if (!banner || !msgEl) return;
    msgEl.textContent = message;
    banner.classList.toggle("is-info", isInfo);
    banner.classList.remove("hidden");
}

function hideConnectionBanner() {
    const banner = document.getElementById("connection-banner");
    if (banner) banner.classList.add("hidden");
}

function handleSessionExpired() {
    if (state.sessionRedirecting) return;
    state.sessionRedirecting = true;
    clearSessionMeta();
    showCyberToast("Sua sessão expirou. Entre novamente para continuar.", "warning");
    setTimeout(() => {
        window.location.href = "login.html";
    }, 650);
}

function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

async function apiFetch(path, options = {}, { retries = 2, onColdStart } = {}) {
    const url = path.startsWith("http") ? path : `${API_URL}${path}`;
    const opts = {
        credentials: "include",
        cache: "no-store",
        ...options
    };

    let lastError = null;
    for (let attempt = 0; attempt <= retries; attempt++) {
        try {
            const res = await fetch(url, opts);
            if (res.status === 401) {
                const err = new Error("Sessão não autenticada.");
                err.status = 401;
                throw err;
            }
            if (res.status >= 500 && attempt < retries) {
                if (typeof onColdStart === "function") onColdStart(attempt + 1);
                await sleep(attempt === 0 ? 1200 : 2500);
                continue;
            }
            hideConnectionBanner();
            return res;
        } catch (err) {
            if (err && err.status === 401) throw err;
            lastError = err;
            if (attempt < retries) {
                if (typeof onColdStart === "function") onColdStart(attempt + 1);
                await sleep(attempt === 0 ? 1200 : 2500);
                continue;
            }
        }
    }
    throw lastError || new Error("Sem resposta do servidor.");
}

// --- Formatação Monetária & Datas Humanas ---
function formatCurrency(val) {
    const symbolMap = { BRL: "R$", USD: "$", EUR: "€" };
    if (state.privacyMode) {
        return `${symbolMap[state.currency] || "R$"} ••••••`;
    }
    const num = Number(val) || 0;
    const map = {
        BRL: { locale: "pt-BR", currency: "BRL" },
        USD: { locale: "en-US", currency: "USD" },
        EUR: { locale: "de-DE", currency: "EUR" }
    };
    const cfg = map[state.currency] || map.BRL;
    return num.toLocaleString(cfg.locale, { style: "currency", currency: cfg.currency });
}

function formatHumanDate(isoDate) {
    if (!isoDate) return "";
    const today = new Date();
    const todayStr = today.toISOString().split("T")[0];
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split("T")[0];

    if (isoDate === todayStr) return "Hoje";
    if (isoDate === yesterdayStr) return "Ontem";

    const parts = String(isoDate).split("-");
    if (parts.length === 3) {
        return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    return isoDate;
}

function parseTagsInput(raw) {
    if (!raw) return [];
    if (Array.isArray(raw)) return raw;
    return String(raw)
        .split(/[\s,]+/)
        .map((t) => t.replace(/^#+/, "").trim().toLowerCase())
        .filter(Boolean);
}

function escapeHtml(str) {
    if (!str) return "";
    return String(str).replace(/[&<>"']/g, (m) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    }[m]));
}

// --- Inicialização Principal ---
document.addEventListener("DOMContentLoaded", async () => {
    if (window.FTIcons) window.FTIcons.hydrateStaticSlots();
    if (window.A11y) window.A11y.applyStoredPreferences();

    inicializarMoeda();
    configurarConexaoEventos();

    const autenticado = await validarSessao();
    if (!autenticado) return;

    atualizarPerfilHeader();

    const dateInput = document.getElementById("transaction_date");
    if (dateInput) dateInput.value = new Date().toISOString().split("T")[0];

    renderizarChipsCategorias();
    configurarNavegacao();
    configurarAcoesRapidasInicio();
    configurarAcessibilidadeEPreferencias();
    configurarLogout();
    configurarMoeda();
    configurarModoPrivacidade();
    configurarLeituraVozAlta();
    configurarComandosVoz();
    configurarNotificacoesPush();
    configurarFormularioTransacao();
    configurarFiltrosEPaginacao();
    configurarExportacao();
    configurarSimuladorCenarios();
    configurarModais();
    configurarAbasGrafico();
    configurarOnboarding();

    if (window.A11y) {
        window.A11y.initFocusTrap();
        window.A11y.initKeyboardShortcuts({
            onNewTransaction: () => abrirAnotacaoRapida("expense"),
            onFocusSearch: () => {
                ativarVisao("movimentos");
                setTimeout(() => {
                    const el = document.getElementById("filter-search");
                    if (el) el.focus();
                }, 80);
            }
        });
    }

    inicializarPWA();
    await carregarTodosOsDados();
    verificarPrimeiroAcesso();
});

// --- Validação de Sessão Blindada (nunca desloga por cold start / queda de rede) ---
async function validarSessao() {
    try {
        const res = await apiFetch("/me", { method: "GET" }, {
            retries: 2,
            onColdStart: () => showConnectionBanner("Conectando ao servidor, aguarde um instante...", true)
        });

        const userData = await res.json();
        state.userId = userData.id;
        state.userName = userData.name;
        state.userEmail = userData.email;
        state.isDemo = Boolean(userData.is_demo);
        state.lastActiveCheckAt = Date.now();

        localStorage.setItem("userId", String(userData.id));
        localStorage.setItem("userName", userData.name);
        localStorage.setItem("userEmail", userData.email);
        localStorage.setItem("isDemo", state.isDemo ? "true" : "false");

        hideConnectionBanner();
        return true;
    } catch (err) {
        if (err && err.status === 401) {
            handleSessionExpired();
            return false;
        }
        // Erro transitório / offline: se há dados de sessão local, mantém na tela com aviso calmo
        if (state.userId) {
            showConnectionBanner("Sem conexão com a internet no momento. Você continua conectado.", false);
            return true;
        }
        showConnectionBanner("Não foi possível alcançar o servidor agora. Toque em Tentar agora.", false);
        return false;
    }
}

async function pingSessaoSilenciosa() {
    if (state.sessionRedirecting) return;
    try {
        const res = await apiFetch("/me", { method: "GET" }, { retries: 1 });
        const userData = await res.json();
        state.userId = userData.id;
        state.userName = userData.name;
        state.userEmail = userData.email;
        state.isDemo = Boolean(userData.is_demo);
        state.lastActiveCheckAt = Date.now();
        hideConnectionBanner();
        await carregarTodosOsDados();
    } catch (err) {
        if (err && err.status === 401) {
            handleSessionExpired();
        } else {
            showConnectionBanner("Conexão instável. Toque em Tentar agora para sincronizar.", false);
        }
    }
}

function configurarConexaoEventos() {
    document.getElementById("btn-retry-connection")?.addEventListener("click", async () => {
        showConnectionBanner("Reconectando ao servidor...", true);
        await pingSessaoSilenciosa();
    });

    document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") {
            const elapsedMs = Date.now() - state.lastActiveCheckAt;
            if (elapsedMs > 5 * 60 * 1000) {
                pingSessaoSilenciosa();
            }
        }
    });

    window.addEventListener("online", () => {
        pingSessaoSilenciosa();
    });
}

function atualizarPerfilHeader() {
    const demoBadge = document.getElementById("demo-badge-indicator");
    const settingsName = document.getElementById("settings-user-name");
    const settingsEmail = document.getElementById("settings-user-email");
    const sessionNote = document.getElementById("settings-session-note");
    const greeting = document.getElementById("welcome-greeting");

    const firstName = (state.userName || "Utilizador").split(" ")[0];
    if (greeting) greeting.textContent = `Olá, ${firstName}!`;
    if (settingsName) settingsName.textContent = state.userName;
    if (settingsEmail) {
        settingsEmail.textContent = state.isDemo
            ? "Sessão de Demonstração (Dados de exemplo)"
            : (state.userEmail || "Conta conectada com segurança");
    }
    if (sessionNote) {
        sessionNote.textContent = state.isDemo
            ? "Esta é uma conta de teste com duração de 4 horas. Crie uma conta gratuita para salvar para sempre."
            : "Você permanece conectado automaticamente por até 30 dias neste aparelho.";
    }
    if (demoBadge) {
        demoBadge.classList.toggle("hidden", !state.isDemo);
    }
}

// --- Navegação Unificada em 4 Áreas (Desktop + Mobile) ---
function ativarVisao(viewName) {
    state.currentView = viewName;
    document.querySelectorAll("[data-view]").forEach((el) => {
        el.classList.toggle("view-active", el.getAttribute("data-view") === viewName);
    });
    document.querySelectorAll("[data-view-target]").forEach((btn) => {
        const isCurrent = btn.getAttribute("data-view-target") === viewName;
        btn.classList.toggle("active", isCurrent);
        if (isCurrent) {
            btn.setAttribute("aria-current", "page");
        } else {
            btn.removeAttribute("aria-current");
        }
    });

    if (viewName === "planejar" && state.timelineChartInstance) {
        setTimeout(() => state.timelineChartInstance.resize(), 60);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
}

function configurarNavegacao() {
    document.querySelectorAll("[data-view-target]").forEach((btn) => {
        btn.addEventListener("click", () => {
            const target = btn.getAttribute("data-view-target");
            if (target) ativarVisao(target);
        });
    });

    document.getElementById("btn-mobile-new-tx")?.addEventListener("click", () => {
        abrirAnotacaoRapida("expense");
    });

    document.getElementById("btn-see-all-movements")?.addEventListener("click", () => {
        ativarVisao("movimentos");
    });
}

function abrirAnotacaoRapida(txType = "expense") {
    ativarVisao("movimentos");
    definirTipoFormulario(txType);
    setTimeout(() => {
        const amountEl = document.getElementById("amount");
        if (amountEl) {
            amountEl.focus();
            amountEl.scrollIntoView({ behavior: "smooth", block: "center" });
        }
    }, 90);
}

function configurarAcoesRapidasInicio() {
    document.getElementById("btn-quick-expense")?.addEventListener("click", () => abrirAnotacaoRapida("expense"));
    document.getElementById("btn-quick-income")?.addEventListener("click", () => abrirAnotacaoRapida("income"));
}

// --- Acessibilidade, Temas, Fonte e Modo Simples ---
function configurarAcessibilidadeEPreferencias() {
    if (!window.A11y) return;

    document.getElementById("btn-font-cycle")?.addEventListener("click", () => {
        const next = window.A11y.cycleFontSize();
        showCyberToast(`Tamanho do texto: ${window.A11y.FONT_LABELS[next]}`, "info");
    });

    document.querySelectorAll("[data-font-choice]").forEach((btn) => {
        btn.addEventListener("click", () => {
            const choice = btn.getAttribute("data-font-choice");
            window.A11y.applyFontSize(choice);
            showCyberToast("Tamanho do texto atualizado.", "info");
        });
    });

    document.querySelectorAll("[data-theme-choice]").forEach((btn) => {
        btn.addEventListener("click", () => {
            const choice = btn.getAttribute("data-theme-choice");
            window.A11y.applyTheme(choice);
            showCyberToast(`Aparência alterada para ${window.A11y.THEME_LABELS[choice]}.`, "info");
        });
    });

    const toggleSimple = () => {
        const next = !window.A11y.getSimpleMode();
        window.A11y.applySimpleMode(next);
        showCyberToast(
            next ? "Modo Simples ativado: menos opções na tela." : "Modo Completo ativado.",
            "info"
        );
    };

    document.getElementById("btn-simple-mode-toggle")?.addEventListener("click", toggleSimple);
    document.getElementById("onboarding-simple-btn")?.addEventListener("click", toggleSimple);
}

// --- Leitura em Voz Alta do Resumo Financeiro ---
function buildSpokenSummaryText() {
    if (!state.summary) {
        return "Suas informações ainda estão carregando. Tente novamente em alguns segundos.";
    }
    const s = state.summary;
    const balance = formatCurrency(s.net_balance);
    const deposits = formatCurrency(s.total_deposits);
    const expenses = formatCurrency(s.total_expenses);
    const overdue = state.bills.filter((b) => b.status === "overdue").length;
    const today = state.bills.filter((b) => b.status === "today").length;

    let billsPart = "Você não tem contas vencendo hoje ou atrasadas.";
    if (overdue > 0 || today > 0) {
        billsPart = `Atenção: você tem ${overdue} conta atrasada e ${today} vencendo hoje.`;
    }
    return `Olá ${state.userName.split(" ")[0]}. Seu saldo atual é de ${balance}. Entrou ${deposits} e saiu ${expenses}. ${billsPart}`;
}

function configurarLeituraVozAlta() {
    const headerBtn = document.getElementById("btn-read-aloud");
    const welcomeBtn = document.getElementById("btn-welcome-listen");
    const settingsBtn = document.getElementById("btn-settings-speak");

    const toggleSpeak = () => {
        if (!window.A11y) return;
        if (window.A11y.isSpeaking()) {
            window.A11y.stopSpeaking();
            if (headerBtn) headerBtn.classList.remove("speaking");
            return;
        }
        const ok = window.A11y.speak(buildSpokenSummaryText(), {
            onStart: () => {
                if (headerBtn) headerBtn.classList.add("speaking");
            },
            onEnd: () => {
                if (headerBtn) headerBtn.classList.remove("speaking");
            }
        });
        if (!ok) {
            showCyberToast("Seu navegador não possui leitura por voz.", "warning");
        }
    };

    headerBtn?.addEventListener("click", toggleSpeak);
    welcomeBtn?.addEventListener("click", toggleSpeak);
    settingsBtn?.addEventListener("click", toggleSpeak);
}

// --- Toast & Logout ---
function showCyberToast(message, type = "info") {
    const container = document.getElementById("toast-container");
    if (!container) return;

    const toast = document.createElement("div");
    toast.className = `cyber-toast toast-${type}`;
    const span = document.createElement("span");
    span.textContent = message;
    toast.appendChild(span);
    container.appendChild(toast);

    setTimeout(() => {
        toast.classList.add("fade-out");
        setTimeout(() => toast.remove(), 300);
    }, 3500);
}

function configurarLogout() {
    document.getElementById("logout-btn")?.addEventListener("click", async () => {
        try {
            await fetch(`${API_URL}/logout`, getFetchOptions("POST"));
        } catch (_) {}
        clearSessionMeta();
        showCyberToast("Você saiu da conta com segurança.", "info");
        setTimeout(() => {
            window.location.href = "login.html";
        }, 400);
    });
}

// --- Moeda & Modo Privacidade ---
function inicializarMoeda() {
    const select = document.getElementById("currency-select");
    if (select) select.value = state.currency;
}

function configurarMoeda() {
    document.getElementById("currency-select")?.addEventListener("change", (e) => {
        state.currency = e.target.value;
        localStorage.setItem("preferredCurrency", state.currency);
        showCyberToast(`Moeda alterada para ${state.currency}.`, "info");
        rerenderAllMonetaryViews();
    });
}

function configurarModoPrivacidade() {
    const btn = document.getElementById("btn-privacy-toggle");
    const iconSlot = document.getElementById("privacy-icon");

    const syncUI = () => {
        document.body.classList.toggle("privacy-masked", state.privacyMode);
        if (btn) btn.classList.toggle("active", state.privacyMode);
        if (iconSlot && window.FTIcons) {
            iconSlot.innerHTML = window.FTIcons.get(state.privacyMode ? "eyeClosed" : "eyeOpen");
        }
    };

    syncUI();

    btn?.addEventListener("click", () => {
        state.privacyMode = !state.privacyMode;
        localStorage.setItem("privacy_mode", state.privacyMode ? "true" : "false");
        syncUI();
        rerenderAllMonetaryViews();
        showCyberToast(state.privacyMode ? "Valores ocultados." : "Valores visíveis.", "info");
    });
}

function rerenderAllMonetaryViews() {
    if (state.summary) {
        renderizarHUD(state.summary);
        renderizarPrevisaoInteligente(state.summary.forecast);
        atualizarSimuladorCenarios();
        renderizarGraficoColunas();
    }
    renderizarListaTransacoes(state.transactions);
    renderizarPreviaRecente(state.transactions);
    renderizarOrcamentos(state.budgets);
    renderizarMetas(state.goals);
    renderizarContasAlertas(state.bills);
    if (state.timelineData) {
        const balBadge = document.getElementById("timeline-current-balance");
        if (balBadge) balBadge.textContent = `Saldo: ${formatCurrency(state.timelineData.ending_balance)}`;
        renderGraficoLinhaTempo(state.timelineData.points);
    }
}

// --- Carregamento Unificado de Dados ---
async function carregarTodosOsDados() {
    if (!state.userId) return;
    await Promise.all([
        buscarTransacoes(),
        buscarResumoEPrevisao(),
        carregarOrcamentos(),
        carregarMetas(),
        carregarContasAlertas(),
        carregarEvolucaoPatrimonial()
    ]);
}

// --- Transações, Paginação e Prévia ---
async function buscarTransacoes() {
    try {
        const q = new URLSearchParams();
        q.append("page", state.pagination.page);
        q.append("limit", state.pagination.limit);
        if (state.filters.type) q.append("type", state.filters.type);
        if (state.filters.category) q.append("category", state.filters.category);
        if (state.filters.search) q.append("search", state.filters.search);
        if (state.filters.tag) q.append("tag", state.filters.tag);

        const res = await apiFetch(`/transactions/${state.userId}?${q.toString()}`, { method: "GET" });
        if (!res.ok) throw new Error("Erro ao carregar movimentações.");

        const data = await res.json();
        state.transactions = data.transactions || [];
        state.pagination = data.pagination || { page: 1, limit: 8, total_records: 0, total_pages: 1 };

        renderizarListaTransacoes(state.transactions);
        renderizarPreviaRecente(state.transactions);
        renderizarBarraPaginacao();
    } catch (err) {
        if (err && err.status === 401) handleSessionExpired();
    }
}

function buildTransactionItemHtml(tx, compact = false) {
    const isIncome = tx.type === "income";
    const catIcon = window.FTIcons ? window.FTIcons.categoryIcon(tx.category) : "";
    const catTone = window.FTIcons ? window.FTIcons.categoryTone(tx.category) : "tone-slate";
    const editIcon = window.FTIcons ? window.FTIcons.get("edit") : "";
    const trashIcon = window.FTIcons ? window.FTIcons.get("trash") : "";

    let tagsHtml = "";
    if (!compact && Array.isArray(tx.tags) && tx.tags.length > 0) {
        tagsHtml = `<div class="tags-container" data-advanced-feature>${tx.tags.map((t) => {
            const clean = t.startsWith("#") ? t : `#${t}`;
            return `<button type="button" class="tag-badge" onclick="filtrarPorTag('${escapeHtml(clean)}')">${escapeHtml(clean)}</button>`;
        }).join("")}</div>`;
    }

    let billStatus = "";
    if (tx.due_date) {
        const paid = tx.is_paid !== false;
        billStatus = `<span>•</span> <span class="bill-badge ${paid ? "paid" : "upcoming"}">Vence ${formatHumanDate(tx.due_date)} (${paid ? "Pago" : "A pagar"})</span>`;
    }

    const actionsHtml = compact ? "" : `
        <div class="tx-actions">
            <button type="button" class="btn-tx-action btn-edit" onclick="abrirModalEdicao(${tx.id})" aria-label="Editar ${escapeHtml(tx.description)}">
                ${editIcon}
                <span class="btn-label">Editar</span>
            </button>
            <button type="button" class="btn-tx-action btn-delete" onclick="solicitarExclusao(${tx.id})" aria-label="Apagar ${escapeHtml(tx.description)}">
                ${trashIcon}
                <span class="btn-label">Apagar</span>
            </button>
        </div>
    `;

    return `
        <article class="transaction-item ${tx.type}" data-id="${tx.id}">
            <div class="tx-main">
                <span class="cat-badge-icon ${catTone}" aria-hidden="true">${catIcon}</span>
                <div class="tx-info">
                    <strong class="tx-title">${escapeHtml(tx.description)}</strong>
                    <div class="tx-meta">
                        <span class="category-tag">${escapeHtml(tx.category)}</span>
                        <span>•</span>
                        <span>${formatHumanDate(tx.transaction_date)}</span>
                        ${billStatus}
                    </div>
                    ${tagsHtml}
                </div>
            </div>
            <div class="tx-right">
                <div class="tx-amount ${tx.type} privacy-value">
                    ${isIncome ? "+" : "-"} ${formatCurrency(tx.amount)}
                </div>
                ${actionsHtml}
            </div>
        </article>
    `;
}

function renderizarListaTransacoes(transactions) {
    const container = document.getElementById("transactions-list");
    if (!container) return;

    if (!transactions || transactions.length === 0) {
        const emptyIcon = window.FTIcons ? window.FTIcons.get("ledger") : "";
        container.innerHTML = `
            <div class="empty-state">
                <span class="empty-icon-box">${emptyIcon}</span>
                <strong>Nenhuma movimentação encontrada</strong>
                <p class="empty-msg">Use o formulário ao lado para anotar seu primeiro gasto ou entrada.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = transactions.map((tx) => buildTransactionItemHtml(tx, false)).join("");
}

function renderizarPreviaRecente(transactions) {
    const container = document.getElementById("recent-transactions-preview");
    if (!container) return;
    const isUnfiltered = !state.filters.search && !state.filters.type && !state.filters.category && !state.filters.tag && state.pagination.page === 1;
    if (!isUnfiltered && container.children.length > 0) return;

    if (!transactions || transactions.length === 0) {
        container.innerHTML = `<p class="empty-msg">Nenhuma movimentação anotada ainda. Toque em "+ Anotar Gasto" acima para começar.</p>`;
        return;
    }

    container.innerHTML = transactions.slice(0, 5).map((tx) => buildTransactionItemHtml(tx, true)).join("");
}

function renderizarBarraPaginacao() {
    const p = state.pagination;
    const btnPrev = document.getElementById("btn-prev-page");
    const btnNext = document.getElementById("btn-next-page");
    const indicator = document.getElementById("page-indicator");

    if (btnPrev) btnPrev.disabled = p.page <= 1;
    if (btnNext) btnNext.disabled = p.page >= p.total_pages;
    if (indicator) {
        indicator.textContent = `Página ${p.page} de ${p.total_pages} (${p.total_records} registro${p.total_records === 1 ? "" : "s"})`;
    }
}

function configurarFiltrosEPaginacao() {
    const inputSearch = document.getElementById("filter-search");
    const inputTag = document.getElementById("filter-tag");
    const selectCategory = document.getElementById("filter-category");
    const btnClear = document.getElementById("btn-clear-filters");
    const btnPrev = document.getElementById("btn-prev-page");
    const btnNext = document.getElementById("btn-next-page");

    let debounce = null;
    inputSearch?.addEventListener("input", (e) => {
        clearTimeout(debounce);
        debounce = setTimeout(() => {
            state.filters.search = e.target.value.trim();
            state.pagination.page = 1;
            buscarTransacoes();
        }, 250);
    });

    inputTag?.addEventListener("input", (e) => {
        clearTimeout(debounce);
        debounce = setTimeout(() => {
            state.filters.tag = e.target.value.trim();
            state.pagination.page = 1;
            buscarTransacoes();
        }, 250);
    });

    document.querySelectorAll(".filter-pill[data-filter-type]").forEach((pill) => {
        pill.addEventListener("click", () => {
            document.querySelectorAll(".filter-pill[data-filter-type]").forEach((p) => p.classList.remove("active"));
            pill.classList.add("active");
            state.filters.type = pill.getAttribute("data-filter-type") || "";
            state.pagination.page = 1;
            buscarTransacoes();
        });
    });

    selectCategory?.addEventListener("change", (e) => {
        state.filters.category = e.target.value;
        state.pagination.page = 1;
        buscarTransacoes();
    });

    btnClear?.addEventListener("click", () => {
        state.filters = { search: "", tag: "", type: "", category: "" };
        if (inputSearch) inputSearch.value = "";
        if (inputTag) inputTag.value = "";
        if (selectCategory) selectCategory.value = "";
        document.querySelectorAll(".filter-pill[data-filter-type]").forEach((p) => {
            p.classList.toggle("active", p.getAttribute("data-filter-type") === "");
        });
        state.pagination.page = 1;
        buscarTransacoes();
        showCyberToast("Filtros limpos.", "info");
    });

    btnPrev?.addEventListener("click", () => {
        if (state.pagination.page > 1) {
            state.pagination.page -= 1;
            buscarTransacoes();
        }
    });

    btnNext?.addEventListener("click", () => {
        if (state.pagination.page < state.pagination.total_pages) {
            state.pagination.page += 1;
            buscarTransacoes();
        }
    });
}

window.filtrarPorTag = function (tag) {
    state.filters.tag = tag;
    const inputTag = document.getElementById("filter-tag");
    if (inputTag) inputTag.value = tag;
    state.pagination.page = 1;
    ativarVisao("movimentos");
    buscarTransacoes();
    showCyberToast(`Filtrando pela etiqueta ${tag}`, "info");
};

// --- Resumo, HUD Interpretativo & Previsão ---
async function buscarResumoEPrevisao() {
    try {
        const res = await apiFetch(`/transactions/${state.userId}/summary`, { method: "GET" });
        if (!res.ok) throw new Error("Erro ao buscar resumo.");
        const summary = await res.json();
        state.summary = summary;
        renderizarHUD(summary);
        renderizarPrevisaoInteligente(summary.forecast);
        atualizarSimuladorCenarios();
        renderizarGraficoColunas();
    } catch (err) {
        if (err && err.status === 401) handleSessionExpired();
    }
}

function renderizarHUD(summary) {
    const elDeposits = document.getElementById("total-deposits");
    const elExpenses = document.getElementById("total-expenses");
    const elBalance = document.getElementById("net-balance");
    const depositsCount = document.getElementById("deposits-count");
    const expensesCount = document.getElementById("expenses-count");
    const balanceStatus = document.getElementById("balance-status");

    if (elDeposits) elDeposits.textContent = formatCurrency(summary.total_deposits);
    if (elExpenses) elExpenses.textContent = formatCurrency(summary.total_expenses);
    if (elBalance) elBalance.textContent = formatCurrency(summary.net_balance);

    const incN = summary.income_count ?? 0;
    const expN = summary.expense_count ?? 0;
    if (depositsCount) depositsCount.textContent = `${incN} entrada${incN === 1 ? "" : "s"}`;
    if (expensesCount) expensesCount.textContent = `${expN} gasto${expN === 1 ? "" : "s"}`;

    if (balanceStatus) {
        if (summary.net_balance > 0) {
            balanceStatus.textContent = "Você está no azul";
            balanceStatus.style.color = "var(--success-green)";
        } else if (summary.net_balance < 0) {
            balanceStatus.textContent = "Atenção: gastos acima das entradas";
            balanceStatus.style.color = "var(--danger-red)";
        } else {
            balanceStatus.textContent = "Entradas e gastos empatados";
            balanceStatus.style.color = "var(--text-secondary)";
        }
    }

    // Banner Interpretativo no topo do Início
    const banner = document.getElementById("welcome-banner");
    const healthLabel = document.getElementById("health-status-label");
    const healthIconSlot = document.getElementById("health-icon-slot");
    const summaryText = document.getElementById("welcome-summary-text");

    let statusKey = "positive";
    let iconKey = "healthGood";
    let statusTitle = "Contas em dia";
    let phrase = `Você tem ${formatCurrency(summary.net_balance)} disponíveis. Já entraram ${formatCurrency(summary.total_deposits)} e saíram ${formatCurrency(summary.total_expenses)}.`;

    if (summary.transactions_count === 0) {
        statusKey = "neutral";
        statusTitle = "Comece por aqui";
        phrase = "Você ainda não anotou nenhuma entrada ou gasto. Toque em '+ Anotar Gasto' ou '+ Anotar Entrada' abaixo.";
    } else if (summary.net_balance < 0) {
        statusKey = "critical";
        iconKey = "healthAlert";
        statusTitle = "Atenção ao saldo";
        phrase = `Seus gastos (${formatCurrency(summary.total_expenses)}) passaram do que entrou (${formatCurrency(summary.total_deposits)}). Vale revisar os gastos do mês.`;
    } else if (summary.total_deposits > 0 && summary.total_expenses > summary.total_deposits * 0.85) {
        statusKey = "warning";
        iconKey = "healthWarn";
        statusTitle = "Sinal amarelo";
        phrase = `Você já usou a maior parte do que entrou. Restam ${formatCurrency(summary.net_balance)} disponíveis no momento.`;
    }

    if (banner) {
        banner.classList.remove("status-positive", "status-warning", "status-critical");
        if (statusKey !== "neutral") banner.classList.add(`status-${statusKey}`);
    }
    if (healthLabel) healthLabel.textContent = statusTitle;
    if (healthIconSlot && window.FTIcons) healthIconSlot.innerHTML = window.FTIcons.get(iconKey);
    if (summaryText) summaryText.textContent = phrase;
}

function renderizarPrevisaoInteligente(forecast) {
    if (!forecast) return;
    const elProjected = document.getElementById("forecast-projected-balance");
    const elDailyExpense = document.getElementById("forecast-daily-expense");
    const elDailyIncome = document.getElementById("forecast-daily-income");
    const elSavingsRate = document.getElementById("forecast-savings-rate");
    const elAdvice = document.getElementById("forecast-message");
    const elBadge = document.getElementById("forecast-badge");

    if (elProjected) elProjected.textContent = formatCurrency(forecast.projected_balance_30d);
    if (elDailyExpense) elDailyExpense.textContent = formatCurrency(forecast.daily_average_expense);
    if (elDailyIncome) elDailyIncome.textContent = formatCurrency(forecast.daily_average_income);
    if (elSavingsRate) elSavingsRate.textContent = `${forecast.savings_rate.toFixed(1)}%`;
    if (elAdvice) elAdvice.textContent = forecast.message;

    if (elBadge) {
        elBadge.className = "forecast-badge";
        if (forecast.status === "positive") {
            elBadge.classList.add("badge-positive");
            elBadge.textContent = "Tendência Saudável";
        } else if (forecast.status === "critical") {
            elBadge.classList.add("badge-critical");
            elBadge.textContent = "Risco de Faltar";
        } else if (forecast.status === "warning") {
            elBadge.classList.add("badge-warning");
            elBadge.textContent = "Atenção aos Gastos";
        } else {
            elBadge.classList.add("badge-neutral");
            elBadge.textContent = "Poucos Dados";
        }
    }
}

function configurarSimuladorCenarios() {
    const slider = document.getElementById("sim-slider");
    const categorySelect = document.getElementById("sim-category");

    slider?.addEventListener("input", (e) => {
        const pctDisplay = document.getElementById("sim-pct-display");
        if (pctDisplay) pctDisplay.textContent = `${e.target.value}%`;
        atualizarSimuladorCenarios();
    });

    categorySelect?.addEventListener("change", atualizarSimuladorCenarios);
}

function atualizarSimuladorCenarios() {
    if (!state.summary || !state.summary.forecast) return;
    const slider = document.getElementById("sim-slider");
    const categorySelect = document.getElementById("sim-category");
    const elSavingsVal = document.getElementById("sim-savings-val");
    const elNewBalance = document.getElementById("sim-new-balance");

    const pctCut = slider ? parseFloat(slider.value) / 100 : 0.15;
    const selectedCat = categorySelect ? categorySelect.value : "all";

    let targetExpense = 0;
    if (selectedCat === "all") {
        targetExpense = state.summary.total_expenses;
    } else {
        const catItem = state.summary.categories.find((c) => c.category === selectedCat);
        targetExpense = catItem ? catItem.total_expense : 0;
    }

    const monthlyEconomy = targetExpense * pctCut;
    const newProjectedBalance = state.summary.forecast.projected_balance_30d + monthlyEconomy;
    if (elSavingsVal) elSavingsVal.textContent = `+ ${formatCurrency(monthlyEconomy)}`;
    if (elNewBalance) elNewBalance.textContent = `Novo saldo: ${formatCurrency(newProjectedBalance)}`;
}

// --- Formulário de Movimentação (Botões Visuais + Chips de Categoria) ---
function definirTipoFormulario(txType) {
    const select = document.getElementById("type");
    if (select) select.value = txType;
    document.querySelectorAll(".type-seg-btn[data-tx-type]").forEach((btn) => {
        btn.classList.toggle("active", btn.getAttribute("data-tx-type") === txType);
    });
}

function definirCategoriaFormulario(category) {
    const select = document.getElementById("category");
    if (select) select.value = category;
    document.querySelectorAll("#category-chips .cat-chip").forEach((chip) => {
        chip.classList.toggle("active", chip.getAttribute("data-cat") === category);
    });
}

function renderizarChipsCategorias() {
    const container = document.getElementById("category-chips");
    const select = document.getElementById("category");
    if (!container || !select) return;

    const active = select.value || "Alimentação";
    container.innerHTML = CATEGORIES.map((cat) => {
        const icon = window.FTIcons ? window.FTIcons.categoryIcon(cat) : "";
        return `
            <button type="button" class="cat-chip ${cat === active ? "active" : ""}" data-cat="${escapeHtml(cat)}">
                ${icon}
                <span>${escapeHtml(cat)}</span>
            </button>
        `;
    }).join("");

    container.querySelectorAll(".cat-chip").forEach((chip) => {
        chip.addEventListener("click", () => {
            definirCategoriaFormulario(chip.getAttribute("data-cat"));
        });
    });
}

function configurarFormularioTransacao() {
    document.querySelectorAll(".type-seg-btn[data-tx-type]").forEach((btn) => {
        btn.addEventListener("click", () => {
            definirTipoFormulario(btn.getAttribute("data-tx-type"));
        });
    });

    const form = document.getElementById("transaction-form");
    if (!form) return;

    form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const submitBtn = document.getElementById("btn-submit-tx");
        const originalHtml = submitBtn.innerHTML;
        submitBtn.disabled = true;
        submitBtn.textContent = "Salvando...";

        const payload = {
            type: document.getElementById("type").value,
            amount: parseFloat(document.getElementById("amount").value),
            description: document.getElementById("description").value.trim(),
            category: document.getElementById("category").value,
            tags: parseTagsInput(document.getElementById("tags")?.value || ""),
            due_date: document.getElementById("due_date")?.value || null,
            is_paid: document.getElementById("is_paid") ? document.getElementById("is_paid").checked : true,
            transaction_date: document.getElementById("transaction_date").value || new Date().toISOString().split("T")[0]
        };

        try {
            const res = await apiFetch("/transactions", getFetchOptions("POST", payload));
            const data = await res.json();
            if (!res.ok) throw new Error(data.detail || "Não foi possível salvar.");

            showCyberToast("Movimentação anotada com sucesso!", "success");
            form.reset();
            definirTipoFormulario("expense");
            definirCategoriaFormulario("Alimentação");
            document.getElementById("transaction_date").value = new Date().toISOString().split("T")[0];
            const isPaidCheck = document.getElementById("is_paid");
            if (isPaidCheck) isPaidCheck.checked = true;

            await carregarTodosOsDados();
        } catch (err) {
            if (err && err.status === 401) {
                handleSessionExpired();
            } else {
                showCyberToast(err.message || "Erro ao salvar movimentação.", "error");
            }
        } finally {
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalHtml;
        }
    });
}

// --- Orçamentos, Metas & Contas ---
async function carregarOrcamentos() {
    try {
        const res = await apiFetch(`/budgets/${state.userId}`, { method: "GET" });
        if (!res.ok) return;
        state.budgets = (await res.json()) || [];
        renderizarOrcamentos(state.budgets);
    } catch (_) {}
}

function renderizarOrcamentos(budgets) {
    const container = document.getElementById("budgets-list");
    if (!container) return;

    if (!budgets || budgets.length === 0) {
        container.innerHTML = `<p class="empty-msg">Nenhum limite de gasto criado ainda. Toque em "Definir Limite" se quiser controlar alguma categoria.</p>`;
        return;
    }

    const trashIcon = window.FTIcons ? window.FTIcons.get("trash") : "×";
    container.innerHTML = budgets.map((b) => {
        const pctClamped = Math.min(100, b.percentage_used);
        const remaining = b.monthly_limit - b.spent_this_month;
        const statusLabel = b.status === "exceeded" ? "Passou do limite" : b.status === "warning" ? "Perto do limite" : "Dentro do limite";
        const remainingText = remaining >= 0
            ? `Ainda restam ${formatCurrency(remaining)} neste mês.`
            : `Passou ${formatCurrency(Math.abs(remaining))} do limite combinado.`;

        return `
            <article class="budget-card">
                <div class="budget-card-header">
                    <strong>${escapeHtml(b.category)}</strong>
                    <div class="budget-actions">
                        <span class="budget-badge ${b.status}">${statusLabel}</span>
                        <button type="button" class="btn-mini-delete" onclick="removerOrcamento(${b.id})" aria-label="Remover limite de ${escapeHtml(b.category)}">${trashIcon}</button>
                    </div>
                </div>
                <div class="budget-progress-track">
                    <div class="budget-progress-fill ${b.status}" style="width: ${pctClamped}%;"></div>
                </div>
                <div class="budget-card-footer">
                    <span>Gasto: <strong class="privacy-value">${formatCurrency(b.spent_this_month)}</strong></span>
                    <span>Limite: <strong class="privacy-value">${formatCurrency(b.monthly_limit)}</strong></span>
                </div>
                <span class="budget-remaining" style="color: ${remaining >= 0 ? "var(--text-secondary)" : "var(--danger-red)"};">${remainingText}</span>
            </article>
        `;
    }).join("");
}

window.removerOrcamento = async function (id) {
    if (!confirm("Deseja remover este limite mensal?")) return;
    try {
        const res = await apiFetch(`/budgets/${id}`, getFetchOptions("DELETE"));
        if (!res.ok) throw new Error("Erro ao remover limite.");
        showCyberToast("Limite removido.", "success");
        await carregarOrcamentos();
    } catch (err) {
        showCyberToast(err.message, "error");
    }
};

async function carregarMetas() {
    try {
        const res = await apiFetch(`/goals/${state.userId}`, { method: "GET" });
        if (!res.ok) return;
        state.goals = (await res.json()) || [];
        renderizarMetas(state.goals);
    } catch (_) {}
}

function renderizarMetas(goals) {
    const container = document.getElementById("goals-list");
    if (!container) return;

    if (!goals || goals.length === 0) {
        container.innerHTML = `<p class="empty-msg">Nenhuma meta criada ainda. Toque em "Nova Meta" para começar a juntar dinheiro para um objetivo.</p>`;
        return;
    }

    const trashIcon = window.FTIcons ? window.FTIcons.get("trash") : "×";
    container.innerHTML = goals.map((g) => {
        const missing = Math.max(0, g.target_amount - g.current_amount);
        return `
            <article class="goal-card">
                <div class="goal-header">
                    <h4>${escapeHtml(g.title)}</h4>
                    <button type="button" class="btn-mini-delete" onclick="removerMeta(${g.id})" aria-label="Remover meta ${escapeHtml(g.title)}">${trashIcon}</button>
                </div>
                <div class="goal-progress-track">
                    <div class="goal-progress-fill" style="width: ${g.progress_percentage}%;"></div>
                </div>
                <div class="goal-stats">
                    <span class="privacy-value">${formatCurrency(g.current_amount)} de ${formatCurrency(g.target_amount)}</span>
                    <strong>${g.progress_percentage.toFixed(0)}%</strong>
                </div>
                <span class="section-tagline">${missing === 0 ? "Meta alcançada!" : `Faltam ${formatCurrency(missing)} para alcançar`}</span>
                <button type="button" class="btn-secondary btn-sm" onclick="abrirModalAporte(${g.id}, '${escapeHtml(g.title)}')">+ Guardar dinheiro</button>
            </article>
        `;
    }).join("");
}

window.removerMeta = async function (id) {
    if (!confirm("Deseja remover esta meta?")) return;
    try {
        const res = await apiFetch(`/goals/${id}`, getFetchOptions("DELETE"));
        if (!res.ok) throw new Error("Erro ao remover meta.");
        showCyberToast("Meta removida.", "success");
        await carregarMetas();
    } catch (err) {
        showCyberToast(err.message, "error");
    }
};

window.abrirModalAporte = function (id, title) {
    document.getElementById("deposit-goal-id").value = id;
    const titleEl = document.getElementById("deposit-goal-title");
    if (titleEl) titleEl.textContent = `Meta: ${title}`;
    abrirModal(document.getElementById("deposit-goal-modal"));
};

async function carregarContasAlertas() {
    try {
        const res = await apiFetch(`/transactions/${state.userId}/bills`, { method: "GET" });
        if (!res.ok) return;
        const data = await res.json();
        state.bills = data.bills || [];

        const pOverdue = document.getElementById("pill-overdue");
        const pToday = document.getElementById("pill-today");
        const pUpcoming = document.getElementById("pill-upcoming");
        if (pOverdue) pOverdue.textContent = `${data.overdue_count} atrasada${data.overdue_count === 1 ? "" : "s"}`;
        if (pToday) pToday.textContent = `${data.today_count} vence${data.today_count === 1 ? "" : "m"} hoje`;
        if (pUpcoming) pUpcoming.textContent = `${data.upcoming_count} próxima${data.upcoming_count === 1 ? "" : "s"}`;

        renderizarContasAlertas(state.bills);
    } catch (_) {}
}

function renderizarContasAlertas(bills) {
    const container = document.getElementById("bills-list");
    if (!container) return;

    if (!bills || bills.length === 0) {
        container.innerHTML = `<p class="empty-msg">Nenhuma conta com vencimento marcado no momento.</p>`;
        return;
    }

    container.innerHTML = bills.map((bill) => `
        <article class="bill-card status-${bill.status}">
            <div class="bill-header">
                <span class="bill-title">${escapeHtml(bill.description)}</span>
                <span class="bill-badge ${bill.status}">${escapeHtml(bill.label)}</span>
            </div>
            <div class="bill-body">
                <span class="bill-amount privacy-value text-${bill.type}">
                    ${bill.type === "income" ? "+" : "-"} ${formatCurrency(bill.amount)}
                </span>
                <span class="bill-date">${formatHumanDate(bill.due_date)}</span>
            </div>
            <div class="bill-actions">
                <span class="category-tag">${escapeHtml(bill.category)}</span>
                <button type="button" class="btn-toggle-paid" onclick="alternarStatusConta(${bill.id})">
                    ${bill.is_paid ? "Voltar para Pendente" : "Marcar como Paga"}
                </button>
            </div>
        </article>
    `).join("");
}

window.alternarStatusConta = async function (id) {
    try {
        const res = await apiFetch(`/transactions/${id}/toggle-paid`, getFetchOptions("PATCH"));
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || "Erro ao atualizar conta.");
        showCyberToast(data.message, "success");
        await Promise.all([carregarContasAlertas(), buscarTransacoes(), buscarResumoEPrevisao()]);
    } catch (err) {
        showCyberToast(err.message, "error");
    }
};

// --- Gráficos ---
function renderizarGraficoColunas() {
    const chartContainer = document.getElementById("column-chart");
    if (!chartContainer || !state.summary) return;
    const categories = state.summary.categories || [];
    if (categories.length === 0) {
        chartContainer.innerHTML = `<p class="empty-msg">Anote movimentações para ver como o dinheiro se divide por categoria.</p>`;
        return;
    }

    let chartData = [];
    if (state.chartMode === "expense") {
        chartData = categories.map((c) => ({ category: c.category, value: c.total_expense, type: "expense" })).filter((c) => c.value > 0);
    } else if (state.chartMode === "income") {
        chartData = categories.map((c) => ({ category: c.category, value: c.total_income, type: "income" })).filter((c) => c.value > 0);
    } else {
        chartData = categories.map((c) => ({ category: c.category, value: c.total_expense + c.total_income, type: "both" })).filter((c) => c.value > 0);
    }

    if (chartData.length === 0) {
        chartContainer.innerHTML = `<p class="empty-msg">Nenhum valor encontrado para este filtro.</p>`;
        return;
    }

    const maxValue = Math.max(...chartData.map((d) => d.value), 1);
    const totalVolume = chartData.reduce((acc, d) => acc + d.value, 0);

    chartContainer.innerHTML = chartData.map((d) => {
        const heightPct = Math.max(12, Math.round((d.value / maxValue) * 100));
        const sharePct = ((d.value / totalVolume) * 100).toFixed(0);
        return `
            <div class="chart-bar-wrapper">
                <span class="chart-val-top privacy-value">${formatCurrency(d.value)}</span>
                <div class="chart-bar-outer">
                    <div class="chart-bar ${d.type}" style="height: ${heightPct}%;">
                        <span class="chart-pct">${sharePct}%</span>
                    </div>
                </div>
                <span class="chart-bar-label">${escapeHtml(d.category)}</span>
            </div>
        `;
    }).join("");
}

function configurarAbasGrafico() {
    const tabs = document.querySelectorAll(".chart-tab");
    tabs.forEach((tab) => {
        tab.addEventListener("click", () => {
            tabs.forEach((t) => t.classList.remove("active"));
            tab.classList.add("active");
            state.chartMode = tab.dataset.mode || "all";
            renderizarGraficoColunas();
        });
    });
}

async function carregarEvolucaoPatrimonial() {
    try {
        const res = await apiFetch(`/transactions/${state.userId}/timeline?days=30`, { method: "GET" });
        if (!res.ok) return;
        const data = await res.json();
        state.timelineData = data;
        const balBadge = document.getElementById("timeline-current-balance");
        if (balBadge) balBadge.textContent = `Saldo: ${formatCurrency(data.ending_balance)}`;
        renderGraficoLinhaTempo(data.points);
    } catch (_) {}
}

function renderGraficoLinhaTempo(points) {
    const canvas = document.getElementById("timelineChart");
    if (!canvas || !window.Chart) return;
    if (state.timelineChartInstance) state.timelineChartInstance.destroy();
    if (!points || points.length === 0) return;

    const styles = getComputedStyle(document.body);
    const accentColor = styles.getPropertyValue("--accent-primary").trim() || "#2dd4bf";
    const textColor = styles.getPropertyValue("--text-secondary").trim() || "#94a3b8";

    const ctx = canvas.getContext("2d");
    state.timelineChartInstance = new window.Chart(ctx, {
        type: "line",
        data: {
            labels: points.map((p) => formatHumanDate(p.date)),
            datasets: [{
                label: "Saldo",
                data: points.map((p) => p.cumulative_balance),
                borderColor: accentColor,
                backgroundColor: "rgba(45, 212, 191, 0.14)",
                borderWidth: 3,
                fill: true,
                tension: 0.3,
                pointRadius: 3
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: (context) => `Saldo: ${formatCurrency(context.raw)}`
                    }
                }
            },
            scales: {
                x: { ticks: { color: textColor, maxTicksLimit: 6 } },
                y: {
                    ticks: {
                        color: textColor,
                        callback: (value) => formatCurrency(value)
                    }
                }
            }
        }
    });
}

// --- Exportação CSV / JSON ---
function configurarExportacao() {
    const downloadCsv = async () => {
        try {
            showCyberToast("Preparando planilha...", "info");
            const res = await apiFetch(`/transactions/${state.userId}/export?format=csv`, { method: "GET" });
            if (!res.ok) throw new Error("Erro ao gerar planilha.");
            const blob = await res.blob();
            baixarArquivo(blob, `finance_tracker_${new Date().toISOString().slice(0, 10)}.csv`);
            showCyberToast("Planilha baixada!", "success");
        } catch (err) {
            showCyberToast(err.message, "error");
        }
    };

    document.getElementById("btn-export-csv")?.addEventListener("click", downloadCsv);
    document.getElementById("btn-settings-csv")?.addEventListener("click", downloadCsv);

    document.getElementById("btn-export-json")?.addEventListener("click", async () => {
        try {
            const res = await apiFetch(`/transactions/${state.userId}/export?format=json`, { method: "GET" });
            if (!res.ok) throw new Error("Erro ao exportar JSON.");
            const data = await res.json();
            const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
            baixarArquivo(blob, `finance_tracker_${new Date().toISOString().slice(0, 10)}.json`);
            showCyberToast("Arquivo JSON baixado!", "success");
        } catch (err) {
            showCyberToast(err.message, "error");
        }
    });
}

function baixarArquivo(blob, filename) {
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
}

// --- Modais & Guia Introdutório ---
function abrirModal(modal) {
    if (modal) modal.classList.remove("hidden");
}

function fecharModal(modal) {
    if (modal) modal.classList.add("hidden");
}

function configurarModais() {
    const editModal = document.getElementById("edit-modal");
    const confirmModal = document.getElementById("confirm-modal");
    const budgetModal = document.getElementById("budget-modal");
    const goalModal = document.getElementById("goal-modal");
    const depositGoalModal = document.getElementById("deposit-goal-modal");

    document.getElementById("btn-open-budget-modal")?.addEventListener("click", () => abrirModal(budgetModal));
    document.getElementById("btn-open-goal-modal")?.addEventListener("click", () => abrirModal(goalModal));

    document.getElementById("btn-close-edit-modal")?.addEventListener("click", () => fecharModal(editModal));
    document.getElementById("btn-cancel-edit")?.addEventListener("click", () => fecharModal(editModal));
    document.getElementById("btn-close-confirm-modal")?.addEventListener("click", () => fecharModal(confirmModal));
    document.getElementById("btn-confirm-cancel")?.addEventListener("click", () => fecharModal(confirmModal));
    document.getElementById("btn-close-budget-modal")?.addEventListener("click", () => fecharModal(budgetModal));
    document.getElementById("btn-cancel-budget")?.addEventListener("click", () => fecharModal(budgetModal));
    document.getElementById("btn-close-goal-modal")?.addEventListener("click", () => fecharModal(goalModal));
    document.getElementById("btn-cancel-goal")?.addEventListener("click", () => fecharModal(goalModal));
    document.getElementById("btn-close-deposit-goal-modal")?.addEventListener("click", () => fecharModal(depositGoalModal));
    document.getElementById("btn-cancel-deposit-goal")?.addEventListener("click", () => fecharModal(depositGoalModal));

    document.getElementById("edit-transaction-form")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const id = document.getElementById("edit-id").value;
        const payload = {
            type: document.getElementById("edit-type").value,
            amount: parseFloat(document.getElementById("edit-amount").value),
            description: document.getElementById("edit-description").value.trim(),
            category: document.getElementById("edit-category").value,
            tags: parseTagsInput(document.getElementById("edit-tags")?.value || ""),
            due_date: document.getElementById("edit-due-date")?.value || null,
            is_paid: document.getElementById("edit-is-paid") ? document.getElementById("edit-is-paid").checked : true,
            transaction_date: document.getElementById("edit-date").value
        };

        try {
            const res = await apiFetch(`/transactions/${id}`, getFetchOptions("PUT", payload));
            const data = await res.json();
            if (!res.ok) throw new Error(data.detail || "Erro ao atualizar.");
            showCyberToast("Alterações salvas!", "success");
            fecharModal(editModal);
            await carregarTodosOsDados();
        } catch (err) {
            showCyberToast(err.message, "error");
        }
    });

    document.getElementById("btn-confirm-delete")?.addEventListener("click", async () => {
        if (!state.pendingDeleteTxId) return;
        try {
            const res = await apiFetch(`/transactions/${state.pendingDeleteTxId}`, getFetchOptions("DELETE"));
            if (!res.ok) throw new Error("Erro ao apagar.");
            showCyberToast("Movimentação apagada.", "success");
            fecharModal(confirmModal);
            state.pendingDeleteTxId = null;
            await carregarTodosOsDados();
        } catch (err) {
            showCyberToast(err.message, "error");
        }
    });

    document.getElementById("budget-form")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const payload = {
            category: document.getElementById("budget-category").value,
            monthly_limit: parseFloat(document.getElementById("budget-limit").value)
        };
        try {
            const res = await apiFetch("/budgets", getFetchOptions("POST", payload));
            const data = await res.json();
            if (!res.ok) throw new Error(data.detail || "Erro ao salvar limite.");
            showCyberToast(`Limite para ${payload.category} salvo!`, "success");
            document.getElementById("budget-form").reset();
            fecharModal(budgetModal);
            await carregarOrcamentos();
        } catch (err) {
            showCyberToast(err.message, "error");
        }
    });

    document.getElementById("goal-form")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const payload = {
            title: document.getElementById("goal-title").value.trim(),
            target_amount: parseFloat(document.getElementById("goal-target").value),
            current_amount: parseFloat(document.getElementById("goal-current").value || 0),
            target_date: document.getElementById("goal-date").value || null
        };
        try {
            const res = await apiFetch("/goals", getFetchOptions("POST", payload));
            const data = await res.json();
            if (!res.ok) throw new Error(data.detail || "Erro ao criar meta.");
            showCyberToast(`Meta "${payload.title}" criada!`, "success");
            document.getElementById("goal-form").reset();
            fecharModal(goalModal);
            await carregarMetas();
        } catch (err) {
            showCyberToast(err.message, "error");
        }
    });

    document.getElementById("deposit-goal-form")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const id = document.getElementById("deposit-goal-id").value;
        const addAmount = parseFloat(document.getElementById("deposit-goal-amount").value);
        try {
            const res = await apiFetch(`/goals/${id}`, getFetchOptions("PUT", { add_amount: addAmount }));
            const data = await res.json();
            if (!res.ok) throw new Error(data.detail || "Erro ao registrar valor.");
            showCyberToast(`Valor de ${formatCurrency(addAmount)} adicionado à meta!`, "success");
            document.getElementById("deposit-goal-form").reset();
            fecharModal(depositGoalModal);
            await carregarMetas();
        } catch (err) {
            showCyberToast(err.message, "error");
        }
    });
}

window.abrirModalEdicao = function (id) {
    const tx = state.transactions.find((t) => t.id === id);
    if (!tx) return;
    document.getElementById("edit-id").value = tx.id;
    document.getElementById("edit-type").value = tx.type;
    document.getElementById("edit-amount").value = tx.amount;
    document.getElementById("edit-description").value = tx.description;
    document.getElementById("edit-category").value = tx.category;
    document.getElementById("edit-date").value = tx.transaction_date;
    const editDue = document.getElementById("edit-due-date");
    if (editDue) editDue.value = tx.due_date || "";
    const editPaid = document.getElementById("edit-is-paid");
    if (editPaid) editPaid.checked = tx.is_paid !== false;
    const editTags = document.getElementById("edit-tags");
    if (editTags) editTags.value = Array.isArray(tx.tags) ? tx.tags.map((t) => (t.startsWith("#") ? t : `#${t}`)).join(" ") : "";
    abrirModal(document.getElementById("edit-modal"));
};

window.solicitarExclusao = function (id) {
    state.pendingDeleteTxId = id;
    abrirModal(document.getElementById("confirm-modal"));
};

// --- Guia Introdutório (3 Passos) ---
function renderOnboardingStep(step) {
    state.onboardingStep = step;
    [1, 2, 3].forEach((n) => {
        document.getElementById(`onboarding-step-${n}`)?.classList.toggle("hidden", n !== step);
        const dot = document.querySelector(`[data-step-dot="${n}"]`);
        if (dot) dot.classList.toggle("active", n <= step);
    });
    const prevBtn = document.getElementById("btn-onboarding-prev");
    const nextBtn = document.getElementById("btn-onboarding-next");
    if (prevBtn) prevBtn.classList.toggle("hidden", step === 1);
    if (nextBtn) nextBtn.textContent = step === 3 ? "Começar a usar" : "Próximo";
}

function configurarOnboarding() {
    const modal = document.getElementById("onboarding-modal");
    const closeAndSave = () => {
        localStorage.setItem("ft_onboarding_done", "true");
        fecharModal(modal);
    };

    document.getElementById("btn-open-guide")?.addEventListener("click", () => {
        renderOnboardingStep(1);
        abrirModal(modal);
    });
    document.getElementById("btn-settings-guide")?.addEventListener("click", () => {
        renderOnboardingStep(1);
        abrirModal(modal);
    });
    document.getElementById("btn-close-onboarding")?.addEventListener("click", closeAndSave);
    document.getElementById("btn-onboarding-skip")?.addEventListener("click", closeAndSave);
    document.getElementById("btn-onboarding-prev")?.addEventListener("click", () => {
        if (state.onboardingStep > 1) renderOnboardingStep(state.onboardingStep - 1);
    });
    document.getElementById("btn-onboarding-next")?.addEventListener("click", () => {
        if (state.onboardingStep < 3) {
            renderOnboardingStep(state.onboardingStep + 1);
        } else {
            closeAndSave();
        }
    });
}

function verificarPrimeiroAcesso() {
    if (localStorage.getItem("ft_onboarding_done") !== "true") {
        renderOnboardingStep(1);
        abrirModal(document.getElementById("onboarding-modal"));
    }
}

// --- Voz & Notificações Push / PWA ---
function configurarComandosVoz() {
    if (!window.VoiceInput) return;
    window.VoiceInput.init({
        buttonIds: ["btn-voice-command", "btn-quick-voice"],
        statusId: "voice-status-banner",
        onToast: showCyberToast,
        onParsed: (parsed) => {
            ativarVisao("movimentos");
            definirTipoFormulario(parsed.type);
            definirCategoriaFormulario(parsed.category);
            if (parsed.amount) document.getElementById("amount").value = parsed.amount;
            if (parsed.description) document.getElementById("description").value = parsed.description;
            showCyberToast(`Entendido: ${parsed.description}. Confira e toque em Salvar.`, "success");
        }
    });
}

function inicializarPWA() {
    if ("serviceWorker" in navigator) {
        window.addEventListener("load", () => {
            navigator.serviceWorker.register("/sw.js").catch((err) => {
                console.warn("[PWA] Service Worker indisponível:", err);
            });
        });
    }
}

function configurarNotificacoesPush() {
    const btnPush = document.getElementById("btn-push-toggle");
    const btnReq = document.getElementById("btn-request-notification-perm");
    const pushLabel = document.getElementById("push-label");
    const pushIcon = document.getElementById("push-icon");

    const atualizarEstado = () => {
        if (!("Notification" in window)) {
            if (btnPush) btnPush.disabled = true;
            if (pushLabel) pushLabel.textContent = "Não disponível neste aparelho";
            return;
        }
        const granted = Notification.permission === "granted";
        if (pushIcon && window.FTIcons) pushIcon.innerHTML = window.FTIcons.get(granted ? "bell" : "bellOff");
        if (pushLabel) pushLabel.textContent = granted ? "Lembretes ativos" : "Ativar lembretes";
        if (btnReq) {
            btnReq.textContent = granted ? "Lembretes ativos" : "Ativar lembretes";
            btnReq.disabled = granted;
        }
    };

    atualizarEstado();

    const solicitar = async () => {
        if (!("Notification" in window)) return;
        try {
            const perm = await Notification.requestPermission();
            atualizarEstado();
            if (perm === "granted") {
                showCyberToast("Lembretes ativados neste aparelho!", "success");
            } else {
                showCyberToast("Permissão de lembretes recusada no navegador.", "warning");
            }
        } catch (_) {}
    };

    btnPush?.addEventListener("click", solicitar);
    btnReq?.addEventListener("click", solicitar);
}
