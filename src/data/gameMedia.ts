import { extractNoteStem, slugifyFileName } from "./frontmatterNormalizer";

export interface ParsedMediaEntry {
	raw: string;
	src: string;
	caption: string;
	isExternal: boolean;
	isWikilink: boolean;
}

export type ManualKind =
	| "local-pdf"
	| "local-image"
	| "local-other"
	| "external-pdf"
	| "external-web";

export interface ClassifiedManual extends ParsedMediaEntry {
	kind: ManualKind;
	fileName: string;
	displayLabel: string;
}

export type VideoKind = "local" | "youtube" | "twitch" | "external";

export interface ClassifiedVideo extends ParsedMediaEntry {
	kind: VideoKind;
	youtubeId: string | null;
	thumbUrl: string | null;
	embedUrl: string | null;
	fileName: string;
	displayLabel: string;
}

export interface ClassifiedScreenshot extends ParsedMediaEntry {
	fileName: string;
	displayLabel: string;
}

export const ALLOWED_MANUAL_EXTENSIONS = new Set([
	"pdf",
	"png",
	"jpg",
	"jpeg",
	"webp",
	"gif",
]);

export const ALLOWED_SCREENSHOT_EXTENSIONS = new Set([
	"png",
	"jpg",
	"jpeg",
	"webp",
	"gif",
	"avif",
]);

export const ALLOWED_VIDEO_EXTENSIONS = new Set([
	"mp4",
	"webm",
	"mov",
	"m4v",
	"mkv",
	"ogv",
]);

const IMAGE_EXT_REGEX = /\.(png|jpe?g|webp|gif|avif|bmp|svg)$/i;
const PDF_EXT_REGEX = /\.pdf$/i;

export function isExternalUrl(value: string): boolean {
	return /^https?:\/\//i.test(value.trim());
}

/**
 * Parses a YAML media entry with optional caption:
 * - "assets/gallery/game/shot.png | Boss fight"
 * - "https://youtu.be/abc12345678 | Trailer"
 * - "[[assets/manuals/manual.pdf|Manual PT-BR]]"
 * - "[[assets/manuals/manual.pdf]] | Manual PT-BR"
 */
export function parseMediaEntry(raw: string): ParsedMediaEntry {
	const trimmed = String(raw ?? "").trim();
	if (!trimmed) {
		return { raw: "", src: "", caption: "", isExternal: false, isWikilink: false };
	}

	// Case 1: Pure wikilink with optional alias: [[path|alias]]
	const pureWiki = trimmed.match(/^\[\[([^\]|]+)(?:\|([^\]]+))?\]\]$/);
	if (pureWiki) {
		const target = pureWiki[1].trim();
		const alias = (pureWiki[2] ?? "").trim();
		return {
			raw: trimmed,
			src: `[[${target}]]`,
			caption: alias,
			isExternal: false,
			isWikilink: true,
		};
	}

	// Case 2: Wikilink followed by " | caption": [[path]] | caption
	const wikiWithPipe = trimmed.match(/^(\[\[[^\]|]+(?:\|[^\]]+)?\]\])\s*\|\s*(.+)$/);
	if (wikiWithPipe) {
		const inner = parseMediaEntry(wikiWithPipe[1]);
		const trailing = wikiWithPipe[2].trim();
		return {
			raw: trimmed,
			src: inner.src,
			caption: trailing || inner.caption,
			isExternal: false,
			isWikilink: true,
		};
	}

	// Case 3: Standard "src | caption"
	const pipeIdx = trimmed.indexOf("|");
	if (pipeIdx !== -1) {
		const src = trimmed.slice(0, pipeIdx).trim();
		const caption = trimmed.slice(pipeIdx + 1).trim();
		return {
			raw: trimmed,
			src,
			caption,
			isExternal: isExternalUrl(src),
			isWikilink: /^\[\[[^\]]+\]\]$/.test(src),
		};
	}

	return {
		raw: trimmed,
		src: trimmed,
		caption: "",
		isExternal: isExternalUrl(trimmed),
		isWikilink: false,
	};
}

/**
 * Serializes a media source and optional caption back to a clean YAML string.
 */
export function formatMediaEntry(src: string, caption?: string): string {
	const cleanSrc = String(src ?? "").trim();
	if (!cleanSrc) return "";
	const cleanCaption = String(caption ?? "")
		.replace(/[\r\n|]+/g, " ")
		.replace(/\s+/g, " ")
		.trim();
	if (!cleanCaption) return cleanSrc;
	return `${cleanSrc} | ${cleanCaption}`;
}

