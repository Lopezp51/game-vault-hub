import { sanitizeFileName } from "./frontmatterNormalizer";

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

export const DIARY_TAG_DEFS: Record<
	DiaryEntryTag,
	{ icon: string; label: string; placeholder: string }
> = {
	checkpoint: {
		icon: "📍",
		label: "Onde parei",
		placeholder: "Ex.: Cheguei no Ato 3, falta falar com o ferreiro antes da torre...",
	},
	session: {
		icon: "📝",
		label: "Sessão",
		placeholder: "Ex.: Explorei a região sul e melhorei a arma principal...",
	},
	milestone: {
		icon: "🏆",
		label: "Marco",
		placeholder: "Ex.: Derrotei a Malenia solo / Zerei a campanha principal!",
	},
};

export const NOTEBOOK_TEMPLATES: NotebookTemplateDef[] = [
	{
		id: "diary",
		label: "Diário de Campanha",
		heading: DIARY_SECTION_HEADING,
		description: "Registros datados de progresso e onde parei.",
		body: `${DIARY_SECTION_HEADING}\n\n- **Início:** `,
	},
	{
		id: "runs",
		label: "Múltiplas Zeradas (Runs)",
		heading: "## Múltiplas Zeradas",
		description: "Tabela para registrar cada zerada, console, build e nota.",
		body: [
			"## Múltiplas Zeradas",
			"",
			"| Run | Ano | Console | Build / Dificuldade | Horas | Nota | Notas |",
			"| :---: | :---: | :--- | :--- | :---: | :---: | :--- |",
			"| 1ª | | | | | | |",
		].join("\n"),
	},
	{
		id: "tech",
		label: "Setup Técnico / Mods",
		heading: "## Setup Técnico & Mods",
		description: "Emulador, versão, tradução, mods essenciais e caminho do save.",
		body: [
			"## Setup Técnico & Mods",
			"",
			"- **Emulador / Versão:** ",
			"- **Tradução / Patch:** ",
			"- **Mods essenciais:** ",
			"- **Local do Save:** ",
			"- **Configurações / Notas:** ",
		].join("\n"),
	},
];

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
 * Automatically suppresses a `## Minhas Observações` section ONLY when its text
 * is an exact duplicate of `frontmatterObservacoes` (already shown in the card above).
 */
export function extractDisplayBody(
	markdown: string,
	frontmatterObservacoes: string
): string {
	const body = stripFrontmatterAndLeadingTitle(markdown);
	if (!body) return "";

	const obsNorm = normalizeCompareText(frontmatterObservacoes || "");
	if (!obsNorm) return body;

	const lines = body.split("\n");
	const out: string[] = [];
	let i = 0;

	while (i < lines.length) {
		const line = lines[i];
		if (/^##\s+Minhas Observa[cç][oõ]es\s*$/i.test(line.trim())) {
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
 * Extracts the most recent bullet entry from `## Diário de Campanha`, if present.
 */
export function extractLatestDiaryEntry(markdown: string): ParsedDiaryEntry | null {
	const body = stripFrontmatterAndLeadingTitle(markdown);
	if (!body) return null;

	const lines = body.split("\n");
	let start = -1;
	for (let i = 0; i < lines.length; i += 1) {
		if (/^##\s+Di[aá]rio de Campanha\s*$/i.test(lines[i].trim())) {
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
			// Skip empty template placeholder like "**Início:**"
			if (clean && !/^\*\*In[ií]cio:\*\*\s*$/.test(clean)) {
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
			icon === "📍" ? "Onde parei" : icon === "🏆" ? "Marco" : "Sessão";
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
		tagLabel: "Diário",
		text: lastBullet.replace(/\*\*/g, "").trim(),
	};
}

/**
 * Appends a dated diary entry under `## Diário de Campanha`, creating the section
 * if it does not yet exist, while keeping all other sections intact.
 */
export function appendDiaryEntryToMarkdown(
	markdown: string,
	entry: DiaryEntryInput
): string {
	const cleanText = entry.text.trim();
	if (!cleanText) return markdown;

	const lineBreak = markdown.includes("\r\n") ? "\r\n" : "\n";
	const normalized = markdown.replace(/\r\n/g, "\n");
	const formatted = formatDiaryLine(entry);

	const lines = normalized.split("\n");
	let sectionIdx = -1;
	for (let i = 0; i < lines.length; i += 1) {
		if (/^##\s+Di[aá]rio de Campanha\s*$/i.test(lines[i].trim())) {
			sectionIdx = i;
			break;
		}
	}

	let result: string;
	if (sectionIdx === -1) {
		const trimmedEnd = normalized.replace(/\s+$/, "");
		result = `${trimmedEnd}\n\n${DIARY_SECTION_HEADING}\n\n${formatted}\n`;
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
	templateId: NotebookTemplateId
): { content: string; inserted: boolean; heading: string } {
	const def = NOTEBOOK_TEMPLATES.find((t) => t.id === templateId);
	if (!def) {
		return { content: markdown, inserted: false, heading: "" };
	}

	const lineBreak = markdown.includes("\r\n") ? "\r\n" : "\n";
	const normalized = markdown.replace(/\r\n/g, "\n");
	const escapedHeading = def.heading.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
	const headingRegex = new RegExp(`^${escapedHeading}\\s*$`, "im");

	if (headingRegex.test(normalized)) {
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

export function resolveGameCanvasPath(gameFilePath: string, gameTitle: string): string {
	const normPath = gameFilePath.replace(/\\/g, "/");
	const lastSlash = normPath.lastIndexOf("/");
	const folder = lastSlash > 0 ? normPath.slice(0, lastSlash) : "";
	const fileName = `${sanitizeFileName(gameTitle)} - Mapa.canvas`;
	return folder ? `${folder}/${fileName}` : fileName;
}

export function buildInitialGameCanvasJson(gameTitle: string): string {
	const payload = {
		nodes: [
			{
				id: "gvh-root-node",
				type: "text",
				text: `# ${gameTitle}\n\nUse este Canvas para conectar **lore**, **escolhas de RPG**, **pistas** ou **mapas mentais**.`,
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
	gameTitle: string
): string {
	const normalizedPath = canvasFilePath.replace(/\\/g, "/");
	const linkLine = `- [[${normalizedPath}|Mapa / Canvas — ${gameTitle}]]`;

	if (markdown.includes(normalizedPath)) {
		return markdown;
	}

	const lineBreak = markdown.includes("\r\n") ? "\r\n" : "\n";
	const normalized = markdown.replace(/\r\n/g, "\n");
	const lines = normalized.split("\n");

	let sectionIdx = -1;
	for (let i = 0; i < lines.length; i += 1) {
		if (/^##\s+Mapas\s*&\s*Canvas\s*$/i.test(lines[i].trim())) {
			sectionIdx = i;
			break;
		}
	}

	let result: string;
	if (sectionIdx === -1) {
		const trimmedEnd = normalized.replace(/\s+$/, "");
		result = `${trimmedEnd}\n\n${CANVAS_SECTION_HEADING}\n\n${linkLine}\n`;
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
