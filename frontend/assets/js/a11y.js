/**
 * MÓDULO DE ACESSIBILIDADE & CONFORTO VISUAL (WCAG 2.1 AA/AAA) — FINANCETRACKER 4.0
 * Centraliza:
 * - Temas (obsidian, light, contrast)
 * - Tamanho de texto (normal, large, xlarge)
 * - Modo Simples (simple-mode)
 * - Leitura em voz alta (Text-to-Speech em pt-BR)
 * - Focus Trap em modais, Anunciador ARIA Live e Atalhos de Teclado
 */

window.A11y = (function () {
    const VALID_THEMES = ["obsidian", "light", "contrast"];
    const VALID_FONTS = ["normal", "large", "xlarge"];
    const FONT_LABELS = { normal: "Letra A", large: "Letra A+", xlarge: "Letra A++" };
    const THEME_LABELS = { obsidian: "Escuro", light: "Claro", contrast: "Alto Contraste" };

    let lastFocusedElement = null;

    function getTheme() {
        const stored = localStorage.getItem("ft_theme") || localStorage.getItem("theme");
        if (stored === "clean" || stored === "cyberpunk") return "obsidian";
        return VALID_THEMES.includes(stored) ? stored : "obsidian";
    }

    function applyTheme(theme) {
        const safe = VALID_THEMES.includes(theme) ? theme : "obsidian";
        localStorage.setItem("ft_theme", safe);
        if (safe === "obsidian") {
            document.body.removeAttribute("data-theme");
        } else {
            document.body.setAttribute("data-theme", safe);
        }
        document.querySelectorAll("[data-theme-choice]").forEach((btn) => {
            btn.classList.toggle("active", btn.getAttribute("data-theme-choice") === safe);
        });
        const metaTheme = document.querySelector('meta[name="theme-color"]');
        if (metaTheme) {
            metaTheme.setAttribute("content", safe === "light" ? "#0f766e" : safe === "contrast" ? "#000000" : "#2dd4bf");
        }
        return safe;
    }

    function cycleTheme() {
        const current = getTheme();
        const next = VALID_THEMES[(VALID_THEMES.indexOf(current) + 1) % VALID_THEMES.length];
        return applyTheme(next);
    }

    function getFontSize() {
        const stored = localStorage.getItem("ft_font_size");
        return VALID_FONTS.includes(stored) ? stored : "normal";
    }

    function applyFontSize(size) {
        const safe = VALID_FONTS.includes(size) ? size : "normal";
        localStorage.setItem("ft_font_size", safe);
        if (safe === "normal") {
            document.documentElement.removeAttribute("data-font-size");
        } else {
            document.documentElement.setAttribute("data-font-size", safe);
        }
        document.querySelectorAll("[data-font-choice]").forEach((btn) => {
            btn.classList.toggle("active", btn.getAttribute("data-font-choice") === safe);
        });
        const headerLabel = document.getElementById("header-font-label");
        if (headerLabel) headerLabel.textContent = FONT_LABELS[safe];
        return safe;
    }

    function cycleFontSize() {
        const current = getFontSize();
        const next = VALID_FONTS[(VALID_FONTS.indexOf(current) + 1) % VALID_FONTS.length];
        return applyFontSize(next);
    }

    function getSimpleMode() {
        return localStorage.getItem("ft_simple_mode") === "true";
    }

    function applySimpleMode(enabled) {
        const active = Boolean(enabled);
        localStorage.setItem("ft_simple_mode", active ? "true" : "false");
        document.body.classList.toggle("simple-mode", active);

        const toggleBtn = document.getElementById("btn-simple-mode-toggle");
        const label = document.getElementById("simple-mode-label");
        const onboardingBtn = document.getElementById("onboarding-simple-btn");
        if (toggleBtn) toggleBtn.setAttribute("aria-pressed", active ? "true" : "false");
        if (label) label.textContent = active ? "Ativado (Simples)" : "Desativado (Completo)";
        if (onboardingBtn) onboardingBtn.textContent = active ? "Ativado" : "Ativar";
        return active;
    }

    function applyStoredPreferences() {
        applyTheme(getTheme());
        applyFontSize(getFontSize());
        applySimpleMode(getSimpleMode());
    }

    // --- Leitura em Voz Alta (Text-to-Speech) ---
    function isSpeaking() {
        return "speechSynthesis" in window && window.speechSynthesis.speaking;
    }

    function stopSpeaking() {
        if ("speechSynthesis" in window) {
            window.speechSynthesis.cancel();
        }
    }

    function speak(text, { onStart, onEnd } = {}) {
        if (!("speechSynthesis" in window)) {
            return false;
        }
        stopSpeaking();
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = "pt-BR";
        utter.rate = 0.92; // Ritmo confortável para idosos
        utter.pitch = 1.0;

        const voices = window.speechSynthesis.getVoices();
        const ptVoice = voices.find((v) => v.lang && v.lang.toLowerCase().startsWith("pt-br"))
            || voices.find((v) => v.lang && v.lang.toLowerCase().startsWith("pt"));
        if (ptVoice) utter.voice = ptVoice;

        utter.onstart = () => {
            if (typeof onStart === "function") onStart();
        };
        utter.onend = () => {
            if (typeof onEnd === "function") onEnd();
        };
        utter.onerror = () => {
            if (typeof onEnd === "function") onEnd();
        };
        window.speechSynthesis.speak(utter);
        return true;
    }

    // --- Anunciador ARIA Live ---
    function announceToScreenReader(message) {
        const announcer = document.getElementById("a11y-announcer");
        if (!announcer) return;
        announcer.textContent = "";
        setTimeout(() => {
            announcer.textContent = message;
        }, 50);
    }

    // --- Focus Trap em Modais ---
    function getFocusableElements(container) {
        if (!container) return [];
        return Array.from(
            container.querySelectorAll(
                'button:not([disabled]), [href], input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
            )
        ).filter((el) => el.offsetParent !== null);
    }

    function trapModalFocus(modal) {
        lastFocusedElement = document.activeElement;
        const focusable = getFocusableElements(modal);
        if (focusable.length > 0) {
            setTimeout(() => focusable[0].focus(), 40);
        }
    }

    function releaseModalFocus() {
        if (lastFocusedElement && typeof lastFocusedElement.focus === "function") {
            setTimeout(() => lastFocusedElement.focus(), 40);
            lastFocusedElement = null;
        }
    }

    function initFocusTrap() {
        document.addEventListener("keydown", (e) => {
            const activeModal = document.querySelector(".modal-overlay:not(.hidden)");
            if (!activeModal) return;

            if (e.key === "Escape") {
                e.preventDefault();
                activeModal.classList.add("hidden");
                releaseModalFocus();
                announceToScreenReader("Janela fechada.");
                return;
            }

            if (e.key !== "Tab") return;
            const focusable = getFocusableElements(activeModal);
            if (focusable.length === 0) return;

            const firstEl = focusable[0];
            const lastEl = focusable[focusable.length - 1];
            if (e.shiftKey) {
                if (document.activeElement === firstEl || !activeModal.contains(document.activeElement)) {
                    e.preventDefault();
                    lastEl.focus();
                }
            } else if (document.activeElement === lastEl || !activeModal.contains(document.activeElement)) {
                e.preventDefault();
                firstEl.focus();
            }
        });

        const observer = new MutationObserver((mutations) => {
            mutations.forEach((m) => {
                if (m.type === "attributes" && m.attributeName === "class") {
                    const target = m.target;
                    if (target.classList.contains("modal-overlay")) {
                        if (!target.classList.contains("hidden")) {
                            trapModalFocus(target);
                        } else {
                            releaseModalFocus();
                        }
                    }
                }
            });
        });

        document.querySelectorAll(".modal-overlay").forEach((modal) => {
            observer.observe(modal, { attributes: true, attributeFilter: ["class"] });
        });
    }

    function initKeyboardShortcuts({ onNewTransaction, onFocusSearch } = {}) {
        document.addEventListener("keydown", (e) => {
            const tag = (e.target.tagName || "").toUpperCase();
            const isTyping = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || e.target.isContentEditable;
            if (isTyping || e.ctrlKey || e.metaKey || e.altKey) return;

            const activeModal = document.querySelector(".modal-overlay:not(.hidden)");
            if (activeModal) return;

            if (e.key === "n" || e.key === "N") {
                e.preventDefault();
                if (typeof onNewTransaction === "function") onNewTransaction();
                announceToScreenReader("Formulário de movimentação aberto.");
            } else if (e.key === "/" || e.key === "f" || e.key === "F") {
                e.preventDefault();
                if (typeof onFocusSearch === "function") onFocusSearch();
                announceToScreenReader("Campo de busca focado.");
            }
        });
    }

    document.addEventListener("DOMContentLoaded", applyStoredPreferences);

    return {
        FONT_LABELS,
        THEME_LABELS,
        getTheme,
        applyTheme,
        cycleTheme,
        getFontSize,
        applyFontSize,
        cycleFontSize,
        getSimpleMode,
        applySimpleMode,
        applyStoredPreferences,
        speak,
        stopSpeaking,
        isSpeaking,
        announce: announceToScreenReader,
        initFocusTrap,
        initKeyboardShortcuts,
        trapModalFocus,
        releaseModalFocus
    };
})();
