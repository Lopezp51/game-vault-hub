import React, { useEffect, useState } from "react";
import { Notice } from "obsidian";
import type {
	GameEditableFields,
	GameVaultSettings,
	RawgGameDetails,
	RawgSearchResult,
	SteamGridDbGame,
	SteamGridDbImage,
} from "../../types/game";
import {
	CONSOLE_FAMILIES,
	GAME_MODES,
	GAME_STATUSES,
	MEDIA_FORMATS,
} from "../../data/consoles";
import {
	createEmptyEditableFields,
	resolveGameTargetFolder,
} from "../../data/frontmatterNormalizer";
import { getRawgGameDetails, searchRawgGames } from "../../providers/rawgProvider";
import { lookupIgdbGameWithTimeToBeat } from "../../providers/igdbProvider";
import {
	getSteamGridDbVerticalGrids,
	searchSteamGridDbGames,
} from "../../providers/steamGridDbProvider";
import { ConsoleFamilyIcon, SearchIcon, StarIcon, StatusIcon, XIcon } from "../icons/ConsoleIcons";
import { useI18n } from "../../i18n/react";

interface AddGameModalProps {
	settings: GameVaultSettings;
	onClose: () => void;
	onCreateGame: (
		fields: GameEditableFields,
		coverDownloadUrl: string | null,
		description?: string
	) => Promise<void>;
}

type AddMode = "api" | "manual";

