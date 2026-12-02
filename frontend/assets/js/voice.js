/**
 * MÓDULO DE COMANDOS DE VOZ (WEB SPEECH API) — FINANCETRACKER 4.0
 * Permite ditar frases naturais em português:
 * - "Gastei 45 reais em almoço"
 * - "Recebi 1800 de aposentadoria"
 * - "Paguei 120,90 conta de internet"
 */

window.VoiceInput = (function () {
    const CATEGORY_KEYWORDS = {
        "Alimentação": ["almoço", "almoco", "jantar", "lanche", "mercado", "supermercado", "ifood", "padaria", "restaurante", "café", "cafe", "pizza", "feira"],
        "Transporte": ["uber", "99", "gasolina", "combustível", "combustivel", "ônibus", "onibus", "metrô", "metro", "estacionamento", "pedágio", "pedagio", "táxi", "taxi"],
        "Moradia": ["aluguel", "condomínio", "condominio", "luz", "energia", "água", "agua", "internet", "fibra", "gás", "gas", "iptu", "telefone", "casa"],
        "Saúde": ["farmácia", "farmacia", "remédio", "remedio", "consulta", "médico", "medico", "exame", "academia", "dentista", "hospital", "plano"],
        "Lazer": ["cinema", "show", "viagem", "netflix", "spotify", "jogo", "bar", "festa", "passeio"],
        "Estudo": ["curso", "livro", "faculdade", "escola", "mensalidade", "aula", "estudo"],
        "Trabalho": ["salário", "salario", "aposentadoria", "pensão", "pensao", "freela", "freelance", "projeto", "consultoria", "bônus", "bonus", "comissão"],
        "Investimentos": ["dividendo", "dividendos", "rendimento", "tesouro", "ações", "acoes", "cdb", "fii", "poupança", "poupanca"]
    };

    function parseSpokenTransaction(transcript) {
        const raw = (transcript || "").trim();
        const lower = raw.toLowerCase();

        const isIncome = /\b(recebi|ganhei|salário|salario|aposentadoria|pensão|pensao|depósito|deposito|entrada|rendimento|freela|reembolso|pix recebido)\b/i.test(lower);
        const type = isIncome ? "income" : "expense";

        let amount = null;
        const numberMatch = lower.match(/(\d+(?:[.,]\d{1,2})?)/);
        if (numberMatch) {
            const normalized = numberMatch[1].replace(",", ".");
            const parsed = parseFloat(normalized);
            if (!isNaN(parsed) && parsed > 0) {
                amount = parsed.toFixed(2);
            }
        }

        let matchedCategory = isIncome ? "Trabalho" : "Outros";
        for (const [category, words] of Object.entries(CATEGORY_KEYWORDS)) {
            if (words.some((w) => lower.includes(w))) {
                matchedCategory = category;
                break;
            }
        }

        let description = raw
            .replace(/^(gastei|paguei|comprei|recebi|ganhei|adicione|adicionar|lançar|lancar)\s+/i, "")
            .replace(/\b(\d+(?:[.,]\d{1,2})?)\s*(reais|real|euros|euro|dólares|dolares|r\$|\$)?\s*(em|de|no|na|com|para|por)?\s*/i, "")
            .trim();

        if (!description) {
            description = raw ? raw.charAt(0).toUpperCase() + raw.slice(1) : matchedCategory;
        } else {
            description = description.charAt(0).toUpperCase() + description.slice(1);
        }

        return {
            type,
            amount,
            category: matchedCategory,
            description: description.slice(0, 120),
            raw
        };
    }

    function init({ buttonIds = ["btn-voice-command"], statusId = "voice-status-banner", onParsed, onToast } = {}) {
        const buttons = buttonIds
            .map((id) => document.getElementById(id))
            .filter(Boolean);
        const banner = document.getElementById(statusId);
        if (buttons.length === 0) return;

        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
            buttons.forEach((btn) => {
                btn.title = "Ditado por voz não disponível neste navegador.";
                btn.addEventListener("click", () => {
                    if (typeof onToast === "function") {
                        onToast("Este navegador não tem microfone por voz. Experimente no Chrome ou Edge.", "warning");
                    }
                });
            });
            return;
        }

        const recognition = new SpeechRecognition();
        recognition.lang = "pt-BR";
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;
        let isListening = false;

        buttons.forEach((btn) => {
            btn.addEventListener("click", () => {
                if (isListening) {
                    recognition.stop();
                    return;
                }
                try {
                    recognition.start();
                } catch (err) {
                    console.warn("Reconhecimento já iniciado:", err);
                }
            });
        });

        recognition.addEventListener("start", () => {
            isListening = true;
            buttons.forEach((b) => {
                b.classList.add("recording");
                b.setAttribute("aria-pressed", "true");
            });
            if (banner) banner.classList.remove("hidden");
            if (window.A11y) window.A11y.announce("Microfone ativo. Diga quanto gastou ou recebeu.");
        });

        recognition.addEventListener("end", () => {
            isListening = false;
            buttons.forEach((b) => {
                b.classList.remove("recording");
                b.setAttribute("aria-pressed", "false");
            });
            if (banner) banner.classList.add("hidden");
        });

        recognition.addEventListener("result", (event) => {
            const transcript = event.results[0][0].transcript;
            const parsed = parseSpokenTransaction(transcript);
            if (typeof onParsed === "function") {
                onParsed(parsed);
            }
        });

        recognition.addEventListener("error", (event) => {
            isListening = false;
            buttons.forEach((b) => {
                b.classList.remove("recording");
                b.setAttribute("aria-pressed", "false");
            });
            if (banner) banner.classList.add("hidden");
            if (typeof onToast === "function") {
                onToast(`Não foi possível entender o áudio (${event.error}). Tente falar novamente.`, "warning");
            }
        });
    }

    return {
        init,
        parseSpokenTransaction
    };
})();
