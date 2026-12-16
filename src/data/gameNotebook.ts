import { sanitizeFileName } from "./frontmatterNormalizer";
import { bi, getActiveLocale, type ResolvedLocale } from "../i18n";

export type DiaryEntryTag = "checkpoint" | "session" | "milestone";
export type NotebookTemplateId = "diary" | "runs" | "tech";

export interface DiaryEntryInput {
	date: string; // YYYY-MM-DD
	tag: DiaryEntryTag;
	text: string;
}

export interface ParsedDiaryEntry {
	date: string;
	icon: string;
	tagLabel: string;
	text: string;
}

export interface NotebookTemplateDef {
	id: NotebookTemplateId;
	label: string;
	heading: string;
	description: string;
	body: string;
}

export const DIARY_SECTION_HEADING = "## Diário de Campanha";
export const CANVAS_SECTION_HEADING = "## Mapas & Canvas";

const DIARY_HEADING_RE = /^##\s+(Di[aá]rio de Campanha|Campaign Diary)\s*$/i;
const NOTES_HEADING_RE = /^##\s+(Minhas Observa[cç][oõ]es|My Notes)\s*$/i;
const ABOUT_HEADING_RE = /^##\s+(Sobre|About)\s*$/i;
const CANVAS_HEADING_RE = /^##\s+(Mapas|Maps)\s*&\s*Canvas\s*$/i;

const TEMPLATE_EXISTING_HEADING_RE: Record<NotebookTemplateId, RegExp> = {
	diary: /^##\s+(Di[aá]rio de Campanha|Campaign Diary)\s*$/im,
	runs: /^##\s+(M[uú]ltiplas Zeradas(?:\s*\(Runs\))?|Multiple Playthroughs(?:\s*\(Runs\))?)\s*$/im,
	tech: /^##\s+(Setup T[eé]cnico\s*&\s*Mods|Technical Setup\s*&\s*Mods)\s*$/im,
};

export function getDiarySectionHeading(locale: ResolvedLocale = getActiveLocale()): string {
	return bi("## Diário de Campanha", "## Campaign Diary", locale);
}

export function getCanvasSectionHeading(locale: ResolvedLocale = getActiveLocale()): string {
	return bi("## Mapas & Canvas", "## Maps & Canvas", locale);
}

export function getDiaryTagDefs(
	locale: ResolvedLocale = getActiveLocale()
): Record<DiaryEntryTag, { icon: string; label: string; placeholder: string }> {
	return {
		checkpoint: {
			icon: "📍",
			label: bi("Onde parei", "Where I left off", locale),
			placeholder: bi(
				"Ex.: Cheguei no Ato 3, falta falar com o ferreiro antes da torre...",
				"e.g. Reached Act 3, need to talk to the blacksmith before the tower...",
				locale
			),
		},
		session: {
			icon: "📝",
			label: bi("Sessão", "Session", locale),
			placeholder: bi(
				"Ex.: Explorei a região sul e melhorei a arma principal...",
				"e.g. Explored the southern region and upgraded my main weapon...",
				locale
			),
		},
		milestone: {
			icon: "🏆",
			label: bi("Marco", "Milestone", locale),
			placeholder: bi(
				"Ex.: Derrotei a Malenia solo / Zerei a campanha principal!",
				"e.g. Defeated Malenia solo / Finished the main campaign!",
				locale
			),
		},
	};
}

export const DIARY_TAG_DEFS: Record<
	DiaryEntryTag,
	{ icon: string; label: string; placeholder: string }
> = getDiaryTagDefs("pt-BR");