export const AddGameModal: React.FC<AddGameModalProps> = ({
	settings,
	onClose,
	onCreateGame,
}) => {
	const {
		currencySymbol,
		L,
		t,
		getStatusLabel,
		getMediaLabel,
		getModeLabel,
		getFamilyLabel,
	} = useI18n();
	const [mode, setMode] = useState<AddMode>(settings.rawgApiKey.trim() ? "api" : "manual");
	const [query, setQuery] = useState("");
	const [searching, setSearching] = useState(false);
	const [searchError, setSearchError] = useState<string | null>(null);
	const [results, setResults] = useState<RawgSearchResult[]>([]);

	const [loadingDetails, setLoadingDetails] = useState(false);
	const [selectedRawg, setSelectedRawg] = useState<RawgGameDetails | null>(null);
	const [sgdbGames, setSgdbGames] = useState<SteamGridDbGame[]>([]);
	const [selectedSgdbGameId, setSelectedSgdbGameId] = useState<number | null>(null);
	const [sgdbCovers, setSgdbCovers] = useState<SteamGridDbImage[]>([]);
	const [selectedCoverUrl, setSelectedCoverUrl] = useState<string | null>(null);

	const [form, setForm] = useState<GameEditableFields>(() => createEmptyEditableFields());
	const [devText, setDevText] = useState("");
	const [pubText, setPubText] = useState("");
	const [saving, setSaving] = useState(false);

	useEffect(() => {
		const handleEsc = (e: KeyboardEvent) => {
			if (e.key === "Escape") onClose();
		};
		document.addEventListener("keydown", handleEsc);
		return () => document.removeEventListener("keydown", handleEsc);
	}, [onClose]);

	const handleSearchRawg = async () => {
		if (!query.trim()) return;
		setSearching(true);
		setSearchError(null);
		setSelectedRawg(null);
		try {
			const list = await searchRawgGames(query, settings.rawgApiKey);
			setResults(list);
			if (list.length === 0) {
				setSearchError(
					L(
						`Nenhum jogo encontrado no RAWG para "${query}".`,
						`No games found on RAWG for "${query}".`
					)
				);
			}
		} catch (err) {
			setSearchError(
				err instanceof Error
					? err.message
					: L("Erro ao buscar no RAWG.", "Error searching RAWG.")
			);
		} finally {
			setSearching(false);
		}
	};

	const handleSelectRawgGame = async (item: RawgSearchResult) => {
		setLoadingDetails(true);
		setSearchError(null);
		setSgdbCovers([]);
		setSgdbGames([]);
		setSelectedSgdbGameId(null);

		try {
			const igdbConfigured = Boolean(
				settings.igdbClientId.trim() && settings.igdbClientSecret.trim()
			);
			const releaseYearMatch = (item.released ?? "").match(/\b(19\d{2}|20\d{2})\b/);
			const [details, sgdbMatches, igdbLookup] = await Promise.all([
				getRawgGameDetails(item.id, settings.rawgApiKey),
				settings.steamGridDbApiKey.trim()
					? searchSteamGridDbGames(item.name, settings.steamGridDbApiKey).catch(() => [])
					: Promise.resolve([]),
				igdbConfigured
					? lookupIgdbGameWithTimeToBeat(
							item.name,
							{
								clientId: settings.igdbClientId,
								clientSecret: settings.igdbClientSecret,
								accessToken: settings.igdbAccessToken,
								tokenExpiresAt: settings.igdbTokenExpiresAt,
							},
							{ releaseYear: releaseYearMatch ? Number(releaseYearMatch[1]) : null }
						).catch(() => null)
					: Promise.resolve(null),
			]);

			const igdbTtb = igdbLookup?.ttb ?? null;
			const resolvedEstimatedHours =
				igdbTtb?.normallyHours ?? igdbTtb?.hastilyHours ?? details.playtime;

			setSelectedRawg(details);
			setForm({
				...createEmptyEditableFields(),
				title: details.name,
				dataLancamento: details.released,
				generos: details.genres,
				modo: details.inferredMode,
				metacritic: details.metacritic,
				tempoEstimadoHoras: resolvedEstimatedHours,
				tempoEstimadoRapido: igdbTtb?.hastilyHours ?? null,
				tempoEstimado100: igdbTtb?.completelyHours ?? null,
				igdbId: igdbLookup?.game.id ?? null,
				igdbSlug: igdbLookup?.game.slug ?? "",
				rawgId: details.id,
				rawgSlug: details.slug,
				rawgRating: details.rating > 0 ? details.rating : null,
				rawgRatingsCount: details.ratingsCount > 0 ? details.ratingsCount : null,
				dev: details.developers,
				pub: details.publishers,
				plataformas: details.platforms.length > 0 ? [details.platforms[0]] : [],
			});
			setDevText(details.developers.join(", "));
			setPubText(details.publishers.join(", "));

			setSgdbGames(sgdbMatches);
			if (sgdbMatches.length > 0 && settings.steamGridDbApiKey.trim()) {
				const firstId = sgdbMatches[0].id;
				setSelectedSgdbGameId(firstId);
				const grids = await getSteamGridDbVerticalGrids(
					firstId,
					settings.steamGridDbApiKey
				).catch(() => []);
				setSgdbCovers(grids);
				setSelectedCoverUrl(grids[0]?.url ?? details.backgroundImage ?? null);
			} else {
				setSelectedCoverUrl(details.backgroundImage ?? null);
			}
		} catch (err) {
			setSearchError(
				err instanceof Error
					? err.message
					: L("Erro ao carregar detalhes.", "Error loading details.")
			);
		} finally {
			setLoadingDetails(false);
		}
	};

	const handleChangeSgdbGame = async (gameId: number) => {
		if (!settings.steamGridDbApiKey.trim()) return;
		setSelectedSgdbGameId(gameId);
		try {
			const grids = await getSteamGridDbVerticalGrids(gameId, settings.steamGridDbApiKey);
			setSgdbCovers(grids);
			if (grids[0]?.url) setSelectedCoverUrl(grids[0].url);
		} catch {
			new Notice(
				L(
					"Erro ao carregar capas desse item no SteamGridDB.",
					"Failed to load covers for this item on SteamGridDB."
				)
			);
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

	const handleSubmit = async () => {
		if (!form.title.trim()) {
			new Notice(L("Informe o título do jogo.", "Please enter the game title."));
			return;
		}
		setSaving(true);
		try {
			const finalFields: GameEditableFields = {
				...form,
				dev: devText
					.split(",")
					.map((s) => s.trim())
					.filter(Boolean),
				pub: pubText
					.split(",")
					.map((s) => s.trim())
					.filter(Boolean),
			};
			await onCreateGame(finalFields, selectedCoverUrl, selectedRawg?.descriptionRaw);
			new Notice(t("notice.createdGame", { title: finalFields.title }));
			onClose();
		} catch (err) {
			new Notice(
				err instanceof Error ? err.message : L("Erro ao criar jogo.", "Failed to create game.")
			);
		} finally {
			setSaving(false);
		}
	};

	const targetFolderPreview = resolveGameTargetFolder(form, settings);
	const consoleFamiliesToSelect = CONSOLE_FAMILIES.filter(
		(f) => f.id !== "all" && f.id !== "unassigned"
	);

	return (
		<div className="gvh-modal-backdrop" onClick={onClose}>
			<div className="gvh-modal gvh-add-modal" onClick={(e) => e.stopPropagation()}>
				<div className="gvh-add-header">
					<div>
						<h2>{L("Adicionar Novo Jogo", "Add New Game")}</h2>
						<p className="gvh-muted-note">
							{L("Destino", "Destination")}: <code>{targetFolderPreview}/</code>
						</p>
					</div>
					<button
						type="button"
						className="gvh-modal-close is-static"
						onClick={onClose}
						aria-label={t("common.close")}
					>
						<XIcon size={18} />
					</button>
				</div>

				<div className="gvh-modal-tabs">
					<button
						type="button"
						className={`gvh-tab-btn ${mode === "api" ? "is-active" : ""}`}
						onClick={() => setMode("api")}
					>
						{L("Buscar via RAWG + SteamGridDB", "Search via RAWG + SteamGridDB")}
					</button>
					<button
						type="button"
						className={`gvh-tab-btn ${mode === "manual" ? "is-active" : ""}`}
						onClick={() => setMode("manual")}
					>
						{L("Cadastro Manual", "Manual Entry")}
					</button>
				</div>

				<div className="gvh-modal-body">
					{mode === "api" && (
						<div className="gvh-form-stack">
							{!settings.rawgApiKey.trim() && (
								<div className="gvh-warn-box">
									{L("Configure sua", "Configure your")}{" "}
									<strong>RAWG API Key</strong>{" "}
									{L("(e opcionalmente sua", "(and optionally your")}{" "}
									<strong>SteamGridDB API Key</strong>) {L("em", "in")}{" "}
									<em>
										{L(
											"Configurações → Game Vault Hub",
											"Settings → Game Vault Hub"
										)}
									</em>{" "}
									{L(
										"para buscar jogos automaticamente.",
										"to search games automatically."
									)}
								</div>
							)}

							<div className="gvh-inline-add">
								<input
									type="text"
									placeholder={L(
										"Digite o nome do jogo (ex.: Elden Ring, Hollow Knight, Chrono Trigger)...",
										"Type the game name (e.g. Elden Ring, Hollow Knight, Chrono Trigger)..."
									)}
									value={query}
									autoFocus
									onChange={(e) => setQuery(e.target.value)}
									onKeyDown={(e) => {
										if (e.key === "Enter") {
											e.preventDefault();
											void handleSearchRawg();
										}
									}}
								/>
								<button
									type="button"
									className="gvh-add-btn"
									disabled={searching || !settings.rawgApiKey.trim()}
									onClick={() => void handleSearchRawg()}
								>
									<SearchIcon size={14} />
									<span>{searching ? L("Buscando...", "Searching...") : t("common.search")}</span>
								</button>
							</div>

							{searchError && <div className="gvh-error-box">{searchError}</div>}

							{/* Step 1: RAWG Search Results List */}
							{!selectedRawg && !loadingDetails && results.length > 0 && (
								<div className="gvh-rawg-results">
									{results.map((item) => (
										<button
											key={item.id}
											type="button"
											className="gvh-rawg-item"
											onClick={() => void handleSelectRawgGame(item)}
										>
											<div className="gvh-rawg-thumb">
												{item.backgroundImage ? (
													<img src={item.backgroundImage} alt="" loading="lazy" />
												) : (
													<div className="gvh-rawg-thumb-empty">?</div>
												)}
											</div>
											<div className="gvh-rawg-info">
												<strong>{item.name}</strong>
												<div className="gvh-rawg-meta">
													<span>{item.released ? item.released.slice(0, 4) : L("Sem data", "No date")}</span>
													{item.metacritic && (
														<span className="gvh-metacritic">MC {item.metacritic}</span>
													)}
													{item.genres.slice(0, 3).map((g) => (
														<span key={g} className="gvh-mini-tag">
															{g}
														</span>
													))}
												</div>
												{item.platforms.length > 0 && (
													<div className="gvh-rawg-plats">
														{item.platforms.slice(0, 6).join(" · ")}
													</div>
												)}
											</div>
										</button>
									))}
								</div>
							)}

							{loadingDetails && (
								<div className="gvh-loading-box">
									{L(
										"Carregando metadados do RAWG e capas verticais do SteamGridDB...",
										"Loading RAWG metadata and SteamGridDB vertical covers..."
									)}
								</div>
							)}

							{/* Step 2: Configure selected game + choose vertical SteamGridDB cover */}
							{selectedRawg && !loadingDetails && (
								<div className="gvh-add-configure">
									<div className="gvh-add-back-row">
										<button
											type="button"
											className="gvh-link-btn"
											onClick={() => setSelectedRawg(null)}
										>
											← {L("Voltar aos resultados da busca", "Back to search results")}
										</button>
									</div>

									<div className="gvh-add-split">
										{/* Left: Cover preview + SteamGridDB vertical picker */}
										<div className="gvh-add-cover-col">
											<div className="gvh-add-cover-preview">
												{selectedCoverUrl ? (
													<img src={selectedCoverUrl} alt={form.title} />
												) : (
													<div className="gvh-add-cover-empty">
														{L("Sem capa selecionada", "No cover selected")}
													</div>
												)}
											</div>

											<div className="gvh-field">
												<span>
													{L("Capas SteamGridDB 600×900", "SteamGridDB 600×900 Covers")}{" "}
													{sgdbCovers.length > 0 ? `(${sgdbCovers.length})` : ""}
												</span>
												{sgdbGames.length > 1 && (
													<select
														className="gvh-sort-select"
														value={selectedSgdbGameId ?? ""}
														onChange={(e) => void handleChangeSgdbGame(Number(e.target.value))}
													>
														{sgdbGames.slice(0, 6).map((sg) => (
															<option key={sg.id} value={sg.id}>
																SteamGridDB: {sg.name}
															</option>
														))}
													</select>
												)}

												<div className="gvh-sgdb-mini-grid">
													{sgdbCovers.slice(0, 8).map((img) => (
														<button
															key={img.id}
															type="button"
															className={`gvh-sgdb-mini ${selectedCoverUrl === img.url ? "is-selected" : ""}`}
															onClick={() => setSelectedCoverUrl(img.url)}
														>
															<img src={img.thumb} alt="" loading="lazy" />
														</button>
													))}
													{selectedRawg.backgroundImage && (
														<button
															type="button"
															className={`gvh-sgdb-mini ${selectedCoverUrl === selectedRawg.backgroundImage ? "is-selected" : ""}`}
															onClick={() => setSelectedCoverUrl(selectedRawg.backgroundImage)}
															title={L("Usar imagem padrão do RAWG", "Use default RAWG image")}
														>
															<img src={selectedRawg.backgroundImage} alt="RAWG" />
															<span className="gvh-sgdb-mini-tag">RAWG</span>
														</button>
													)}
													<button
														type="button"
														className={`gvh-sgdb-mini is-none ${selectedCoverUrl === null ? "is-selected" : ""}`}
														onClick={() => setSelectedCoverUrl(null)}
													>
														{t("common.noCover")}
													</button>
												</div>
											</div>
										</div>

										{/* Right: Core game fields */}
										<div className="gvh-form-stack">
											<div className="gvh-form-grid-2">
												<label className="gvh-field">
													<span>{L("Título", "Title")}</span>
													<input
														type="text"
														value={form.title}
														onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
													/>
												</label>
												<label className="gvh-field">
													<span>{L("Lançamento", "Release date")}</span>
													<input
														type="date"
														value={form.dataLancamento}
														onChange={(e) =>
															setForm((p) => ({ ...p, dataLancamento: e.target.value }))
														}
													/>
												</label>
											</div>

											<div className="gvh-field">
												<span>
													{L(
														"Plataforma(s) onde você tem/joga",
														"Platform(s) where you own/play it"
													)}
												</span>
												{selectedRawg.platforms.length > 0 && (
													<div className="gvh-chip-group">
														{selectedRawg.platforms.map((pl) => {
															const active = form.plataformas.includes(pl);
															return (
																<button
																	key={pl}
																	type="button"
																	className={`gvh-chip ${active ? "is-active" : ""}`}
																	onClick={() => togglePlatform(pl)}
																>
																	{pl}
																</button>
															);
														})}
													</div>
												)}
												<details className="gvh-details-more">
													<summary>
														{L(
															`Escolher outras plataformas (${form.plataformas.length} selecionadas)`,
															`Choose other platforms (${form.plataformas.length} selected)`
														)}
													</summary>
													<div className="gvh-platform-picker">
														{consoleFamiliesToSelect.map((fam) => (
															<div key={fam.id} className="gvh-platform-group">
																<div className="gvh-platform-group-title" style={{ color: fam.color }}>
																	<ConsoleFamilyIcon family={fam.id} size={12} />
																	<span>{getFamilyLabel(fam.id)}</span>
																</div>
																<div className="gvh-chip-group">
																	{fam.consoles.map((c) => (
																		<button
																			key={c}
																			type="button"
																			className={`gvh-chip ${form.plataformas.includes(c) ? "is-active" : ""}`}
																			onClick={() => togglePlatform(c)}
																		>
																			{c}
																		</button>
																	))}
																</div>
															</div>
														))}
													</div>
												</details>
											</div>

											<div className="gvh-field">
												<span>Status</span>
												<div className="gvh-chip-group">
													{GAME_STATUSES.map((st) => (
														<button
															key={st.value}
															type="button"
															className={`gvh-chip ${form.status === st.value ? "is-active" : ""}`}
															style={form.status === st.value ? { borderColor: st.color } : undefined}
															onClick={() => setForm((p) => ({ ...p, status: st.value }))}
														>
															<StatusIcon status={st.value} size={11} color={st.color} />
															{getStatusLabel(st.value)}
														</button>
													))}
												</div>
											</div>

											<div className="gvh-form-grid-3">
												<label className="gvh-field">
													<span>{L("Nota (0–10)", "Rating (0–10)")}</span>
													<input
														type="number"
														min={0}
														max={10}
														step={0.5}
														placeholder="—"
														value={form.nota ?? ""}
														onChange={(e) =>
															setForm((p) => ({
																...p,
																nota:
																	e.target.value === ""
																		? null
																		: Math.min(10, Math.max(0, Number(e.target.value))),
															}))
														}
													/>
												</label>
												<label className="gvh-field">
													<span>{L("Mídia", "Media")}</span>
													<select
														value={form.midiaJogo}
														onChange={(e) => setForm((p) => ({ ...p, midiaJogo: e.target.value }))}
													>
														<option value="">—</option>
														{MEDIA_FORMATS.map((mf) => (
															<option key={mf} value={mf}>
																{getMediaLabel(mf)}
															</option>
														))}
													</select>
												</label>
												<label className="gvh-field">
													<span>
														{L(
															`Valor pago (${currencySymbol})`,
															`Amount paid (${currencySymbol})`
														)}
													</span>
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
											</div>

											<div className="gvh-form-grid-2">
												<label className="gvh-field">
													<span>{L("Franquia", "Franchise")}</span>
													<input
														type="text"
														value={form.franquia}
														onChange={(e) => setForm((p) => ({ ...p, franquia: e.target.value }))}
													/>
												</label>
												<label className="gvh-field">
													<span>{L("Modo", "Mode")}</span>
													<select
														value={form.modo}
														onChange={(e) => setForm((p) => ({ ...p, modo: e.target.value }))}
													>
														<option value="">—</option>
														{GAME_MODES.map((m) => (
															<option key={m} value={m}>
																{getModeLabel(m)}
															</option>
														))}
													</select>
												</label>
											</div>

											<div className="gvh-field">
												<span>{L("Gêneros RAWG", "RAWG Genres")}</span>
												<div className="gvh-chip-group">
													{form.generos.map((g) => (
														<button
															key={g}
															type="button"
															className="gvh-chip is-active"
															onClick={() =>
																setForm((p) => ({
																	...p,
																	generos: p.generos.filter((x) => x !== g),
																}))
															}
														>
															{g} <XIcon size={10} />
														</button>
													))}
													{form.metacritic !== null && (
														<span className="gvh-metacritic">MC {form.metacritic}</span>
													)}
													{form.tempoEstimadoHoras !== null && form.tempoEstimadoHoras > 0 && (
														<span className="gvh-mini-tag">~{form.tempoEstimadoHoras}h RAWG</span>
													)}
												</div>
											</div>
										</div>
									</div>
								</div>
							)}
						</div>
					)}

					{mode === "manual" && (
						<div className="gvh-form-stack">
							<div className="gvh-form-grid-2">
								<label className="gvh-field">
									<span>{L("Título *", "Title *")}</span>
									<input
										type="text"
										placeholder={L("Nome do jogo", "Game title")}
										value={form.title}
										onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
									/>
								</label>
								<label className="gvh-field">
									<span>{L("Data de lançamento", "Release date")}</span>
									<input
										type="date"
										value={form.dataLancamento}
										onChange={(e) => setForm((p) => ({ ...p, dataLancamento: e.target.value }))}
									/>
								</label>
							</div>

							<div className="gvh-field">
								<span>{L("Plataformas", "Platforms")}</span>
								<div className="gvh-platform-picker">
									{consoleFamiliesToSelect.map((fam) => (
										<div key={fam.id} className="gvh-platform-group">
											<div className="gvh-platform-group-title" style={{ color: fam.color }}>
												<ConsoleFamilyIcon family={fam.id} size={12} />
												<span>{getFamilyLabel(fam.id)}</span>
											</div>
											<div className="gvh-chip-group">
												{fam.consoles.map((c) => (
													<button
														key={c}
														type="button"
														className={`gvh-chip ${form.plataformas.includes(c) ? "is-active" : ""}`}
														onClick={() => togglePlatform(c)}
													>
														{c}
													</button>
												))}
											</div>
										</div>
									))}
								</div>
							</div>

							<div className="gvh-field">
								<span>Status</span>
								<div className="gvh-chip-group">
									{GAME_STATUSES.map((st) => (
										<button
											key={st.value}
											type="button"
											className={`gvh-chip ${form.status === st.value ? "is-active" : ""}`}
											style={form.status === st.value ? { borderColor: st.color } : undefined}
											onClick={() => setForm((p) => ({ ...p, status: st.value }))}
										>
											<StatusIcon status={st.value} size={11} color={st.color} />
											{getStatusLabel(st.value)}
										</button>
									))}
								</div>
							</div>

							<div className="gvh-form-grid-3">
								<label className="gvh-field">
									<span>{L("Franquia", "Franchise")}</span>
									<input
										type="text"
										value={form.franquia}
										onChange={(e) => setForm((p) => ({ ...p, franquia: e.target.value }))}
									/>
								</label>
								<label className="gvh-field">
									<span>{L("Desenvolvedora", "Developer")}</span>
									<input
										type="text"
										value={devText}
										onChange={(e) => setDevText(e.target.value)}
									/>
								</label>
								<label className="gvh-field">
									<span>{L("Publicadora", "Publisher")}</span>
									<input
										type="text"
										value={pubText}
										onChange={(e) => setPubText(e.target.value)}
									/>
								</label>
							</div>

							<div className="gvh-form-grid-3">
								<label className="gvh-field">
									<span>{L("Nota (0–10)", "Rating (0–10)")}</span>
									<input
										type="number"
										min={0}
										max={10}
										step={0.5}
										value={form.nota ?? ""}
										onChange={(e) =>
											setForm((p) => ({
												...p,
												nota:
													e.target.value === ""
														? null
														: Math.min(10, Math.max(0, Number(e.target.value))),
											}))
										}
									/>
								</label>
								<label className="gvh-field">
									<span>{L("Horas jogadas", "Hours played")}</span>
									<input
										type="number"
										min={0}
										step={0.5}
										value={form.tempoJogadoHoras}
										onChange={(e) =>
											setForm((p) => ({ ...p, tempoJogadoHoras: Number(e.target.value) || 0 }))
										}
									/>
								</label>
								<label className="gvh-field">
									<span>{L("Mídia", "Media")}</span>
									<select
										value={form.midiaJogo}
										onChange={(e) => setForm((p) => ({ ...p, midiaJogo: e.target.value }))}
									>
										<option value="">—</option>
										{MEDIA_FORMATS.map((mf) => (
											<option key={mf} value={mf}>
												{getMediaLabel(mf)}
											</option>
										))}
									</select>
								</label>
							</div>

							<label className="gvh-field">
								<span>{L("Observações", "Notes")}</span>
								<textarea
									rows={3}
									value={form.observacoes}
									onChange={(e) => setForm((p) => ({ ...p, observacoes: e.target.value }))}
								/>
							</label>
						</div>
					)}
				</div>

				<div className="gvh-modal-footer">
					<span className="gvh-muted-note">
						{selectedCoverUrl ? (
							<>
								<StarIcon size={12} />{" "}
								{L(
									"A capa escolhida será salva localmente em",
									"The chosen cover will be saved locally to"
								)}{" "}
								<code>{settings.coversFolder}/</code>
							</>
						) : (
							L(
								"Você poderá adicionar/trocar a capa pelo SteamGridDB a qualquer momento.",
								"You can add or change the cover via SteamGridDB at any time."
							)
						)}
					</span>
					<div className="gvh-modal-footer-right">
						<button type="button" className="gvh-secondary-btn" onClick={onClose}>
							{t("common.cancel")}
						</button>
						<button
							type="button"
							className="gvh-add-btn"
							disabled={saving || (mode === "api" && !selectedRawg) || !form.title.trim()}
							onClick={() => void handleSubmit()}
						>
							<span>
								{saving
									? L("Criando nota...", "Creating note...")
									: L("Salvar no Vault", "Save to Vault")}
							</span>
						</button>
					</div>
				</div>
			</div>
		</div>
	);
};

