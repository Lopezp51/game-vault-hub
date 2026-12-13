import type { ConsoleFamilyDef, ConsoleFamilyId, StatusDef } from "../types/game";

export const CONSOLE_FAMILIES: ConsoleFamilyDef[] = [
	{
		id: "all",
		label: "Todos",
		shortLabel: "Todos",
		color: "#e4a47e",
		consoles: [],
	},
	{
		id: "pc",
		label: "PC",
		shortLabel: "PC",
		color: "#79b6e7",
		consoles: ["PC", "Steam", "Epic Games", "GOG", "Steam Deck"],
	},
	{
		id: "playstation",
		label: "PlayStation",
		shortLabel: "PS",
		color: "#5c8df6",
		consoles: ["PS1", "PS2", "PS3", "PS4", "PS5", "PSP", "PS Vita"],
	},
	{
		id: "nintendo",
		label: "Nintendo",
		shortLabel: "Nintendo",
		color: "#e85d5d",
		consoles: [
			"NES",
			"SNES",
			"Nintendo 64",
			"GameCube",
			"Wii",
			"Wii U",
			"Switch",
			"Game Boy",
			"Game Boy Color",
			"Game Boy Advance",
			"Nintendo DS",
			"Nintendo 3DS",
		],
	},
	{
		id: "xbox",
		label: "Xbox",
		shortLabel: "Xbox",
		color: "#6cc070",
		consoles: ["Xbox", "Xbox 360", "Xbox One", "Xbox Series", "Xbox Game Pass"],
	},
	{
		id: "sega",
		label: "Sega",
		shortLabel: "Sega",
		color: "#4c9be8",
		consoles: ["Sega Master System", "Sega Mega Drive", "Sega Saturn", "Dreamcast"],
	},
	{
		id: "mobile",
		label: "Mobile",
		shortLabel: "Mobile",
		color: "#2dd4bf",
		consoles: ["Android", "iOS"],
	},
	{
		id: "vr",
		label: "VR",
		shortLabel: "VR",
		color: "#c084fc",
		consoles: [
			"Meta Quest",
			"Meta Quest 2",
			"Meta Quest 3",
			"PC VR",
			"PSVR",
			"PSVR2",
		],
	},
	{
		id: "emulator",
		label: "Emulador & Retrô",
		shortLabel: "Emulador",
		color: "#b49cde",
		consoles: ["Emulador", "Arcade", "Atari"],
	},
	{
		id: "unassigned",
		label: "Sem Plataforma",
		shortLabel: "Sem Plat.",
		color: "#9ca3af",
		consoles: [],
	},
];

export const ALL_KNOWN_CONSOLES: string[] = CONSOLE_FAMILIES.flatMap((f) => f.consoles);

export const LIVE_SERVICE_VALUE = "Live Service";

export const GAME_STATUSES: StatusDef[] = [
	{ value: "Jogando", label: "Jogando", color: "#4ade80" },
	{ value: "Finalizado", label: "Finalizado", color: "#60a5fa" },
	{ value: "Backlog", label: "Backlog", color: "#e4a47e" },
	{ value: "Biblioteca", label: "Biblioteca", color: "#94a3b8" },
	{ value: LIVE_SERVICE_VALUE, label: "Live Service", color: "#2dd4bf" },
	{ value: "Rejogando", label: "Rejogando", color: "#38bdf8" },
	{ value: "Rejogar", label: "Rejogar", color: "#a78bfa" },
	{ value: "Infância| Incompleto", label: "Infância | Incompleto", color: "#f59e0b" },
	{ value: "Dropado", label: "Dropado", color: "#f87171" },
	{ value: "Wishlist", label: "Wishlist", color: "#f472b6" },
];

export const GAME_MODES = ["Singleplayer", "Multiplayer", LIVE_SERVICE_VALUE] as const;
export const MEDIA_FORMATS = ["Digital", "Física"] as const;

export function isLiveServiceGame(game: { status?: string; modo?: string }): boolean {
	const target = LIVE_SERVICE_VALUE.toLowerCase();
	const st = (game.status ?? "").trim().toLowerCase();
	const md = (game.modo ?? "").trim().toLowerCase();
	return st === target || md === target;
}

export const RAWG_STANDARD_GENRES: string[] = [
	"Action",
	"Adventure",
	"Arcade",
	"Board Games",
	"Card",
	"Casual",
	"Educational",
	"Family",
	"Fighting",
	"Horror",
	"Indie",
	"Massively Multiplayer",
	"Metroidvania",
	"Open World",
	"Platformer",
	"Puzzle",
	"Racing",
	"Rhythm",
	"Roguelike",
	"Roguelite",
	"RPG",
	"Sandbox",
	"Shooter",
	"Simulation",
	"Soulslike",
	"Sports",
	"Stealth",
	"Strategy",
	"Survival",
	"Visual Novel",
];

