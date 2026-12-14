import type { ConsoleFamilyId, GameRecord } from "../types/game";
import { getFamilyDef, getFamilyForPlatform, normalizePlatformName } from "./consoles";

export interface PlatformThemePalette {
	accent: string;
	secondary: string;
}

export interface ResolvedPlatformTheme {
	active: boolean;
	accent: string;
	accentFg: "#161412" | "#ffffff";
	secondary: string;
	source: "default" | "family" | "subconsole";
	label: string | null;
	familyId: ConsoleFamilyId;
	subConsole: string | null;
}

export interface PlatformThemePreviewItem {
	id: string;
	label: string;
	accent: string;
	secondary: string;
	kind: "family" | "subconsole";
}

export type HubThemeTab = "showcase" | "library" | "lists";

const FALLBACK_DEFAULT_ACCENT = "#e4a47e";

/**
 * Base atmospheric palettes for each console family.
 * Tuned to stay legible across Obsidian Dark & Light themes without colliding
 * with semantic colors (Platinum Steam blue, Favorite coral, Status pills).
 */
export const FAMILY_THEME_PALETTES: Record<
	Exclude<ConsoleFamilyId, "all" | "unassigned">,
	PlatformThemePalette
> = {
	pc: { accent: "#79b6e7", secondary: "#38bdf8" },
	playstation: { accent: "#5c8df6", secondary: "#3b82f6" },
	nintendo: { accent: "#e85d5d", secondary: "#fb923c" },
	xbox: { accent: "#6cc070", secondary: "#22c55e" },
	sega: { accent: "#4c9be8", secondary: "#60a5fa" },
	mobile: { accent: "#2dd4bf", secondary: "#38bdf8" },
	vr: { accent: "#c084fc", secondary: "#818cf8" },
	emulator: { accent: "#b49cde", secondary: "#f59e0b" },
};

/**
 * Curated overrides only for iconic consoles/storefronts whose visual identity
 * strongly diverges from their parent family. All other sub-consoles gracefully
 * inherit their family palette.
 */
export const SUBCONSOLE_THEME_OVERRIDES: Record<string, PlatformThemePalette> = {
	// PlayStation
	PS1: { accent: "#94a3b8", secondary: "#5c8df6" },
	PS2: { accent: "#5b7cfa", secondary: "#818cf8" },
	PS5: { accent: "#7dd3fc", secondary: "#60a5fa" },

	// Nintendo
	SNES: { accent: "#a78bfa", secondary: "#818cf8" },
	GameCube: { accent: "#8b7cf6", secondary: "#a855f7" },
	"Game Boy": { accent: "#9bbd5c", secondary: "#65a30d" },
	"Game Boy Color": { accent: "#9bbd5c", secondary: "#84cc16" },
	"Game Boy Advance": { accent: "#818cf8", secondary: "#6366f1" },
	Wii: { accent: "#5eead4", secondary: "#38bdf8" },
	"Wii U": { accent: "#38bdf8", secondary: "#5eead4" },
	Switch: { accent: "#f87171", secondary: "#38bdf8" },

	// Xbox
	"Xbox 360": { accent: "#84cc16", secondary: "#4ade80" },

	// PC
	"Steam Deck": { accent: "#38bdf8", secondary: "#818cf8" },
	GOG: { accent: "#d966f2", secondary: "#a855f7" },
	"Epic Games": { accent: "#cbd5e1", secondary: "#94a3b8" },

	// Sega
	Dreamcast: { accent: "#fb923c", secondary: "#60a5fa" },

	// VR
	PSVR: { accent: "#60a5fa", secondary: "#c084fc" },
	PSVR2: { accent: "#60a5fa", secondary: "#c084fc" },
};

/**
 * Curated swatch strip shown in Settings → General under the Dynamic Theme toggle.
 */
export const PLATFORM_THEME_PREVIEW_ITEMS: PlatformThemePreviewItem[] = [
	{ id: "pc", label: "PC", ...FAMILY_THEME_PALETTES.pc, kind: "family" },
	{ id: "playstation", label: "PlayStation", ...FAMILY_THEME_PALETTES.playstation, kind: "family" },
	{ id: "ps5", label: "PS5", ...SUBCONSOLE_THEME_OVERRIDES.PS5, kind: "subconsole" },
	{ id: "nintendo", label: "Nintendo", ...FAMILY_THEME_PALETTES.nintendo, kind: "family" },
	{ id: "gamecube", label: "GameCube", ...SUBCONSOLE_THEME_OVERRIDES.GameCube, kind: "subconsole" },
	{ id: "snes", label: "SNES", ...SUBCONSOLE_THEME_OVERRIDES.SNES, kind: "subconsole" },
	{ id: "xbox", label: "Xbox", ...FAMILY_THEME_PALETTES.xbox, kind: "family" },
	{ id: "xbox360", label: "Xbox 360", ...SUBCONSOLE_THEME_OVERRIDES["Xbox 360"], kind: "subconsole" },
	{ id: "dreamcast", label: "Dreamcast", ...SUBCONSOLE_THEME_OVERRIDES.Dreamcast, kind: "subconsole" },
	{ id: "vr", label: "VR", ...FAMILY_THEME_PALETTES.vr, kind: "family" },
];

