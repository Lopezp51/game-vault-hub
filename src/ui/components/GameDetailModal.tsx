import React, { useEffect, useMemo, useState } from "react";
import { Notice } from "obsidian";
import type {
	GameEditableFields,
	GameRecord,
	GameVaultSettings,
	SteamGridDbGame,
	SteamGridDbImage,
} from "../../types/game";
import {
	CONSOLE_FAMILIES,
	GAME_MODES,
	GAME_STATUSES,
	MEDIA_FORMATS,
	RAWG_STANDARD_GENRES,
	getFamilyDef,
	getRatingColor,
	getStatusDef,
} from "../../data/consoles";
import {
	getSteamGridDbHeroes,
	getSteamGridDbVerticalGrids,
	searchSteamGridDbGames,
} from "../../providers/steamGridDbProvider";
import {
	ConsoleFamilyIcon,
	FileTextIcon,
	HeartIcon,
	ImageIcon,
	SearchIcon,
	StarIcon,
	TrashIcon,
	TrophyIcon,
	XIcon,
} from "../icons/ConsoleIcons";

interface GameDetailModalProps {
	game: GameRecord;
	initialTab?: "geral" | "midia";
	settings: GameVaultSettings;
	onClose: () => void;
	onSave: (filePath: string, fields: Partial<GameEditableFields>) => Promise<void>;
	onDownloadMedia: (
		filePath: string,
		url: string,
		title: string,
		kind: "cover" | "hero"
	) => Promise<string>;
	onOpenNote: (game: GameRecord) => void;
	onTrash: (filePath: string) => Promise<void>;
}

type DetailTab = "geral" | "progresso" | "avaliacao" | "colecao" | "midia";

function toEditable(game: GameRecord): GameEditableFields {
	return {
		title: game.title,
		franquia: game.franquia,
		generos: [...game.generos],
		modo: game.modo,
		status: game.status,
		nota: game.nota,
		dataLancamento: game.dataLancamento,
		dev: [...game.dev],
		pub: [...game.pub],
		tempoJogadoHoras: game.tempoJogadoHoras,
		dataInicio: game.dataInicio,
		dataFim: game.dataFim,
		dataCompra: game.dataCompra,
		tags: [...game.tags],
		plataformas: [...game.plataformas],
		favorito: game.favorito,
		platinado: game.platinado,
		ultimaSessao: game.ultimaSessao,
		observacoes: game.observacoes,
		valorJogo: game.valorJogo,
		valorPago: game.valorPago,
		vezesQueZerei: game.vezesQueZerei,
		midiaJogo: game.midiaJogo,
		cover: game.cover,
		hero: game.hero,
	};
}

