import type { ConsoleFamilyId, GameEntryType } from "../types/game";
import type {
	CurrencyPreference,
	LanguagePreference,
	ResolvedCurrency,
	ResolvedLocale,
	TranslationParams,
} from "./types";
import { ptBR, type TranslationKey } from "./locales/pt-BR";
import { en } from "./locales/en";

export type {
	CurrencyPreference,
	LanguagePreference,
	ResolvedCurrency,
	ResolvedLocale,
	TranslationParams,
} from "./types";
export type { TranslationKey } from "./locales/pt-BR";
export { ptBR, en };

const DICTIONARIES: Record<ResolvedLocale, Record<TranslationKey, string>> = {
	"pt-BR": ptBR,
	en,
};

let currentLocale: ResolvedLocale = "pt-BR";
let currentCurrency: ResolvedCurrency = "BRL";
let currentSystemLanguage = "en";

/**
 * Resolves a LanguagePreference ("auto" | "pt-BR" | "en") against a system/Obsidian language string.
 */
export function resolveLocale(
	pref: LanguagePreference | undefined,
	systemLang?: string
): ResolvedLocale {
	if (pref === "pt-BR" || pref === "en") return pref;
	const raw = (systemLang ?? currentSystemLanguage ?? "en").trim().toLowerCase();
	if (raw === "pt" || raw.startsWith("pt-") || raw.startsWith("pt_")) {
		return "pt-BR";
	}
	return "en";
}

/**
 * Resolves a CurrencyPreference ("auto" | "BRL" | "USD" | "EUR") using the active locale as fallback.
 */
export function resolveCurrency(
	pref: CurrencyPreference | undefined,
	locale: ResolvedLocale
): ResolvedCurrency {
	if (pref === "BRL" || pref === "USD" || pref === "EUR") return pref;
	return locale === "pt-BR" ? "BRL" : "USD";
}

export function getCurrencySymbol(currency: ResolvedCurrency): string {
	if (currency === "BRL") return "R$";
	if (currency === "EUR") return "€";
	return "$";
}

export function setSystemLanguage(lang: string | undefined | null): void {
	if (typeof lang === "string" && lang.trim()) {
		currentSystemLanguage = lang.trim();
	}
}

export function getSystemLanguage(): string {
	return currentSystemLanguage;
}

export function configureI18n(
	languagePref: LanguagePreference | undefined,
	currencyPref: CurrencyPreference | undefined,
	systemLang?: string
): { locale: ResolvedLocale; currency: ResolvedCurrency } {
	if (systemLang !== undefined) {
		setSystemLanguage(systemLang);
	}
	currentLocale = resolveLocale(languagePref, currentSystemLanguage);
	currentCurrency = resolveCurrency(currencyPref, currentLocale);
	return { locale: currentLocale, currency: currentCurrency };
}

export function getActiveLocale(): ResolvedLocale {
	return currentLocale;
}

export function getActiveCurrency(): ResolvedCurrency {
	return currentCurrency;
}

export function getIntlLocale(locale: ResolvedLocale = currentLocale): string {
	return locale === "pt-BR" ? "pt-BR" : "en-US";
}

/**
 * Translates a typed dictionary key with optional `{placeholder}` interpolation.
 */
export function t(
	key: TranslationKey,
	params?: TranslationParams,
	locale: ResolvedLocale = currentLocale
): string {
	const dict = DICTIONARIES[locale] ?? DICTIONARIES.en;
	let text = dict[key] ?? DICTIONARIES["pt-BR"][key] ?? key;
	if (params) {
		for (const [k, v] of Object.entries(params)) {
			text = text.replace(new RegExp(`\\{${k}\\}`, "g"), String(v));
		}
	}
	return text;
}

/**
 * Compact bilingual picker for component-local contextual strings & JSX fragments.
 */
export function bi(pt: string, enText: string, locale: ResolvedLocale = currentLocale): string {
	return locale === "pt-BR" ? pt : enText;
}

/* ============================================================================
   Domain Label Translators (YAML values stay 100% canonical & compatible)
   ============================================================================ */