export function getNotebookTemplates(
	locale: ResolvedLocale = getActiveLocale()
): NotebookTemplateDef[] {
	const diaryHeading = getDiarySectionHeading(locale);
	const runsHeading = bi("## Múltiplas Zeradas", "## Multiple Playthroughs (Runs)", locale);
	const techHeading = bi("## Setup Técnico & Mods", "## Technical Setup & Mods", locale);
	return [
		{
			id: "diary",
			label: bi("Diário de Campanha", "Campaign Diary", locale),
			heading: diaryHeading,
			description: bi(
				"Registros datados de progresso e onde parei.",
				"Dated logs of progress and where you left off.",
				locale
			),
			body: `${diaryHeading}\n\n- **${bi("Início", "Start", locale)}:** `,
		},
		{
			id: "runs",
			label: bi("Múltiplas Zeradas (Runs)", "Multiple Playthroughs (Runs)", locale),
			heading: runsHeading,
			description: bi(
				"Tabela para registrar cada zerada, console, build e horas.",
				"Table to track each playthrough, platform, build, and hours.",
				locale
			),
			body:
				locale === "pt-BR"
					? [
							runsHeading,
							"",
							"| Run | Ano | Console | Build / Dificuldade | Horas |",
							"| :---: | :---: | :--- | :--- | :---: |",
							"| 1ª | | | | |",
						].join("\n")
					: [
							runsHeading,
							"",
							"| Run | Year | Platform | Build / Difficulty | Hours |",
							"| :---: | :---: | :--- | :--- | :---: |",
							"| 1st | | | | |",
						].join("\n"),
		},
		{
			id: "tech",
			label: bi("Setup Técnico / Mods", "Technical Setup & Mods", locale),
			heading: techHeading,
			description: bi(
				"Emulador, versão, tradução, mods essenciais e caminho do save.",
				"Emulator, version, translation patch, essential mods, and save path.",
				locale
			),
			body:
				locale === "pt-BR"
					? [
							techHeading,
							"",
							"- **Emulador / Versão:** ",
							"- **Tradução / Patch:** ",
							"- **Mods essenciais:** ",
							"- **Local do Save:** ",
							"- **Configurações / Notas:** ",
						].join("\n")
					: [
							techHeading,
							"",
							"- **Emulator / Version:** ",
							"- **Translation / Patch:** ",
							"- **Essential Mods:** ",
							"- **Save Location:** ",
							"- **Settings / Notes:** ",
						].join("\n"),
		},
	];
}

export const NOTEBOOK_TEMPLATES: NotebookTemplateDef[] = getNotebookTemplates("pt-BR");

function normalizeCompareText(value: string): string {
	return value
		.replace(/\r\n/g, "\n")
		.replace(/\s+/g, " ")
		.trim()
		.toLowerCase();
}

/**
 * Removes YAML frontmatter and optional leading H1 title from raw note content.
 */