const PLATFORM_ALIASES: Record<string, string> = {
	pc: "PC",
	windows: "PC",
	macos: "PC",
	mac: "PC",
	linux: "PC",
	steam: "Steam",
	"epic games": "Epic Games",
	epic: "Epic Games",
	gog: "GOG",
	"steam deck": "Steam Deck",
	steamdeck: "Steam Deck",

	ps1: "PS1",
	psx: "PS1",
	playstation: "PS1",
	"playstation 1": "PS1",
	"sony playstation": "PS1",
	ps2: "PS2",
	"playstation 2": "PS2",
	ps3: "PS3",
	"playstation 3": "PS3",
	ps4: "PS4",
	"playstation 4": "PS4",
	ps5: "PS5",
	"playstation 5": "PS5",
	psp: "PSP",
	"playstation portable": "PSP",
	"ps vita": "PS Vita",
	psvita: "PS Vita",
	vita: "PS Vita",

	nes: "NES",
	"nintendo entertainment system": "NES",
	famicom: "NES",
	snes: "SNES",
	"super nintendo": "SNES",
	"super nintendo entertainment system": "SNES",
	"super famicom": "SNES",
	n64: "Nintendo 64",
	"nintendo 64": "Nintendo 64",
	gamecube: "GameCube",
	"nintendo gamecube": "GameCube",
	gc: "GameCube",
	wii: "Wii",
	"nintendo wii": "Wii",
	"wii u": "Wii U",
	wiiu: "Wii U",
	switch: "Switch",
	"nintendo switch": "Switch",
	"game boy": "Game Boy",
	gb: "Game Boy",
	"game boy color": "Game Boy Color",
	gbc: "Game Boy Color",
	"game boy advance": "Game Boy Advance",
	gba: "Game Boy Advance",
	ds: "Nintendo DS",
	"nintendo ds": "Nintendo DS",
	"3ds": "Nintendo 3DS",
	"nintendo 3ds": "Nintendo 3DS",

	xbox: "Xbox",
	"xbox original": "Xbox",
	"xbox 360": "Xbox 360",
	x360: "Xbox 360",
	"xbox one": "Xbox One",
	"xbox series": "Xbox Series",
	"xbox series s/x": "Xbox Series",
	"xbox series x": "Xbox Series",
	"xbox series s": "Xbox Series",
	"xbox series x|s": "Xbox Series",
	"xbox game pass": "Xbox Game Pass",
	"game pass": "Xbox Game Pass",

	"sega master system": "Sega Master System",
	"master system": "Sega Master System",
	sms: "Sega Master System",
	"sega mega drive": "Sega Mega Drive",
	"mega drive": "Sega Mega Drive",
	"sega genesis": "Sega Mega Drive",
	genesis: "Sega Mega Drive",
	"sega saturn": "Sega Saturn",
	saturn: "Sega Saturn",
	dreamcast: "Dreamcast",
	"sega dreamcast": "Dreamcast",

	android: "Android",
	ios: "iOS",
	iphone: "iOS",
	ipad: "iOS",
	mobile: "Android",

	vr: "Meta Quest",
	quest: "Meta Quest",
	"meta quest": "Meta Quest",
	"oculus quest": "Meta Quest",
	"quest 2": "Meta Quest 2",
	"meta quest 2": "Meta Quest 2",
	"oculus quest 2": "Meta Quest 2",
	"quest 3": "Meta Quest 3",
	"meta quest 3": "Meta Quest 3",
	"quest 3s": "Meta Quest 3",
	"meta quest 3s": "Meta Quest 3",
	"meta quest pro": "Meta Quest",
	pcvr: "PC VR",
	"pc vr": "PC VR",
	steamvr: "PC VR",
	"steam vr": "PC VR",
	"oculus rift": "PC VR",
	"valve index": "PC VR",
	"htc vive": "PC VR",
	psvr: "PSVR",
	"ps vr": "PSVR",
	"playstation vr": "PSVR",
	psvr2: "PSVR2",
	"ps vr2": "PSVR2",
	"ps vr 2": "PSVR2",
	"playstation vr2": "PSVR2",

	emulador: "Emulador",
	emulator: "Emulador",
	arcade: "Arcade",
	mame: "Arcade",
	"neo geo": "Arcade",
	neogeo: "Arcade",
	atari: "Atari",
	"atari 2600": "Atari",
	"atari 5200": "Atari",
	"atari 7800": "Atari",
};

const CONSOLE_TO_FAMILY = new Map<string, ConsoleFamilyId>();
for (const family of CONSOLE_FAMILIES) {
	for (const c of family.consoles) {
		CONSOLE_TO_FAMILY.set(c.toLowerCase(), family.id);
	}
}

export function normalizePlatformName(raw: string): string {
	const cleaned = raw.trim();
	if (!cleaned) return "";
	const alias = PLATFORM_ALIASES[cleaned.toLowerCase()];
	return alias ?? cleaned;
}