const STATUS_TO_KEY: Record<string, TranslationKey> = {
	jogando: "status.playing",
	playing: "status.playing",
	finalizado: "status.completed",
	completed: "status.completed",
	finished: "status.completed",
	backlog: "status.backlog",
	biblioteca: "status.library",
	library: "status.library",
	"live service": "status.liveService",
	rejogando: "status.replaying",
	replaying: "status.replaying",
	rejogar: "status.replay",
	replay: "status.replay",
	"infância| incompleto": "status.childhood",
	"infância | incompleto": "status.childhood",
	"childhood | incomplete": "status.childhood",
	"childhood| incomplete": "status.childhood",
	dropado: "status.dropped",
	dropped: "status.dropped",
	wishlist: "status.wishlist",
};

export function getStatusLabel(
	statusValue: string | undefined | null,
	locale: ResolvedLocale = currentLocale
): string {
	const raw = (statusValue ?? "").trim();
	if (!raw) return t("common.noStatus", undefined, locale);
	const key = STATUS_TO_KEY[raw.toLowerCase()];
	return key ? t(key, undefined, locale) : raw;
}

export function getMediaLabel(
	mediaValue: string | undefined | null,
	locale: ResolvedLocale = currentLocale
): string {
	const raw = (mediaValue ?? "").trim();
	const lower = raw.toLowerCase();
	if (lower === "digital") return t("common.digital", undefined, locale);
	if (lower === "física" || lower === "fisica" || lower === "physical") {
		return t("common.physical", undefined, locale);
	}
	return raw;
}

export function getModeLabel(
	modeValue: string | undefined | null,
	locale: ResolvedLocale = currentLocale
): string {
	const raw = (modeValue ?? "").trim();
	const lower = raw.toLowerCase();
	if (lower === "singleplayer") return t("common.singleplayer", undefined, locale);
	if (lower === "multiplayer") return t("common.multiplayer", undefined, locale);
	if (lower === "live service") return t("common.liveService", undefined, locale);
	return raw;
}

const FAMILY_TO_KEY: Record<ConsoleFamilyId, { full: TranslationKey; short: TranslationKey }> = {
	all: { full: "family.all", short: "family.allShort" },
	pc: { full: "family.pc", short: "family.pcShort" },
	playstation: { full: "family.playstation", short: "family.playstationShort" },
	nintendo: { full: "family.nintendo", short: "family.nintendoShort" },
	xbox: { full: "family.xbox", short: "family.xboxShort" },
	sega: { full: "family.sega", short: "family.segaShort" },
	mobile: { full: "family.mobile", short: "family.mobileShort" },
	vr: { full: "family.vr", short: "family.vrShort" },
	emulator: { full: "family.emulator", short: "family.emulatorShort" },
	unassigned: { full: "family.unassigned", short: "family.unassignedShort" },
};

export function getFamilyLabel(
	familyId: ConsoleFamilyId,
	short = false,
	locale: ResolvedLocale = currentLocale
): string {
	const entry = FAMILY_TO_KEY[familyId];
	if (!entry) return familyId;
	return t(short ? entry.short : entry.full, undefined, locale);
}

export function getEntryTypeLabelI18n(
	entryType: GameEntryType | string | undefined | null,
	locale: ResolvedLocale = currentLocale
): string {
	switch (entryType) {
		case "dlc":
			return t("entryType.dlc", undefined, locale);
		case "expansao":
			return t("entryType.expansion", undefined, locale);
		case "episodio":
			return t("entryType.episode", undefined, locale);
		default:
			return t("entryType.base", undefined, locale);
	}
}

