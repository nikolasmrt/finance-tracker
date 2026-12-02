/**
 * SISTEMA DE SÍMBOLOS PRÓPRIOS EM VETOR SVG — FINANCETRACKER 4.0
 * Geometria exclusiva, leitura clara em qualquer tamanho e suporte completo a temas.
 */
window.FTIcons = (function () {
    const BASE_ATTRS = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';

    const ICONS = {
        // Emblema da marca: bússola + escudo financeiro geométrico
        brandMark: `<svg viewBox="0 0 36 36" fill="none" aria-hidden="true">
            <path d="M18 3L30 8.5V17.5C30 25.1 24.8 30.8 18 33C11.2 30.8 6 25.1 6 17.5V8.5L18 3Z" fill="currentColor" fill-opacity="0.12" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
            <path d="M18 9.5L21.8 17.2L18 25.5L14.2 17.2L18 9.5Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
            <circle cx="18" cy="17.5" r="2.2" fill="currentColor"/>
        </svg>`,

        // Símbolos do HUD
        inflow: `<svg ${BASE_ATTRS}><circle cx="12" cy="12" r="9"/><path d="M12 16V8"/><path d="M8.5 11.5L12 8l3.5 3.5"/></svg>`,
        outflow: `<svg ${BASE_ATTRS}><circle cx="12" cy="12" r="9"/><path d="M12 8v8"/><path d="M8.5 12.5L12 16l3.5-3.5"/></svg>`,
        balance: `<svg ${BASE_ATTRS}><rect x="3.5" y="5.5" width="17" height="13" rx="3"/><path d="M3.5 10h17"/><circle cx="16" cy="14" r="1.4" fill="currentColor" stroke="none"/></svg>`,
        healthGood: `<svg ${BASE_ATTRS}><path d="M12 3l7 3v5.5c0 4.6-3 8.2-7 9.5-4-1.3-7-4.9-7-9.5V6l7-3z"/><path d="M9 12.2l2.1 2.1L15.5 10"/></svg>`,
        healthWarn: `<svg ${BASE_ATTRS}><path d="M12 4L3.5 19h17L12 4z"/><path d="M12 10v4"/><circle cx="12" cy="16.8" r="0.9" fill="currentColor" stroke="none"/></svg>`,
        healthAlert: `<svg ${BASE_ATTRS}><circle cx="12" cy="12" r="9"/><path d="M12 8v5"/><circle cx="12" cy="16.2" r="0.9" fill="currentColor" stroke="none"/></svg>`,

        // Navegação (4 áreas)
        home: `<svg ${BASE_ATTRS}><path d="M4 10.5L12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19v-8.5z"/><path d="M9.5 20.5V14h5v6.5"/></svg>`,
        ledger: `<svg ${BASE_ATTRS}><rect x="5" y="4" width="14" height="16" rx="2.5"/><path d="M8.5 9h7"/><path d="M8.5 13h7"/><path d="M8.5 17h4.5"/></svg>`,
        plan: `<svg ${BASE_ATTRS}><path d="M4 19.5h16"/><path d="M7 16V11"/><path d="M12 16V7"/><path d="M17 16V4.5"/></svg>`,
        settings: `<svg ${BASE_ATTRS}><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08A1.65 1.65 0 0 0 10 3.09V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,

        // Ações e Acessibilidade
        plus: `<svg ${BASE_ATTRS}><path d="M12 5v14"/><path d="M5 12h14"/></svg>`,
        mic: `<svg ${BASE_ATTRS}><rect x="9" y="3.5" width="6" height="10.5" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0"/><path d="M12 18v3"/><path d="M9 21h6"/></svg>`,
        speaker: `<svg ${BASE_ATTRS}><path d="M11 5L6.5 9H3.5v6h3L11 19V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 6a8.5 8.5 0 0 1 0 12"/></svg>`,
        eyeOpen: `<svg ${BASE_ATTRS}><path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z"/><circle cx="12" cy="12" r="2.8"/></svg>`,
        eyeClosed: `<svg ${BASE_ATTRS}><path d="M3 3l18 18"/><path d="M10.6 6.2A9.8 9.8 0 0 1 12 6c6 0 9.5 6 9.5 6a16.4 16.4 0 0 1-3.1 3.9"/><path d="M6.3 7.8C3.8 9.7 2.5 12 2.5 12s3.5 6 9.5 6c1.5 0 2.9-.3 4.1-.9"/></svg>`,
        textSize: `<svg ${BASE_ATTRS}><path d="M4 18L9.5 6L15 18"/><path d="M5.8 14h7.4"/><path d="M18 10v8"/><path d="M15.5 14h5"/></svg>`,
        contrast: `<svg ${BASE_ATTRS}><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 0 0 18V3z" fill="currentColor" stroke="none"/></svg>`,
        simpleMode: `<svg ${BASE_ATTRS}><rect x="3" y="7" width="18" height="10" rx="5"/><circle cx="16" cy="12" r="3" fill="currentColor" stroke="none"/></svg>`,
        guide: `<svg ${BASE_ATTRS}><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 0 1 4.8.8c0 1.7-2.3 2.1-2.3 3.7"/><circle cx="12" cy="17.2" r="0.9" fill="currentColor" stroke="none"/></svg>`,
        bell: `<svg ${BASE_ATTRS}><path d="M18 8.5a6 6 0 1 0-12 0c0 6-2.5 7.5-2.5 7.5h17S18 14.5 18 8.5z"/><path d="M10.3 19.5a2 2 0 0 0 3.4 0"/></svg>`,
        bellOff: `<svg ${BASE_ATTRS}><path d="M3 3l18 18"/><path d="M18 8.5a6 6 0 0 0-8.6-5.4"/><path d="M6 10c0 4.5-2.5 6-2.5 6h12"/><path d="M10.3 19.5a2 2 0 0 0 3.4 0"/></svg>`,
        search: `<svg ${BASE_ATTRS}><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>`,
        edit: `<svg ${BASE_ATTRS}><path d="M14.5 5.5l4 4L8 20H4v-4L14.5 5.5z"/><path d="M12.5 7.5l4 4"/></svg>`,
        trash: `<svg ${BASE_ATTRS}><path d="M4.5 7h15"/><path d="M9.5 7V4.5h5V7"/><path d="M7 7l1 12.5h8L17 7"/></svg>`,
        check: `<svg ${BASE_ATTRS}><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`,
        logout: `<svg ${BASE_ATTRS}><path d="M10 17l5-5-5-5"/><path d="M15 12H4"/><path d="M14 4h4.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H14"/></svg>`,
        download: `<svg ${BASE_ATTRS}><path d="M12 4.5v10.5"/><path d="M8 11.5l4 4 4-4"/><path d="M4.5 19.5h15"/></svg>`,
        calendar: `<svg ${BASE_ATTRS}><rect x="4" y="5.5" width="16" height="14.5" rx="2.5"/><path d="M8 3.5v4"/><path d="M16 3.5v4"/><path d="M4 10h16"/></svg>`,
        wifiOff: `<svg ${BASE_ATTRS}><path d="M3 3l18 18"/><path d="M5 10.5a11 11 0 0 1 5.2-2.7"/><path d="M14.8 7.8a11 11 0 0 1 4.2 2.7"/><path d="M8.5 14.2a6 6 0 0 1 7 0"/><circle cx="12" cy="18.2" r="1" fill="currentColor" stroke="none"/></svg>`,
        refresh: `<svg ${BASE_ATTRS}><path d="M20 11a8 8 0 0 0-14.5-4.2L4 8.5"/><path d="M4 4.5v4h4"/><path d="M4 13a8 8 0 0 0 14.5 4.2L20 15.5"/><path d="M20 19.5v-4h-4"/></svg>`,
        shield: `<svg ${BASE_ATTRS}><path d="M12 3l7 3v5.5c0 4.6-3 8.2-7 9.5-4-1.3-7-4.9-7-9.5V6l7-3z"/><path d="M12 8.5v5"/><path d="M9.5 11h5"/></svg>`,
        arrowRight: `<svg ${BASE_ATTRS}><path d="M5 12h14"/><path d="M13.5 6.5L19 12l-5.5 5.5"/></svg>`,
        target: `<svg ${BASE_ATTRS}><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/></svg>`,
        star: `<svg ${BASE_ATTRS}><path d="M12 3.5l2.5 5.2 5.7.8-4.1 4 1 5.7-5.1-2.7-5.1 2.7 1-5.7-4.1-4 5.7-.8L12 3.5z"/></svg>`,

        // Símbolos próprios para as 9 categorias financeiras
        catTrabalho: `<svg ${BASE_ATTRS}><rect x="4" y="7" width="16" height="12" rx="2.5"/><path d="M9 7V5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 5v2"/><path d="M4 12h16"/></svg>`,
        catAlimentacao: `<svg ${BASE_ATTRS}><path d="M7 4v7a2.5 2.5 0 0 0 5 0V4"/><path d="M9.5 4v16"/><path d="M16 4v16"/><path d="M16 4c2.2 0 3 2.2 3 5h-3"/></svg>`,
        catMoradia: `<svg ${BASE_ATTRS}><path d="M4 11l8-6.5L20 11v8.5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V11z"/><path d="M9.5 20.5v-6h5v6"/></svg>`,
        catTransporte: `<svg ${BASE_ATTRS}><rect x="4.5" y="6" width="15" height="10" rx="3"/><path d="M4.5 12h15"/><circle cx="8" cy="16" r="1.2" fill="currentColor" stroke="none"/><circle cx="16" cy="16" r="1.2" fill="currentColor" stroke="none"/><path d="M7 16v2.5M17 16v2.5"/></svg>`,
        catEstudo: `<svg ${BASE_ATTRS}><path d="M4 6.5A2.5 2.5 0 0 1 6.5 4H12v15H6.5A2.5 2.5 0 0 0 4 21V6.5z"/><path d="M20 6.5A2.5 2.5 0 0 0 17.5 4H12v15h5.5a2.5 2.5 0 0 1 2.5 2V6.5z"/></svg>`,
        catLazer: `<svg ${BASE_ATTRS}><circle cx="12" cy="12" r="8.5"/><path d="M8.5 14.5c1 1.5 2.2 2 3.5 2s2.5-.5 3.5-2"/><circle cx="9" cy="10" r="1" fill="currentColor" stroke="none"/><circle cx="15" cy="10" r="1" fill="currentColor" stroke="none"/></svg>`,
        catSaude: `<svg ${BASE_ATTRS}><path d="M12 20s-7-4.5-7-9.8A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 7 3.2C19 15.5 12 20 12 20z"/><path d="M12 10.5v4"/><path d="M10 12.5h4"/></svg>`,
        catInvestimentos: `<svg ${BASE_ATTRS}><path d="M4 17l5.5-5.5 4 3.5L20 7.5"/><path d="M15.5 7.5H20V12"/></svg>`,
        catOutros: `<svg ${BASE_ATTRS}><rect x="4.5" y="4.5" width="6" height="6" rx="1.5"/><rect x="13.5" y="4.5" width="6" height="6" rx="1.5"/><rect x="4.5" y="13.5" width="6" height="6" rx="1.5"/><rect x="13.5" y="13.5" width="6" height="6" rx="1.5"/></svg>`
    };

    const CATEGORY_MAP = {
        "Trabalho": { icon: "catTrabalho", tone: "tone-teal" },
        "Alimentação": { icon: "catAlimentacao", tone: "tone-amber" },
        "Moradia": { icon: "catMoradia", tone: "tone-blue" },
        "Transporte": { icon: "catTransporte", tone: "tone-indigo" },
        "Estudo": { icon: "catEstudo", tone: "tone-purple" },
        "Lazer": { icon: "catLazer", tone: "tone-rose" },
        "Saúde": { icon: "catSaude", tone: "tone-green" },
        "Investimentos": { icon: "catInvestimentos", tone: "tone-emerald" },
        "Outros": { icon: "catOutros", tone: "tone-slate" }
    };

    function get(name, className = "ft-svg") {
        const raw = ICONS[name] || ICONS.catOutros;
        if (!className) return raw;
        return raw.replace("<svg ", `<svg class="${className}" `);
    }

    function categoryIcon(categoryName, className = "ft-svg") {
        const cfg = CATEGORY_MAP[categoryName] || CATEGORY_MAP["Outros"];
        return get(cfg.icon, className);
    }

    function categoryTone(categoryName) {
        const cfg = CATEGORY_MAP[categoryName] || CATEGORY_MAP["Outros"];
        return cfg.tone;
    }

    function hydrateStaticSlots(root = document) {
        root.querySelectorAll("[data-icon]").forEach(el => {
            const key = el.getAttribute("data-icon");
            const cls = el.getAttribute("data-icon-class") || "ft-svg";
            el.innerHTML = get(key, cls);
        });
    }

    return {
        get,
        categoryIcon,
        categoryTone,
        hydrateStaticSlots,
        CATEGORY_MAP
    };
})();