export function getFamilyForPlatform(platform: string): ConsoleFamilyId {
	const normalized = normalizePlatformName(platform);
	if (!normalized) return "unassigned";
	const direct = CONSOLE_TO_FAMILY.get(normalized.toLowerCase());
	if (direct) return direct;

	const low = normalized.toLowerCase();
	if (
		low.includes("quest") ||
		low.includes("oculus") ||
		low.includes("psvr") ||
		low.includes("steamvr") ||
		/\bvr\b/.test(low)
	) {
		return "vr";
	}
	if (low.includes("playstation") || /^ps\s?[1-5p]|vita/.test(low)) return "playstation";
	if (low.includes("xbox")) return "xbox";
	if (
		low.includes("nintendo") ||
		low.includes("game boy") ||
		low.includes("wii") ||
		low.includes("switch") ||
		low.includes("nes") ||
		low.includes("gamecube")
	) {
		return "nintendo";
	}
	if (
		low.includes("sega") ||
		low.includes("mega drive") ||
		low.includes("genesis") ||
		low.includes("dreamcast") ||
		low.includes("master system") ||
		low.includes("saturn")
	) {
		return "sega";
	}
	if (low.includes("android") || low.includes("ios") || low.includes("mobile")) return "mobile";
	if (low.includes("emula") || low.includes("atari") || low.includes("arcade")) return "emulator";
	if (
		low.includes("pc") ||
		low.includes("steam") ||
		low.includes("epic") ||
		low.includes("gog")
	) {
		return "pc";
	}
	return "unassigned";
}

export function getFamiliesForPlatforms(platforms: string[]): ConsoleFamilyId[] {
	if (!platforms || platforms.length === 0) return ["unassigned"];
	const set = new Set<ConsoleFamilyId>();
	for (const p of platforms) {
		const fam = getFamilyForPlatform(p);
		if (fam !== "all") set.add(fam);
	}
	return set.size > 0 ? Array.from(set) : ["unassigned"];
}

export function getFamilyDef(id: ConsoleFamilyId): ConsoleFamilyDef {
	return CONSOLE_FAMILIES.find((f) => f.id === id) ?? CONSOLE_FAMILIES[0];
}

export function getStatusDef(status: string): StatusDef {
	const trimmed = status.trim();
	const found = GAME_STATUSES.find(
		(s) =>
			s.value.toLowerCase() === trimmed.toLowerCase() ||
			s.label.toLowerCase() === trimmed.toLowerCase()
	);
	if (found) return found;
	if (!trimmed) {
		return { value: "", label: "Sem status", color: "#6b7280" };
	}
	return { value: trimmed, label: trimmed, color: "#9ca3af" };
}

export function normalizeRawgGenreName(raw: string): string {
	const cleaned = raw.trim();
	if (!cleaned) return "";
	const low = cleaned.toLowerCase();
	if (low === "role-playing games (rpg)" || low === "role-playing" || low === "rpg") {
		return "RPG";
	}
	return cleaned;
}

export function mapRawgPlatformsToVault(rawPlatforms: string[]): string[] {
	const result: string[] = [];
	const seen = new Set<string>();
	for (const raw of rawPlatforms) {
		const normalized = normalizePlatformName(raw);
		if (normalized && CONSOLE_TO_FAMILY.has(normalized.toLowerCase()) && !seen.has(normalized)) {
			seen.add(normalized);
			result.push(normalized);
		}
	}
	return result;
}

export function getRatingColor(nota: number | null): string {
	if (nota === null || Number.isNaN(nota)) return "#6b7280";
	if (nota >= 9) return "#4ade80";
	if (nota >= 7.5) return "#60a5fa";
	if (nota >= 6) return "#facc15";
	if (nota >= 4) return "#fb923c";
	return "#f87171";
}

export function getMetacriticColor(score: number | null): string {
	if (score === null || Number.isNaN(score)) return "#6b7280";
	if (score >= 75) return "#4ade80";
	if (score >= 50) return "#facc15";
	return "#f87171";
}

export interface PlaytimeTier {
	label: string;
	color: string;
	percent: number;
}

export function getPlaytimeTier(hours: number): PlaytimeTier {
	if (!hours || hours <= 0) {
		return { label: "Não iniciado", color: "#6b7280", percent: 0 };
	}
	if (hours < 10) {
		return { label: "Início", color: "#cbd5e1", percent: 18 };
	}
	if (hours < 30) {
		return { label: "Engajado", color: "#60a5fa", percent: 38 };
	}
	if (hours < 60) {
		return { label: "Dedicado", color: "#4ade80", percent: 58 };
	}
	if (hours < 100) {
		return { label: "Veterano", color: "#c084fc", percent: 76 };
	}
	if (hours < 250) {
		return { label: "Lendário", color: "#facc15", percent: 90 };
	}
	return { label: "Mítico", color: "#fb923c", percent: 100 };
}