const STEAM_REVIEW_MAP: Record<string, TranslationKey> = {
	"extremamente positivas": "steamReview.overwhelminglyPositive",
	"overwhelmingly positive": "steamReview.overwhelminglyPositive",
	"muito positivas": "steamReview.veryPositive",
	"very positive": "steamReview.veryPositive",
	positivas: "steamReview.positive",
	positive: "steamReview.positive",
	"ligeiramente positivas": "steamReview.mostlyPositive",
	"mostly positive": "steamReview.mostlyPositive",
	neutras: "steamReview.mixed",
	mixed: "steamReview.mixed",
	"ligeiramente negativas": "steamReview.mostlyNegative",
	"mostly negative": "steamReview.mostlyNegative",
	negativas: "steamReview.negative",
	negative: "steamReview.negative",
	"muito negativas": "steamReview.veryNegative",
	"very negative": "steamReview.veryNegative",
	"extremamente negativas": "steamReview.overwhelminglyNegative",
	"overwhelmingly negative": "steamReview.overwhelminglyNegative",
	"poucas análises": "steamReview.fewReviews",
	"few reviews": "steamReview.fewReviews",
	"sem análises suficientes": "steamReview.insufficient",
	"not enough reviews": "steamReview.insufficient",
};

export function getSteamReviewLabel(
	rawDesc: string | undefined | null,
	locale: ResolvedLocale = currentLocale
): string {
	const cleaned = (rawDesc ?? "").trim();
	if (!cleaned) return t("steamReview.insufficient", undefined, locale);
	const key = STEAM_REVIEW_MAP[cleaned.toLowerCase()];
	return key ? t(key, undefined, locale) : cleaned;
}

/* ============================================================================
   Regional Formatters (Currency, Dates, Numbers, Hours, Months)
   ============================================================================ */

export function formatCurrency(
	value: number,
	currency: ResolvedCurrency = currentCurrency,
	locale: ResolvedLocale = currentLocale
): string {
	const safe = Number.isFinite(value) ? value : 0;
	const numStr = safe.toLocaleString(getIntlLocale(locale), {
		minimumFractionDigits: 2,
		maximumFractionDigits: 2,
	});
	if (currency === "BRL") return `R$ ${numStr}`;
	if (currency === "EUR") return `€${numStr}`;
	return `$${numStr}`;
}

export function formatCurrencyPerHour(
	value: number,
	currency: ResolvedCurrency = currentCurrency,
	locale: ResolvedLocale = currentLocale
): string {
	return `${formatCurrency(value, currency, locale)}/h`;
}

export function formatNumber(
	value: number,
	maxDecimals = 1,
	locale: ResolvedLocale = currentLocale
): string {
	if (!Number.isFinite(value)) return "0";
	return value.toLocaleString(getIntlLocale(locale), {
		maximumFractionDigits: maxDecimals,
	});
}

export function formatHours(
	hours: number,
	locale: ResolvedLocale = currentLocale
): string {
	if (!hours || !Number.isFinite(hours) || hours <= 0) return "0h";
	if (hours >= 100) {
		return `${Math.round(hours).toLocaleString(getIntlLocale(locale))}h`;
	}
	return `${Number(hours.toFixed(1)).toLocaleString(getIntlLocale(locale))}h`;
}

export function formatIsoDate(
	iso: string | undefined | null,
	style: "short" | "long" = "short",
	locale: ResolvedLocale = currentLocale
): string {
	const raw = (iso ?? "").trim();
	if (!raw) return "";
	const m = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
	if (!m) return raw;
	const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
	if (Number.isNaN(d.getTime())) return raw;
	return d.toLocaleDateString(getIntlLocale(locale), {
		day: "2-digit",
		month: style === "long" ? "long" : "short",
		year: "numeric",
		timeZone: "UTC",
	});
}

export function getMonthShortNames(locale: ResolvedLocale = currentLocale): string[] {
	return locale === "pt-BR"
		? ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"]
		: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
}

export function getMonthLongNames(locale: ResolvedLocale = currentLocale): string[] {
	return locale === "pt-BR"
		? [
				"Janeiro",
				"Fevereiro",
				"Março",
				"Abril",
				"Maio",
				"Junho",
				"Julho",
				"Agosto",
				"Setembro",
				"Outubro",
				"Novembro",
				"Dezembro",
			]
		: [
				"January",
				"February",
				"March",
				"April",
				"May",
				"June",
				"July",
				"August",
				"September",
				"October",
				"November",
				"December",
			];
}