export const GameDetailModal: React.FC<GameDetailModalProps> = ({
	game,
	initialTab = "geral",
	settings,
	onClose,
	onSave,
	onDownloadMedia,
	onOpenNote,
	onTrash,
}) => {
	const [tab, setTab] = useState<DetailTab>(initialTab);
	const [form, setForm] = useState<GameEditableFields>(() => toEditable(game));
	const [saving, setSaving] = useState(false);
	const [confirmTrash, setConfirmTrash] = useState(false);

	// Input helpers for array fields
	const [genreInput, setGenreInput] = useState("");
	const [devText, setDevText] = useState(game.dev.join(", "));
	const [pubText, setPubText] = useState(game.pub.join(", "));
	const [tagsText, setTagsText] = useState(game.tags.join(", "));

	// SteamGridDB media tab state
	const [sgdbKind, setSgdbKind] = useState<"cover" | "hero">("cover");
	const [sgdbQuery, setSgdbQuery] = useState(game.title);
	const [sgdbGames, setSgdbGames] = useState<SteamGridDbGame[]>([]);
	const [selectedSgdbGameId, setSelectedSgdbGameId] = useState<number | null>(null);
	const [sgdbImages, setSgdbImages] = useState<SteamGridDbImage[]>([]);
	const [sgdbLoading, setSgdbLoading] = useState(false);
	const [sgdbError, setSgdbError] = useState<string | null>(null);
	const [downloadingImgId, setDownloadingImgId] = useState<number | null>(null);
	const [hasAutoSearched, setHasAutoSearched] = useState(false);

	useEffect(() => {
		const handleEsc = (e: KeyboardEvent) => {
			if (e.key === "Escape") onClose();
		};
		document.addEventListener("keydown", handleEsc);
		return () => document.removeEventListener("keydown", handleEsc);
	}, [onClose]);

	const runSgdbSearch = async (term: string, kind: "cover" | "hero") => {
		if (!settings.steamGridDbApiKey.trim()) {
			setSgdbError("Configure sua SteamGridDB API Key nas configurações do Game Vault Hub.");
			return;
		}
		setSgdbLoading(true);
		setSgdbError(null);
		try {
			const games = await searchSteamGridDbGames(term, settings.steamGridDbApiKey);
			setSgdbGames(games);
			if (games.length === 0) {
				setSelectedSgdbGameId(null);
				setSgdbImages([]);
				setSgdbError(`Nenhum jogo encontrado no SteamGridDB para "${term}".`);
				return;
			}
			const firstId = games[0].id;
			setSelectedSgdbGameId(firstId);
			const imgs =
				kind === "cover"
					? await getSteamGridDbVerticalGrids(firstId, settings.steamGridDbApiKey)
					: await getSteamGridDbHeroes(firstId, settings.steamGridDbApiKey);
			setSgdbImages(imgs);
		} catch (err) {
			setSgdbError(err instanceof Error ? err.message : "Erro ao consultar SteamGridDB.");
		} finally {
			setSgdbLoading(false);
		}
	};

	const loadSgdbImagesForGame = async (gameId: number, kind: "cover" | "hero") => {
		if (!settings.steamGridDbApiKey.trim()) return;
		setSelectedSgdbGameId(gameId);
		setSgdbLoading(true);
		setSgdbError(null);
		try {
			const imgs =
				kind === "cover"
					? await getSteamGridDbVerticalGrids(gameId, settings.steamGridDbApiKey)
					: await getSteamGridDbHeroes(gameId, settings.steamGridDbApiKey);
			setSgdbImages(imgs);
		} catch (err) {
			setSgdbError(err instanceof Error ? err.message : "Erro ao carregar imagens.");
		} finally {
			setSgdbLoading(false);
		}
	};

	useEffect(() => {
		if (tab === "midia" && !hasAutoSearched && settings.steamGridDbApiKey.trim()) {
			setHasAutoSearched(true);
			void runSgdbSearch(sgdbQuery, sgdbKind);
		}
	}, [tab, hasAutoSearched]);

	const handleSwitchSgdbKind = (nextKind: "cover" | "hero") => {
		setSgdbKind(nextKind);
		if (selectedSgdbGameId !== null) {
			void loadSgdbImagesForGame(selectedSgdbGameId, nextKind);
		}
	};

	const handlePickSgdbImage = async (img: SteamGridDbImage) => {
		setDownloadingImgId(img.id);
		try {
			const savedPath = await onDownloadMedia(game.filePath, img.url, form.title || game.title, sgdbKind);
			setForm((prev) => ({
				...prev,
				[sgdbKind]: savedPath,
			}));
			new Notice(
				sgdbKind === "cover"
					? "Capa vertical salva e aplicada!"
					: "Banner hero salvo e aplicado!"
			);
		} catch (err) {
			new Notice(err instanceof Error ? err.message : "Erro ao baixar imagem.");
		} finally {
			setDownloadingImgId(null);
		}
	};

	const togglePlatform = (plat: string) => {
		setForm((prev) => ({
			...prev,
			plataformas: prev.plataformas.includes(plat)
				? prev.plataformas.filter((p) => p !== plat)
				: [...prev.plataformas, plat],
		}));
	};

	const addGenre = (g: string) => {
		const clean = g.trim();
		if (!clean) return;
		setForm((prev) =>
			prev.generos.some((x) => x.toLowerCase() === clean.toLowerCase())
				? prev
				: { ...prev, generos: [...prev.generos, clean] }
		);
		setGenreInput("");
	};

	const removeGenre = (g: string) => {
		setForm((prev) => ({
			...prev,
			generos: prev.generos.filter((x) => x !== g),
		}));
	};

	const handleSave = async () => {
		if (!form.title.trim()) {
			new Notice("O título do jogo não pode ficar vazio.");
			return;
		}
		setSaving(true);
		try {
			const parsedDev = devText
				.split(",")
				.map((s) => s.trim())
				.filter(Boolean);
			const parsedPub = pubText
				.split(",")
				.map((s) => s.trim())
				.filter(Boolean);
			const parsedTags = tagsText
				.split(",")
				.map((s) => s.trim().replace(/^#/, ""))
				.filter(Boolean);

			await onSave(game.filePath, {
				...form,
				dev: parsedDev,
				pub: parsedPub,
				tags: parsedTags.length > 0 ? parsedTags : ["jogo"],
			});
			new Notice(`"${form.title}" salvo!`);
			onClose();
		} catch (err) {
			new Notice(err instanceof Error ? err.message : "Erro ao salvar jogo.");
		} finally {
			setSaving(false);
		}
	};

	const handleTrash = async () => {
		if (!confirmTrash) {
			setConfirmTrash(true);
			return;
		}
		try {
			await onTrash(game.filePath);
			new Notice(`"${game.title}" movido para a lixeira.`);
			onClose();
		} catch (err) {
			new Notice(err instanceof Error ? err.message : "Erro ao excluir nota.");
		}
	};

	const primaryFamily = getFamilyDef(game.consoleFamilies[0] ?? "unassigned");
	const statusDef = getStatusDef(form.status);
	const ratingColor = getRatingColor(form.nota);

	const savingsInfo = useMemo(() => {
		if (form.valorJogo === null || form.valorPago === null) return null;
		const diff = form.valorJogo - form.valorPago;
		const pct = form.valorJogo > 0 ? Math.round((diff / form.valorJogo) * 100) : 0;
		return { diff, pct };
	}, [form.valorJogo, form.valorPago]);

	const consoleFamiliesToSelect = CONSOLE_FAMILIES.filter(
		(f) => f.id !== "all" && f.id !== "unassigned"
	);

	return (
		<div className="gvh-modal-backdrop" onClick={onClose}>
			<div className="gvh-modal gvh-detail-modal" onClick={(e) => e.stopPropagation()}>
				{/* Atmospheric Header (Hero banner OR blurred cover backdrop!) */}
				<div
					className="gvh-detail-hero"
					style={{ "--gvh-fallback-color": primaryFamily.color } as React.CSSProperties}
				>
					{game.heroUrl ? (
						<img src={game.heroUrl} alt="" className="gvh-detail-hero-img" />
					) : game.coverUrl ? (
						<img src={game.coverUrl} alt="" className="gvh-detail-hero-blur" />
					) : (
						<div className="gvh-detail-hero-gradient" />
					)}
					<div className="gvh-detail-hero-scrim" />

					<button type="button" className="gvh-modal-close" onClick={onClose} aria-label="Fechar">
						<XIcon size={18} />
					</button>

					<div className="gvh-detail-hero-content">
						<div className="gvh-detail-poster">
							{game.coverUrl ? (
								<img src={game.coverUrl} alt={form.title} />
							) : (
								<div className="gvh-detail-poster-empty">
									<ConsoleFamilyIcon family={primaryFamily.id} size={32} />
								</div>
							)}
						</div>

						<div className="gvh-detail-summary">
							<h2>{form.title || "Sem título"}</h2>
							<div className="gvh-detail-badges">
								{form.status && (
									<span
										className="gvh-status-pill"
										style={{ "--gvh-status-color": statusDef.color } as React.CSSProperties}
									>
										<span className="gvh-dot" style={{ backgroundColor: statusDef.color }} />
										{statusDef.label}
									</span>
								)}
								{form.nota !== null && (
									<span className="gvh-rating-badge" style={{ color: ratingColor }}>
										<StarIcon size={12} /> {form.nota} / 10
									</span>
								)}
								{form.plataformas.map((p) => (
									<span key={p} className="gvh-plat-badge">
										{p}
									</span>
								))}
								{game.releaseYear && <span className="gvh-mini-tag">{game.decade}</span>}
							</div>

							<div className="gvh-detail-quick-row">
								<button
									type="button"
									className={`gvh-toggle-pill ${form.favorito ? "is-fav" : ""}`}
									onClick={() => setForm((p) => ({ ...p, favorito: !p.favorito }))}
								>
									<HeartIcon size={13} filled={form.favorito} />
									<span>{form.favorito ? "Favorito" : "Favoritar"}</span>
								</button>
								<button
									type="button"
									className={`gvh-toggle-pill ${form.platinado ? "is-plat" : ""}`}
									onClick={() => setForm((p) => ({ ...p, platinado: !p.platinado }))}
								>
									<TrophyIcon size={13} />
									<span>{form.platinado ? "Platinado" : "Platinar"}</span>
								</button>
								<button
									type="button"
									className="gvh-toggle-pill"
									onClick={() => onOpenNote(game)}
								>
									<FileTextIcon size={13} />
									<span>Abrir nota .md</span>
								</button>
							</div>
						</div>
					</div>
				</div>

				{/* Navigation Tabs */}
				<div className="gvh-modal-tabs">
					{(
						[
							["geral", "Geral"],
							["progresso", "Progresso"],
							["avaliacao", "Avaliação"],
							["colecao", "Coleção"],
							["midia", "Mídia (SteamGridDB)"],
						] as Array<[DetailTab, string]>
					).map(([id, label]) => (
						<button
							key={id}
							type="button"
							className={`gvh-tab-btn ${tab === id ? "is-active" : ""}`}
							onClick={() => setTab(id)}
						>
							{id === "midia" && <ImageIcon size={13} />}
							<span>{label}</span>
						</button>
					))}
				</div>

				{/* Tab Content */}
				<div className="gvh-modal-body">
					{tab === "geral" && (
						<div className="gvh-form-stack">
							<div className="gvh-form-grid-2">
								<label className="gvh-field">
									<span>Título</span>
									<input
										type="text"
										value={form.title}
										onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
									/>
								</label>
								<label className="gvh-field">
									<span>Franquia</span>
									<input
										type="text"
										placeholder="Ex.: Resident Evil, Zelda..."
										value={form.franquia}
										onChange={(e) => setForm((p) => ({ ...p, franquia: e.target.value }))}
									/>
								</label>
							</div>

							<div className="gvh-form-grid-2">
								<label className="gvh-field">
									<span>Data de lançamento</span>
									<input
										type="date"
										value={form.dataLancamento}
										onChange={(e) => setForm((p) => ({ ...p, dataLancamento: e.target.value }))}
									/>
								</label>
								<div className="gvh-field">
									<span>Modo</span>
									<div className="gvh-chip-group">
										{GAME_MODES.map((m) => (
											<button
												key={m}
												type="button"
												className={`gvh-chip ${form.modo === m ? "is-active" : ""}`}
												onClick={() =>
													setForm((p) => ({ ...p, modo: p.modo === m ? "" : m }))
												}
											>
												{m}
											</button>
										))}
									</div>
								</div>
							</div>

							<div className="gvh-field">
								<span>Plataformas (selecione 1 ou mais consoles)</span>
								<div className="gvh-platform-picker">
									{consoleFamiliesToSelect.map((fam) => (
										<div key={fam.id} className="gvh-platform-group">
											<div className="gvh-platform-group-title" style={{ color: fam.color }}>
												<ConsoleFamilyIcon family={fam.id} size={13} />
												<span>{fam.label}</span>
											</div>
											<div className="gvh-chip-group">
												{fam.consoles.map((c) => {
													const active = form.plataformas.includes(c);
													return (
														<button
															key={c}
															type="button"
															className={`gvh-chip ${active ? "is-active" : ""}`}
															style={active ? { borderColor: fam.color } : undefined}
															onClick={() => togglePlatform(c)}
														>
															{c}
														</button>
													);
												})}
											</div>
										</div>
									))}
								</div>
							</div>

							<div className="gvh-field">
								<span>Gêneros (padrão RAWG em inglês)</span>
								<div className="gvh-chip-group">
									{form.generos.map((g) => (
										<button
											key={g}
											type="button"
											className="gvh-chip is-active"
											onClick={() => removeGenre(g)}
											title="Clique para remover"
										>
											{g} <XIcon size={11} />
										</button>
									))}
								</div>
								<div className="gvh-inline-add">
									<input
										type="text"
										placeholder="Adicionar gênero (ex.: RPG, Action, Horror)..."
										value={genreInput}
										onChange={(e) => setGenreInput(e.target.value)}
										onKeyDown={(e) => {
											if (e.key === "Enter") {
												e.preventDefault();
												addGenre(genreInput);
											}
										}}
									/>
									<button
										type="button"
										className="gvh-secondary-btn"
										onClick={() => addGenre(genreInput)}
									>
										Adicionar
									</button>
								</div>
								<div className="gvh-chip-group gvh-genre-suggestions">
									{RAWG_STANDARD_GENRES.filter(
										(g) => !form.generos.some((x) => x.toLowerCase() === g.toLowerCase())
									)
										.slice(0, 14)
										.map((g) => (
											<button
												key={g}
												type="button"
												className="gvh-chip is-subtle"
												onClick={() => addGenre(g)}
											>
												+ {g}
											</button>
										))}
								</div>
							</div>

							<div className="gvh-form-grid-2">
								<label className="gvh-field">
									<span>Desenvolvedora(s) (separar por vírgula)</span>
									<input
										type="text"
										value={devText}
										onChange={(e) => setDevText(e.target.value)}
									/>
								</label>
								<label className="gvh-field">
									<span>Publicadora(s) (separar por vírgula)</span>
									<input
										type="text"
										value={pubText}
										onChange={(e) => setPubText(e.target.value)}
									/>
								</label>
							</div>

							<label className="gvh-field">
								<span>Tags (separar por vírgula)</span>
								<input
									type="text"
									value={tagsText}
									onChange={(e) => setTagsText(e.target.value)}
								/>
							</label>
						</div>
					)}

					{tab === "progresso" && (
						<div className="gvh-form-stack">
							<div className="gvh-field">
								<span>Status</span>
								<div className="gvh-chip-group">
									{GAME_STATUSES.map((st) => {
										const active = form.status === st.value;
										return (
											<button
												key={st.value}
												type="button"
												className={`gvh-chip ${active ? "is-active" : ""}`}
												style={active ? { borderColor: st.color } : undefined}
												onClick={() =>
													setForm((p) => ({
														...p,
														status: p.status === st.value ? "" : st.value,
													}))
												}
											>
												<span className="gvh-dot" style={{ backgroundColor: st.color }} />
												{st.label}
											</button>
										);
									})}
								</div>
							</div>

							<div className="gvh-form-grid-2">
								<label className="gvh-field">
									<span>Horas jogadas</span>
									<input
										type="number"
										min={0}
										step={0.5}
										value={form.tempoJogadoHoras}
										onChange={(e) =>
											setForm((p) => ({
												...p,
												tempoJogadoHoras: Math.max(0, Number(e.target.value) || 0),
											}))
										}
									/>
								</label>
								<label className="gvh-field">
									<span>Vezes que zerei</span>
									<input
										type="number"
										min={0}
										step={1}
										value={form.vezesQueZerei}
										onChange={(e) =>
											setForm((p) => ({
												...p,
												vezesQueZerei: Math.max(0, Math.round(Number(e.target.value) || 0)),
											}))
										}
									/>
								</label>
							</div>

							<div className="gvh-form-grid-3">
								<label className="gvh-field">
									<span>Data de início</span>
									<input
										type="date"
										value={form.dataInicio}
										onChange={(e) => setForm((p) => ({ ...p, dataInicio: e.target.value }))}
									/>
								</label>
								<label className="gvh-field">
									<span>Data de término</span>
									<input
										type="date"
										value={form.dataFim}
										onChange={(e) => setForm((p) => ({ ...p, dataFim: e.target.value }))}
									/>
								</label>
								<label className="gvh-field">
									<span>Última sessão</span>
									<input
										type="date"
										value={form.ultimaSessao}
										onChange={(e) => setForm((p) => ({ ...p, ultimaSessao: e.target.value }))}
									/>
								</label>
							</div>
						</div>
					)}

					{tab === "avaliacao" && (
						<div className="gvh-form-stack">
							<div className="gvh-field">
								<div className="gvh-rating-header">
									<span>Nota pessoal (0 a 10 — passo 0.5)</span>
									<strong style={{ color: ratingColor }}>
										{form.nota !== null ? `★ ${form.nota} / 10` : "Sem nota"}
									</strong>
								</div>
								<div className="gvh-rating-controls">
									<input
										type="range"
										min={0}
										max={10}
										step={0.5}
										value={form.nota ?? 0}
										onChange={(e) => setForm((p) => ({ ...p, nota: Number(e.target.value) }))}
									/>
									<input
										type="number"
										min={0}
										max={10}
										step={0.5}
										className="gvh-rating-num"
										value={form.nota ?? ""}
										placeholder="—"
										onChange={(e) => {
											const v = e.target.value;
											setForm((p) => ({
												...p,
												nota: v === "" ? null : Math.min(10, Math.max(0, Number(v))),
											}));
										}}
									/>
									{form.nota !== null && (
										<button
											type="button"
											className="gvh-secondary-btn"
											onClick={() => setForm((p) => ({ ...p, nota: null }))}
										>
											Limpar
										</button>
									)}
								</div>
								<div className="gvh-chip-group">
									{[5, 6, 7, 7.5, 8, 8.5, 9, 9.5, 10].map((v) => (
										<button
											key={v}
											type="button"
											className={`gvh-chip ${form.nota === v ? "is-active" : ""}`}
											onClick={() => setForm((p) => ({ ...p, nota: v }))}
										>
											★ {v}
										</button>
									))}
								</div>
							</div>

							<label className="gvh-field">
								<span>Observações / Review</span>
								<textarea
									rows={6}
									placeholder="Suas impressões, memórias, pontos fortes/fracos..."
									value={form.observacoes}
									onChange={(e) => setForm((p) => ({ ...p, observacoes: e.target.value }))}
								/>
							</label>
						</div>
					)}

					{tab === "colecao" && (
						<div className="gvh-form-stack">
							<div className="gvh-field">
								<span>Formato da mídia</span>
								<div className="gvh-chip-group">
									{MEDIA_FORMATS.map((mf) => (
										<button
											key={mf}
											type="button"
											className={`gvh-chip ${form.midiaJogo === mf ? "is-active" : ""}`}
											onClick={() =>
												setForm((p) => ({ ...p, midiaJogo: p.midiaJogo === mf ? "" : mf }))
											}
										>
											{mf}
										</button>
									))}
								</div>
							</div>

							<div className="gvh-form-grid-3">
								<label className="gvh-field">
									<span>Valor do jogo (R$)</span>
									<input
										type="number"
										min={0}
										step={0.01}
										placeholder="0.00"
										value={form.valorJogo ?? ""}
										onChange={(e) =>
											setForm((p) => ({
												...p,
												valorJogo: e.target.value === "" ? null : Number(e.target.value),
											}))
										}
									/>
								</label>
								<label className="gvh-field">
									<span>Valor pago (R$)</span>
									<input
										type="number"
										min={0}
										step={0.01}
										placeholder="0.00"
										value={form.valorPago ?? ""}
										onChange={(e) =>
											setForm((p) => ({
												...p,
												valorPago: e.target.value === "" ? null : Number(e.target.value),
											}))
										}
									/>
								</label>
								<label className="gvh-field">
									<span>Data de compra</span>
									<input
										type="date"
										value={form.dataCompra}
										onChange={(e) => setForm((p) => ({ ...p, dataCompra: e.target.value }))}
									/>
								</label>
							</div>

							{savingsInfo && savingsInfo.diff > 0 && (
								<div className="gvh-savings-callout">
									Economia nesta compra:{" "}
									<strong>
										{savingsInfo.diff.toLocaleString("pt-BR", {
											style: "currency",
											currency: "BRL",
										})}
									</strong>{" "}
									({savingsInfo.pct}% de desconto)
								</div>
							)}
						</div>
					)}

					{tab === "midia" && (
						<div className="gvh-form-stack">
							<div className="gvh-media-controls">
								<div className="gvh-chip-group">
									<button
										type="button"
										className={`gvh-chip ${sgdbKind === "cover" ? "is-active" : ""}`}
										onClick={() => handleSwitchSgdbKind("cover")}
									>
										Pôster Vertical (600×900)
									</button>
									<button
										type="button"
										className={`gvh-chip ${sgdbKind === "hero" ? "is-active" : ""}`}
										onClick={() => handleSwitchSgdbKind("hero")}
									>
										Banner Hero (Opcional)
									</button>
								</div>

								<div className="gvh-inline-add">
									<input
										type="text"
										value={sgdbQuery}
										placeholder="Buscar jogo no SteamGridDB..."
										onChange={(e) => setSgdbQuery(e.target.value)}
										onKeyDown={(e) => {
											if (e.key === "Enter") {
												e.preventDefault();
												void runSgdbSearch(sgdbQuery, sgdbKind);
											}
										}}
									/>
									<button
										type="button"
										className="gvh-add-btn"
										disabled={sgdbLoading}
										onClick={() => void runSgdbSearch(sgdbQuery, sgdbKind)}
									>
										<SearchIcon size={14} />
										<span>{sgdbLoading ? "Buscando..." : "Buscar"}</span>
									</button>
								</div>
							</div>

							{sgdbGames.length > 1 && (
								<div className="gvh-field">
									<span>Correspondências no SteamGridDB</span>
									<div className="gvh-chip-group">
										{sgdbGames.slice(0, 6).map((sg) => (
											<button
												key={sg.id}
												type="button"
												className={`gvh-chip ${selectedSgdbGameId === sg.id ? "is-active" : ""}`}
												onClick={() => void loadSgdbImagesForGame(sg.id, sgdbKind)}
											>
												{sg.name}
											</button>
										))}
									</div>
								</div>
							)}

							{sgdbError && <div className="gvh-error-box">{sgdbError}</div>}

							{sgdbImages.length > 0 && (
								<div
									className={
										sgdbKind === "cover" ? "gvh-sgdb-grid" : "gvh-sgdb-hero-grid"
									}
								>
									{sgdbImages.slice(0, 18).map((img) => (
										<button
											key={img.id}
											type="button"
											className={`gvh-sgdb-item ${downloadingImgId === img.id ? "is-loading" : ""}`}
											disabled={downloadingImgId !== null}
											onClick={() => void handlePickSgdbImage(img)}
											title={`Usar esta arte (${img.width}×${img.height})`}
										>
											<img src={img.thumb} alt="" loading="lazy" />
											<span className="gvh-sgdb-dim">
												{downloadingImgId === img.id
													? "Baixando..."
													: `${img.width}×${img.height}`}
											</span>
										</button>
									))}
								</div>
							)}

							<div className="gvh-form-grid-2">
								<label className="gvh-field">
									<span>Caminho da capa (cover)</span>
									<input
										type="text"
										value={form.cover}
										placeholder="assets/covers/meu-jogo.png"
										onChange={(e) => setForm((p) => ({ ...p, cover: e.target.value }))}
									/>
								</label>
								<label className="gvh-field">
									<span>Caminho do banner hero (opcional)</span>
									<input
										type="text"
										value={form.hero}
										placeholder="Deixe vazio para backdrop blur automático"
										onChange={(e) => setForm((p) => ({ ...p, hero: e.target.value }))}
									/>
								</label>
							</div>
						</div>
					)}
				</div>

				{/* Modal Footer */}
				<div className="gvh-modal-footer">
					<button
						type="button"
						className={`gvh-danger-btn ${confirmTrash ? "is-confirm" : ""}`}
						onClick={() => void handleTrash()}
					>
						<TrashIcon size={14} />
						<span>{confirmTrash ? "Confirmar envio à lixeira?" : "Excluir"}</span>
					</button>

					<div className="gvh-modal-footer-right">
						<button type="button" className="gvh-secondary-btn" onClick={onClose}>
							Cancelar
						</button>
						<button
							type="button"
							className="gvh-add-btn"
							disabled={saving}
							onClick={() => void handleSave()}
						>
							<span>{saving ? "Salvando..." : "Salvar alterações"}</span>
						</button>
					</div>
				</div>
			</div>
		</div>
	);
};