export function extractMediaFileName(src: string): string {
	const trimmed = src.trim();
	if (!trimmed) return "";
	const wiki = trimmed.match(/^\[\[([^\]|]+)(?:\|[^\]]+)?\]\]$/);
	const unwrapped = wiki ? wiki[1].trim() : trimmed;
	const withoutQuery = unwrapped.split(/[?#]/)[0];
	const normalized = withoutQuery.replace(/\\/g, "/").replace(/\/+$/, "");
	const last = normalized.split("/").pop() ?? normalized;
	try {
		return decodeURIComponent(last);
	} catch {
		return last;
	}
}

export function extractYouTubeId(url: string): string | null {
	const trimmed = url.trim();
	if (!isExternalUrl(trimmed)) return null;
	try {
		const parsed = new URL(trimmed);
		const host = parsed.hostname.replace(/^www\./i, "").toLowerCase();
		let id: string | null = null;

		if (host === "youtu.be") {
			id = parsed.pathname.split("/").filter(Boolean)[0] ?? null;
		} else if (
			host === "youtube.com" ||
			host === "m.youtube.com" ||
			host === "music.youtube.com" ||
			host === "youtube-nocookie.com"
		) {
			if (parsed.pathname === "/watch") {
				id = parsed.searchParams.get("v");
			} else {
				const parts = parsed.pathname.split("/").filter(Boolean);
				if (
					parts.length >= 2 &&
					(parts[0] === "embed" || parts[0] === "shorts" || parts[0] === "live" || parts[0] === "v")
				) {
					id = parts[1];
				}
			}
		}

		if (id && /^[A-Za-z0-9_-]{11}$/.test(id)) {
			return id;
		}
		return null;
	} catch {
		return null;
	}
}

export function getYouTubeThumbnailUrl(videoId: string): string {
	return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
}

export function getYouTubeEmbedUrl(videoId: string): string {
	return `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`;
}

export function isTwitchUrl(url: string): boolean {
	if (!isExternalUrl(url)) return false;
	try {
		const host = new URL(url.trim()).hostname.replace(/^www\./i, "").toLowerCase();
		return host === "twitch.tv" || host.endsWith(".twitch.tv");
	} catch {
		return false;
	}
}

export function classifyManualEntry(raw: string): ClassifiedManual | null {
	const parsed = parseMediaEntry(raw);
	if (!parsed.src) return null;

	const fileName = extractMediaFileName(parsed.src);
	const cleanPath = parsed.src.replace(/^\[\[|\]\]$/g, "").split(/[?#]/)[0];

	let kind: ManualKind;
	if (parsed.isExternal) {
		kind = PDF_EXT_REGEX.test(cleanPath) ? "external-pdf" : "external-web";
	} else if (PDF_EXT_REGEX.test(cleanPath)) {
		kind = "local-pdf";
	} else if (IMAGE_EXT_REGEX.test(cleanPath)) {
		kind = "local-image";
	} else {
		kind = "local-other";
	}

	const displayLabel = parsed.caption || fileName || "Manual do Jogo";
	return {
		...parsed,
		kind,
		fileName,
		displayLabel,
	};
}

export function classifyScreenshotEntry(raw: string): ClassifiedScreenshot | null {
	const parsed = parseMediaEntry(raw);
	if (!parsed.src) return null;
	const fileName = extractMediaFileName(parsed.src);
	return {
		...parsed,
		fileName,
		displayLabel: parsed.caption || fileName || "Screenshot",
	};
}

export function classifyVideoEntry(raw: string): ClassifiedVideo | null {
	const parsed = parseMediaEntry(raw);
	if (!parsed.src) return null;

	const fileName = extractMediaFileName(parsed.src);
	if (!parsed.isExternal) {
		return {
			...parsed,
			kind: "local",
			youtubeId: null,
			thumbUrl: null,
			embedUrl: null,
			fileName,
			displayLabel: parsed.caption || fileName || "Vídeo local",
		};
	}

	const ytId = extractYouTubeId(parsed.src);
	if (ytId) {
		return {
			...parsed,
			kind: "youtube",
			youtubeId: ytId,
			thumbUrl: getYouTubeThumbnailUrl(ytId),
			embedUrl: getYouTubeEmbedUrl(ytId),
			fileName,
			displayLabel: parsed.caption || `YouTube (${ytId})`,
		};
	}

	if (isTwitchUrl(parsed.src)) {
		return {
			...parsed,
			kind: "twitch",
			youtubeId: null,
			thumbUrl: null,
			embedUrl: null,
			fileName,
			displayLabel: parsed.caption || "Clipe Twitch",
		};
	}

	return {
		...parsed,
		kind: "external",
		youtubeId: null,
		thumbUrl: null,
		embedUrl: null,
		fileName,
		displayLabel: parsed.caption || fileName || "Vídeo externo",
	};
}

export function buildGallerySlug(title: string, noteFilePath?: string): string {
	const stem = extractNoteStem(noteFilePath) || title;
	return slugifyFileName(stem) || "game";
}

export function detectLocalAssetExtension(
	kind: "manual" | "screenshot" | "video",
	fileName?: string,
	mimeType?: string
): string {
	const nameExt = (fileName ?? "")
		.split("?")[0]
		.split(".")
		.pop()
		?.toLowerCase()
		.replace(/[^a-z0-9]/g, "");

	const allowed =
		kind === "manual"
			? ALLOWED_MANUAL_EXTENSIONS
			: kind === "screenshot"
				? ALLOWED_SCREENSHOT_EXTENSIONS
				: ALLOWED_VIDEO_EXTENSIONS;

	if (nameExt && allowed.has(nameExt)) {
		return nameExt === "jpeg" ? "jpg" : nameExt;
	}

	const mime = (mimeType ?? "").toLowerCase();
	if (kind === "manual") {
		if (mime.includes("pdf")) return "pdf";
		if (mime.includes("png")) return "png";
		if (mime.includes("webp")) return "webp";
		if (mime.includes("jpeg") || mime.includes("jpg")) return "jpg";
		if (mime.includes("gif")) return "gif";
		return "pdf";
	}
	if (kind === "screenshot") {
		if (mime.includes("webp")) return "webp";
		if (mime.includes("jpeg") || mime.includes("jpg")) return "jpg";
		if (mime.includes("gif")) return "gif";
		if (mime.includes("avif")) return "avif";
		return "png";
	}
	if (mime.includes("webm")) return "webm";
	if (mime.includes("quicktime")) return "mov";
	if (mime.includes("matroska")) return "mkv";
	return "mp4";
}

export function stripFileExtension(fileName?: string): string {
	if (!fileName) return "";
	const clean = fileName.replace(/\\/g, "/").split("/").pop() ?? "";
	return clean.replace(/\.[^.]+$/, "").trim();
}