function sanitizeHex(hex: string | undefined | null): string {
	const cleaned = (hex ?? "").trim();
	if (/^#[0-9a-fA-F]{6}$/.test(cleaned)) return cleaned.toLowerCase();
	return FALLBACK_DEFAULT_ACCENT;
}

/**
 * Computes an accessible foreground text color (#161412 dark vs #ffffff light)
 * for filled buttons/badges rendered on top of the given hex accent color,
 * using WCAG 2.1 relative luminance.
 */
export function computeAccentForeground(hex: string): "#161412" | "#ffffff" {
	const clean = sanitizeHex(hex).slice(1);
	const r = parseInt(clean.slice(0, 2), 16) / 255;
	const g = parseInt(clean.slice(2, 4), 16) / 255;
	const b = parseInt(clean.slice(4, 6), 16) / 255;

	const linearize = (c: number) =>
		c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);

	const luminance = 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b);
	// Threshold 0.34 ensures strong readability on vibrant dark-mode blues/purples/reds
	return luminance > 0.34 ? "#161412" : "#ffffff";
}

function makeDefaultTheme(defaultAccent: string, familyId: ConsoleFamilyId = "all"): ResolvedPlatformTheme {
	const accent = sanitizeHex(defaultAccent);
	return {
		active: false,
		accent,
		accentFg: computeAccentForeground(accent),
		secondary: accent,
		source: "default",
		label: null,
		familyId,
		subConsole: null,
	};
}

function resolvePaletteForConsoleOrFamily(
	family: ConsoleFamilyId,
	subConsole: string | null,
	defaultAccent: string
): ResolvedPlatformTheme {
	const normalizedSub = subConsole ? normalizePlatformName(subConsole) : null;
	const effectiveFamily: ConsoleFamilyId =
		family !== "all" && family !== "unassigned"
			? family
			: normalizedSub
				? getFamilyForPlatform(normalizedSub)
				: family;

	if (normalizedSub && SUBCONSOLE_THEME_OVERRIDES[normalizedSub]) {
		const pal = SUBCONSOLE_THEME_OVERRIDES[normalizedSub];
		return {
			active: true,
			accent: pal.accent,
			accentFg: computeAccentForeground(pal.accent),
			secondary: pal.secondary,
			source: "subconsole",
			label: normalizedSub,
			familyId: effectiveFamily,
			subConsole: normalizedSub,
		};
	}

	if (effectiveFamily !== "all" && effectiveFamily !== "unassigned") {
		const pal = FAMILY_THEME_PALETTES[effectiveFamily];
		if (pal) {
			return {
				active: true,
				accent: pal.accent,
				accentFg: computeAccentForeground(pal.accent),
				secondary: pal.secondary,
				source: "family",
				label: normalizedSub || getFamilyDef(effectiveFamily).label,
				familyId: effectiveFamily,
				subConsole: normalizedSub,
			};
		}
	}

	return makeDefaultTheme(defaultAccent, effectiveFamily);
}

export interface ResolveHubThemeInput {
	enabled: boolean;
	defaultAccent: string;
	activeTab: HubThemeTab;
	family: ConsoleFamilyId;
	subConsole: string | null;
}

/**
 * Resolves the active platform theme for the main Hub shell (header, toolbar,
 * Showcase and Library views). Returns the user's default accent on the Lists
 * tab, on "all" / "unassigned", or whenever dynamicPlatformTheme is disabled.
 */
export function resolveHubPlatformTheme(input: ResolveHubThemeInput): ResolvedPlatformTheme {
	if (!input.enabled || input.activeTab === "lists") {
		return makeDefaultTheme(input.defaultAccent, input.family);
	}

	if (input.family === "all" && !input.subConsole) {
		return makeDefaultTheme(input.defaultAccent, "all");
	}

	if (input.family === "unassigned" && !input.subConsole) {
		return makeDefaultTheme(input.defaultAccent, "unassigned");
	}

	return resolvePaletteForConsoleOrFamily(input.family, input.subConsole, input.defaultAccent);
}

export interface ResolveGameThemeInput {
	enabled: boolean;
	defaultAccent: string;
	game: Pick<GameRecord, "plataformas" | "consoleFamilies">;
}

/**
 * Resolves the scoped platform theme for a single game inside GameDetailModal.
 * Prefers the most specific iconic sub-console when the game lists multiple
 * entries (e.g. ["PC", "Steam Deck"] → Steam Deck; ["PC", "GOG"] → GOG), then
 * falls back to the game's primary console family.
 */
export function resolveGamePlatformTheme(input: ResolveGameThemeInput): ResolvedPlatformTheme {
	if (!input.enabled) {
		return makeDefaultTheme(input.defaultAccent);
	}

	const platforms = (input.game.plataformas ?? [])
		.map((p) => normalizePlatformName(p))
		.filter(Boolean);

	// 1. Prefer an iconic sub-console override if present
	for (const plat of platforms) {
		if (SUBCONSOLE_THEME_OVERRIDES[plat]) {
			const fam = getFamilyForPlatform(plat);
			return resolvePaletteForConsoleOrFamily(fam, plat, input.defaultAccent);
		}
	}

	// 2. Otherwise resolve from the first concrete platform / primary family
	const nonGenericPlatform = platforms.find((p) => p !== "PC") ?? platforms[0] ?? null;
	const primaryFamily =
		(nonGenericPlatform ? getFamilyForPlatform(nonGenericPlatform) : null) ??
		input.game.consoleFamilies[0] ??
		"unassigned";

	if (primaryFamily === "all" || primaryFamily === "unassigned") {
		return makeDefaultTheme(input.defaultAccent, "unassigned");
	}

	return resolvePaletteForConsoleOrFamily(primaryFamily, nonGenericPlatform, input.defaultAccent);
}