export function stripFrontmatterAndLeadingTitle(markdown: string): string {
	const normalized = markdown.replace(/\r\n/g, "\n");
	const fmMatch = normalized.match(/^---\n[\s\S]*?\n---(?:\n|$)/);
	const body = fmMatch ? normalized.slice(fmMatch[0].length) : normalized;
	return body.replace(/^\s*#\s+[^\n]+(?:\n+|$)/, "").trim();
}

/**
 * Extracts body content suitable for display inside GameDetailModal.
 * Automatically suppresses `## Sobre` / `## About` (imported RAWG synopsis) and suppresses
 * `## Minhas Observações` / `## My Notes` ONLY when its text is an exact duplicate of
 * `frontmatterObservacoes` (already shown in the card above).
 */
export function extractDisplayBody(
	markdown: string,
	frontmatterObservacoes: string
): string {
	const body = stripFrontmatterAndLeadingTitle(markdown);
	if (!body) return "";

	const obsNorm = normalizeCompareText(frontmatterObservacoes || "");
	const lines = body.split("\n");
	const out: string[] = [];
	let i = 0;

	while (i < lines.length) {
		const line = lines[i];
		const trimmed = line.trim();

		if (ABOUT_HEADING_RE.test(trimmed)) {
			let j = i + 1;
			while (j < lines.length && !/^##\s+/.test(lines[j].trim())) {
				j += 1;
			}
			i = j;
			continue;
		}

		if (obsNorm && NOTES_HEADING_RE.test(trimmed)) {
			let j = i + 1;
			while (j < lines.length && !/^##\s+/.test(lines[j].trim())) {
				j += 1;
			}
			const sectionBody = lines.slice(i + 1, j).join("\n").trim();
			if (normalizeCompareText(sectionBody) === obsNorm) {
				i = j;
				continue;
			}
		}

		out.push(line);
		i += 1;
	}

	return out.join("\n").replace(/^\n+|\n+$/g, "").replace(/\n{3,}/g, "\n\n").trim();
}

export function formatDiaryLine(entry: DiaryEntryInput): string {
	const def = DIARY_TAG_DEFS[entry.tag] ?? DIARY_TAG_DEFS.session;
	const cleanText = entry.text.replace(/\r?\n/g, " ").trim();
	const date = entry.date.trim();
	return `- **${date}** · ${def.icon} ${cleanText}`;
}

/**
 * Extracts the most recent bullet entry from `## Diário de Campanha` or `## Campaign Diary`, if present.
 */
export function extractLatestDiaryEntry(
	markdown: string,
	locale: ResolvedLocale = getActiveLocale()
): ParsedDiaryEntry | null {
	const body = stripFrontmatterAndLeadingTitle(markdown);
	if (!body) return null;

	const lines = body.split("\n");
	let start = -1;
	for (let i = 0; i < lines.length; i += 1) {
		if (DIARY_HEADING_RE.test(lines[i].trim())) {
			start = i + 1;
			break;
		}
	}
	if (start === -1) return null;

	let lastBullet: string | null = null;
	for (let i = start; i < lines.length; i += 1) {
		const trimmed = lines[i].trim();
		if (/^##\s+/.test(trimmed)) break;
		if (/^[-*]\s+/.test(trimmed)) {
			const clean = trimmed.replace(/^[-*]\s+/, "").trim();
			// Skip empty template placeholder like "**Início:**" or "**Start:**"
			if (clean && !/^\*\*(In[ií]cio|Start):\*\*\s*$/.test(clean)) {
				lastBullet = clean;
			}
		}
	}
	if (!lastBullet) return null;

	const structured = lastBullet.match(
		/^\*\*(\d{4}-\d{2}-\d{2})\*\*\s*[·:-]?\s*(📍|📝|🏆)?\s*(.+)$/
	);
	if (structured) {
		const icon = structured[2] || "📝";
		const tagLabel =
			icon === "📍"
				? bi("Onde parei", "Where I left off", locale)
				: icon === "🏆"
					? bi("Marco", "Milestone", locale)
					: bi("Sessão", "Session", locale);
		return {
			date: structured[1],
			icon,
			tagLabel,
			text: structured[3].trim(),
		};
	}

	return {
		date: "",
		icon: "📝",
		tagLabel: bi("Diário", "Diary", locale),
		text: lastBullet.replace(/\*\*/g, "").trim(),
	};
}

/**
 * Appends a dated diary entry under `## Diário de Campanha` / `## Campaign Diary`, creating the section
 * if it does not yet exist, while keeping all other sections intact.
 */
export function appendDiaryEntryToMarkdown(
	markdown: string,
	entry: DiaryEntryInput,
	locale: ResolvedLocale = getActiveLocale()
): string {
	const cleanText = entry.text.trim();
	if (!cleanText) return markdown;

	const lineBreak = markdown.includes("\r\n") ? "\r\n" : "\n";
	const normalized = markdown.replace(/\r\n/g, "\n");
	const formatted = formatDiaryLine(entry);

	const lines = normalized.split("\n");
	let sectionIdx = -1;
	for (let i = 0; i < lines.length; i += 1) {
		if (DIARY_HEADING_RE.test(lines[i].trim())) {
			sectionIdx = i;
			break;
		}
	}

	let result: string;
	if (sectionIdx === -1) {
		const trimmedEnd = normalized.replace(/\s+$/, "");
		result = `${trimmedEnd}\n\n${getDiarySectionHeading(locale)}\n\n${formatted}\n`;
	} else {
		let nextHeadingIdx = lines.length;
		for (let i = sectionIdx + 1; i < lines.length; i += 1) {
			if (/^##\s+/.test(lines[i].trim())) {
				nextHeadingIdx = i;
				break;
			}
		}

		// Trim trailing blank lines inside this section before inserting
		let insertAt = nextHeadingIdx;
		while (insertAt > sectionIdx + 1 && lines[insertAt - 1].trim() === "") {
			insertAt -= 1;
		}

		const before = lines.slice(0, insertAt);
		const after = lines.slice(nextHeadingIdx);

		// Ensure one blank line directly after heading if section was empty
		if (insertAt === sectionIdx + 1) {
			before.push("");
		}
		before.push(formatted);

		if (after.length > 0) {
			before.push("");
			result = [...before, ...after].join("\n");
		} else {
			result = `${before.join("\n")}\n`;
		}
	}

	return lineBreak === "\r\n" ? result.replace(/\n/g, "\r\n") : result;
}

/**
 * Idempotently inserts one of the lightweight Markdown templates at the end of a note.
 */
export function insertTemplateSection(
	markdown: string,
	templateId: NotebookTemplateId,
	locale: ResolvedLocale = getActiveLocale()
): { content: string; inserted: boolean; heading: string } {
	const def = getNotebookTemplates(locale).find((t) => t.id === templateId);
	if (!def) {
		return { content: markdown, inserted: false, heading: "" };
	}

	const lineBreak = markdown.includes("\r\n") ? "\r\n" : "\n";
	const normalized = markdown.replace(/\r\n/g, "\n");
	const existingRegex = TEMPLATE_EXISTING_HEADING_RE[templateId];

	if (existingRegex.test(normalized)) {
		return { content: markdown, inserted: false, heading: def.heading };
	}

	const trimmedEnd = normalized.replace(/\s+$/, "");
	const next = `${trimmedEnd}\n\n${def.body}\n`;
	return {
		content: lineBreak === "\r\n" ? next.replace(/\n/g, "\r\n") : next,
		inserted: true,
		heading: def.heading,
	};
}

export function resolveGameCanvasPath(
	gameFilePath: string,
	gameTitle: string,
	locale: ResolvedLocale = getActiveLocale()
): string {
	const normPath = gameFilePath.replace(/\\/g, "/");
	const lastSlash = normPath.lastIndexOf("/");
	const folder = lastSlash > 0 ? normPath.slice(0, lastSlash) : "";
	const suffix = bi("Mapa", "Map", locale);
	const fileName = `${sanitizeFileName(gameTitle)} - ${suffix}.canvas`;
	return folder ? `${folder}/${fileName}` : fileName;
}

export function buildInitialGameCanvasJson(
	gameTitle: string,
	locale: ResolvedLocale = getActiveLocale()
): string {
	const payload = {
		nodes: [
			{
				id: "gvh-root-node",
				type: "text",
				text: `# ${gameTitle}\n\n${bi(
					"Use este Canvas para conectar **lore**, **escolhas de RPG**, **pistas** ou **mapas mentais**.",
					"Use this Canvas to connect **lore**, **RPG choices**, **clues**, or **mind maps**.",
					locale
				)}`,
				x: -180,
				y: -80,
				width: 360,
				height: 150,
				color: "5",
			},
		],
		edges: [],
	};
	return JSON.stringify(payload, null, 2);
}

export function appendCanvasLinkToMarkdown(
	markdown: string,
	canvasFilePath: string,
	gameTitle: string,
	locale: ResolvedLocale = getActiveLocale()
): string {
	const normalizedPath = canvasFilePath.replace(/\\/g, "/");
	const linkLabel = bi(`Mapa / Canvas — ${gameTitle}`, `Map / Canvas — ${gameTitle}`, locale);
	const linkLine = `- [[${normalizedPath}|${linkLabel}]]`;

	if (markdown.includes(normalizedPath)) {
		return markdown;
	}

	const lineBreak = markdown.includes("\r\n") ? "\r\n" : "\n";
	const normalized = markdown.replace(/\r\n/g, "\n");
	const lines = normalized.split("\n");

	let sectionIdx = -1;
	for (let i = 0; i < lines.length; i += 1) {
		if (CANVAS_HEADING_RE.test(lines[i].trim())) {
			sectionIdx = i;
			break;
		}
	}

	let result: string;
	if (sectionIdx === -1) {
		const trimmedEnd = normalized.replace(/\s+$/, "");
		result = `${trimmedEnd}\n\n${getCanvasSectionHeading(locale)}\n\n${linkLine}\n`;
	} else {
		let nextHeadingIdx = lines.length;
		for (let i = sectionIdx + 1; i < lines.length; i += 1) {
			if (/^##\s+/.test(lines[i].trim())) {
				nextHeadingIdx = i;
				break;
			}
		}
		let insertAt = nextHeadingIdx;
		while (insertAt > sectionIdx + 1 && lines[insertAt - 1].trim() === "") {
			insertAt -= 1;
		}
		const before = lines.slice(0, insertAt);
		const after = lines.slice(nextHeadingIdx);
		if (insertAt === sectionIdx + 1) before.push("");
		before.push(linkLine);
		result = after.length > 0 ? [...before, "", ...after].join("\n") : `${before.join("\n")}\n`;
	}

	return lineBreak === "\r\n" ? result.replace(/\n/g, "\r\n") : result;
}
