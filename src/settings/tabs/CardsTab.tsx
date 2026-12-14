import React, { useMemo, useState } from "react";
import type { GameRecord, GameVaultSettings, GridSizingMode } from "../../types/game";
import { DEFAULT_SETTINGS } from "../../types/game";
import {
	CARD_RADIUS_MAX,
	CARD_RADIUS_MIN,
	CARD_WIDTH_MAX,
	CARD_WIDTH_MIN,
	GRID_COLUMNS_MAX,
	GRID_COLUMNS_MIN,
	GRID_GAP_MAX,
	GRID_GAP_MIN,
	MEDIA_CATEGORIES,
	SAMPLE_PREVIEW_GAME,
	cardSizeFromWidth,
	computeGridPreviewMetrics,
	hasMultipleMediaCategories,
} from "../../data/settingsHelpers";
import { isLiveServiceGame } from "../../data/consoles";
import { useI18n } from "../../i18n/react";
import { GameCard } from "../../ui/components/GameCard";
import {
	ColumnsIcon,
	GamepadIcon,
	GridIcon,
	HorizontalCardsIcon,
	PaletteIcon,
	RotateCcwIcon,
	ShuffleIcon,
	SparklesIcon,
	TagIcon,
} from "../../ui/icons/ConsoleIcons";
import {
	SegmentedControl,
	SettingsAccordion,
	SettingsRow,
	SliderControl,
	ToggleSwitch,
} from "../components/SettingsPrimitives";

interface CardsTabProps {
	settings: GameVaultSettings;
	games: GameRecord[];
	onUpdate: (patch: Partial<GameVaultSettings>, immediate?: boolean) => void;
}

export const CardsTab: React.FC<CardsTabProps> = ({ settings, games, onUpdate }) => {
	const { L } = useI18n();
	const [previewMode, setPreviewMode] = useState<"grid" | "horizontal">("grid");
	const [sampleIndex, setSampleIndex] = useState(0);

	const widthPresets = [
		{ label: L("Compacto", "Compact"), px: 145 },
		{ label: L("Médio", "Medium"), px: 180 },
		{ label: L("Grande", "Large"), px: 225 },
	];

	// Prioritize real vault games with cover + favorite + platinum + rating + hours so every badge toggle is immediately visible!
	const previewPool = useMemo(() => {
		if (games.length === 0) return [SAMPLE_PREVIEW_GAME];
		const scoreGame = (g: GameRecord): number =>
			(g.coverUrl ? 10 : 0) +
			(g.favorito ? 4 : 0) +
			(g.platinado ? 4 : 0) +
			(isLiveServiceGame(g) ? 3 : 0) +
			(g.nota !== null ? 3 : 0) +
			(g.tempoJogadoHoras > 0 ? 2 : 0) +
			(g.status ? 2 : 0) +
			(g.plataformas.length > 0 ? 1 : 0);

		return [...games]
			.sort((a, b) => scoreGame(b) - scoreGame(a))
			.slice(0, 40);
	}, [games]);

	const activePreviewGame = previewPool[sampleIndex % previewPool.length] ?? SAMPLE_PREVIEW_GAME;
	const isRealGame = games.length > 0;

	const gridMetrics = useMemo(
		() => computeGridPreviewMetrics(settings, 1200),
		[settings.gridSizingMode, settings.cardWidthPx, settings.gridColumns, settings.gridGapPx]
	);

	const handleCycleSample = () => {
		if (previewPool.length <= 1) return;
		setSampleIndex((prev) => (prev + 1) % previewPool.length);
	};

	const handleResetGrid = () => {
		onUpdate(
			{
				gridSizingMode: DEFAULT_SETTINGS.gridSizingMode,
				cardWidthPx: DEFAULT_SETTINGS.cardWidthPx,
				cardSize: DEFAULT_SETTINGS.cardSize,
				gridColumns: DEFAULT_SETTINGS.gridColumns,
				gridGapPx: DEFAULT_SETTINGS.gridGapPx,
			},
			true
		);
	};

	const handleResetAppearance = () => {
		onUpdate(
			{
				cardBorderRadius: DEFAULT_SETTINGS.cardBorderRadius,
				showStatusBadge: DEFAULT_SETTINGS.showStatusBadge,
				showRatingBadge: DEFAULT_SETTINGS.showRatingBadge,
				showPlatformBadge: DEFAULT_SETTINGS.showPlatformBadge,
				showHoursBadge: DEFAULT_SETTINGS.showHoursBadge,
				showFavoriteBadge: DEFAULT_SETTINGS.showFavoriteBadge,
				showPlatinumBadge: DEFAULT_SETTINGS.showPlatinumBadge,
				showLiveServiceBadge: DEFAULT_SETTINGS.showLiveServiceBadge,
				highlightFavoritePlatinum: DEFAULT_SETTINGS.highlightFavoritePlatinum,
			},
			true
		);
	};

	const activeBadgesCount = [
		settings.showStatusBadge,
		settings.showRatingBadge,
		settings.showPlatformBadge,
		settings.showHoursBadge,
		settings.showFavoriteBadge,
		settings.showPlatinumBadge,
		settings.showLiveServiceBadge,
	].filter(Boolean).length;

	return (
		<div className="gvh-st-stack">
			{/* Future-ready media sub-tabs: auto-appears only when >1 media category exists */}
			{hasMultipleMediaCategories() && (
				<div className="gvh-st-media-subtabs">
					{MEDIA_CATEGORIES.map((cat) => (
						<button key={cat.id} type="button" className="gvh-st-media-pill is-active">
							<GamepadIcon size={14} />
							<span>{cat.id === "games" ? L("Jogos", "Games") : cat.pluralLabel}</span>
						</button>
					))}
				</div>
			)}

			<div className="gvh-st-cards-split">
				{/* Left Column: Sticky Live Preview Card (Lorebase style) */}
				<div className="gvh-st-preview-panel">
					<div className="gvh-st-preview-top">
						<div className="gvh-st-preview-title-wrap">
							<span className="gvh-st-preview-heading">
								{L("Preview ao vivo", "Live preview")}
							</span>
							<span className="gvh-st-preview-source" title={activePreviewGame.title}>
								{isRealGame
									? activePreviewGame.title
									: L("Jogo demonstrativo", "Sample game")}
							</span>
						</div>
						{previewPool.length > 1 && (
							<button
								type="button"
								className="gvh-st-mini-icon-btn"
								title={L(
									"Trocar jogo de exemplo do seu cofre",
									"Switch sample game from your vault"
								)}
								onClick={handleCycleSample}
							>
								<ShuffleIcon size={13} />
								<span>{L("Trocar", "Shuffle")}</span>
							</button>
						)}
					</div>

					<SegmentedControl<"grid" | "horizontal">
						fullWidth
						compact
						value={previewMode}
						onChange={setPreviewMode}
						options={[
							{ value: "grid", label: L("Pôster 2:3", "2:3 Poster"), icon: <GridIcon size={13} /> },
							{
								value: "horizontal",
								label: L("Horizontal", "Horizontal"),
								icon: <HorizontalCardsIcon size={13} />,
							},
						]}
					/>

					<div
						className={`gvh-st-preview-stage ${previewMode === "horizontal" ? "is-horizontal" : "is-portrait"}`}
						style={
							{
								"--gvh-accent": settings.accentColor || DEFAULT_SETTINGS.accentColor,
								"--gvh-card-radius": `${settings.cardBorderRadius}px`,
							} as React.CSSProperties
						}
					>
						<div className="gvh-st-preview-card-shell">
							<GameCard
								game={activePreviewGame}
								viewMode={previewMode}
								settings={settings}
								onOpenDetail={() => undefined}
								onOpenNote={() => undefined}
								isPreview
							/>
						</div>
					</div>

					<div className="gvh-st-preview-footer">
						<span className="gvh-st-preview-hint">
							{isRealGame
								? L("Usando um card real da sua coleção", "Using a real card from your collection")
								: L(
										"Adicione jogos para visualizar suas capas reais",
										"Add games to preview your real covers"
									)}
						</span>
						<button
							type="button"
							className="gvh-st-ghost-btn"
							onClick={handleResetAppearance}
						>
							<RotateCcwIcon size={13} />
							<span>{L("Resetar card", "Reset card")}</span>
						</button>
					</div>
				</div>

				{/* Right Column: Collapsible Accordions (Size & Grid, Badges, Appearance) */}
				<div className="gvh-st-accordions-col">
					<SettingsAccordion
						icon={<GridIcon size={16} />}
						title={L("Tamanho e grid", "Size & grid")}
						subtitle={
							settings.gridSizingMode === "columns"
								? L(
										`${settings.gridColumns} colunas fixas · ${settings.gridGapPx}px de espaço`,
										`${settings.gridColumns} fixed columns · ${settings.gridGapPx}px gap`
									)
								: L(
										`${settings.cardWidthPx}px por card · ${settings.gridGapPx}px de espaço`,
										`${settings.cardWidthPx}px per card · ${settings.gridGapPx}px gap`
									)
						}
						defaultOpen
					>
						<SegmentedControl<GridSizingMode>
							fullWidth
							value={settings.gridSizingMode}
							onChange={(mode) => onUpdate({ gridSizingMode: mode }, true)}
							options={[
								{
									value: "width",
									label: L("Largura do card", "Card width"),
									icon: <GridIcon size={14} />,
								},
								{
									value: "columns",
									label: L("Colunas fixas", "Fixed columns"),
									icon: <ColumnsIcon size={14} />,
								},
							]}
						/>

						{settings.gridSizingMode === "width" ? (
							<>
								<SliderControl
									label={L("Largura mínima do card", "Minimum card width")}
									value={settings.cardWidthPx}
									min={CARD_WIDTH_MIN}
									max={CARD_WIDTH_MAX}
									step={5}
									unit=" px"
									onChange={(px) =>
										onUpdate(
											{
												cardWidthPx: px,
												cardSize: cardSizeFromWidth(px),
											},
											false
										)
									}
								/>
								<div className="gvh-st-preset-chips">
									{widthPresets.map((p) => (
										<button
											key={p.px}
											type="button"
											className={`gvh-st-preset-chip ${settings.cardWidthPx === p.px ? "is-active" : ""}`}
											onClick={() =>
												onUpdate(
													{
														cardWidthPx: p.px,
														cardSize: cardSizeFromWidth(p.px),
													},
													true
												)
											}
										>
											{p.label} ({p.px}px)
										</button>
									))}
								</div>
							</>
						) : (
							<SliderControl
								label={L("Colunas por linha", "Columns per row")}
								value={settings.gridColumns}
								min={GRID_COLUMNS_MIN}
								max={GRID_COLUMNS_MAX}
								step={1}
								onChange={(cols) => onUpdate({ gridColumns: cols }, false)}
							/>
						)}

						{/* Live Lorebase-inspired Mini-Wireframe Box */}
						<div className="gvh-st-wireframe-box">
							<div
								className="gvh-st-wireframe-grid"
								style={{
									gridTemplateColumns: `repeat(${gridMetrics.columns}, minmax(0, 1fr))`,
									gap: `${Math.max(4, Math.round(gridMetrics.gap / 2.2))}px`,
								}}
							>
								{Array.from({ length: gridMetrics.columns }).map((_, i) => (
									<div
										key={i}
										className="gvh-st-wireframe-card"
										style={{
											borderRadius: `${Math.max(3, Math.round(settings.cardBorderRadius / 2.5))}px`,
										}}
									>
										<span className="gvh-st-wireframe-bar" />
									</div>
								))}
							</div>
							<div className="gvh-st-wireframe-meta">
								<strong>
									{gridMetrics.columns}{" "}
									{gridMetrics.columns === 1
										? L("coluna", "column")
										: L("colunas", "columns")}{" "}
									· ~{gridMetrics.cardWidth} × {gridMetrics.cardHeight} px
								</strong>
								<span>
									{L(
										"Simulação em janela de 1200 px. Em painéis menores ou mobile, o grid se adapta automaticamente.",
										"Simulated at 1200 px viewport. On smaller panes or mobile, the grid adapts automatically."
									)}
								</span>
							</div>
						</div>

						<SliderControl
							label={L("Espaçamento entre cards (gap)", "Card spacing (gap)")}
							value={settings.gridGapPx}
							min={GRID_GAP_MIN}
							max={GRID_GAP_MAX}
							step={2}
							unit=" px"
							onChange={(gap) => onUpdate({ gridGapPx: gap }, false)}
						/>

						<div className="gvh-st-inline-footer">
							<button
								type="button"
								className="gvh-st-ghost-btn"
								onClick={handleResetGrid}
							>
								<RotateCcwIcon size={13} />
								<span>{L("Resetar grid", "Reset grid")}</span>
							</button>
						</div>
					</SettingsAccordion>

					<SettingsAccordion
						icon={<TagIcon size={15} />}
						title={L("Badges visíveis", "Visible badges")}
						badge={L(`${activeBadgesCount}/7 ativos`, `${activeBadgesCount}/7 active`)}
						defaultOpen
					>
						<SettingsRow
							title={L("Badge de Status", "Status badge")}
							description={L(
								"Exibe a pílula colorida de progresso (Jogando, Finalizado, Backlog...).",
								"Displays the colored progress pill (Playing, Completed, Backlog...)."
							)}
							control={
								<ToggleSwitch
									checked={settings.showStatusBadge}
									ariaLabel={L("Exibir badge de Status", "Show Status badge")}
									onChange={(val) => onUpdate({ showStatusBadge: val }, true)}
								/>
							}
						/>
						<div className="gvh-st-divider" />
						<SettingsRow
							title={L("Badge de Nota", "Rating badge")}
							description={L(
								"Mostra a estrela com sua nota 0–10 no canto superior direito.",
								"Shows the star with your 0–10 rating in the top-right corner."
							)}
							control={
								<ToggleSwitch
									checked={settings.showRatingBadge}
									ariaLabel={L("Exibir badge de Nota", "Show Rating badge")}
									onChange={(val) => onUpdate({ showRatingBadge: val }, true)}
								/>
							}
						/>
						<div className="gvh-st-divider" />
						<SettingsRow
							title={L("Badges de Plataforma", "Platform badges")}
							description={L(
								"Exibe os consoles/plataformas do jogo acima do título.",
								"Displays the game's consoles/platforms above the title."
							)}
							control={
								<ToggleSwitch
									checked={settings.showPlatformBadge}
									ariaLabel={L("Exibir badge de Plataforma", "Show Platform badges")}
									onChange={(val) => onUpdate({ showPlatformBadge: val }, true)}
								/>
							}
						/>
						<div className="gvh-st-divider" />
						<SettingsRow
							title={L("Horas jogadas", "Hours played")}
							description={L(
								"Exibe o relógio e tempo total jogado no rodapé do card.",
								"Displays the clock icon and total playtime in the card footer."
							)}
							control={
								<ToggleSwitch
									checked={settings.showHoursBadge}
									ariaLabel={L("Exibir Horas jogadas", "Show Hours played")}
									onChange={(val) => onUpdate({ showHoursBadge: val }, true)}
								/>
							}
						/>
						<div className="gvh-st-divider" />
						<SettingsRow
							title={L("Badge de Favorito", "Favorite badge")}
							description={L(
								"Mostra o selo de coração nos jogos marcados como favorito.",
								"Shows the heart badge on games marked as favorite."
							)}
							control={
								<ToggleSwitch
									checked={settings.showFavoriteBadge}
									ariaLabel={L("Exibir badge de Favorito", "Show Favorite badge")}
									onChange={(val) => onUpdate({ showFavoriteBadge: val }, true)}
								/>
							}
						/>
						<div className="gvh-st-divider" />
						<SettingsRow
							title={L("Badge de Platina / 100%", "Platinum / 100% badge")}
							description={L(
								"Mostra a medalha azul animada (estilo Steam Replay) nos jogos platinados.",
								"Shows the animated blue medal (Steam Replay style) on platinumed games."
							)}
							control={
								<ToggleSwitch
									checked={settings.showPlatinumBadge}
									ariaLabel={L("Exibir badge de Platina", "Show Platinum badge")}
									onChange={(val) => onUpdate({ showPlatinumBadge: val }, true)}
								/>
							}
						/>
						<div className="gvh-st-divider" />
						<SettingsRow
							title={L("Badge de Live Service", "Live Service badge")}
							description={L(
								"Exibe o selo discreto (♾️) em jogos marcados como Live Service no status ou modo.",
								"Shows a subtle badge (♾️) on games marked as Live Service in status or mode."
							)}
							control={
								<ToggleSwitch
									checked={settings.showLiveServiceBadge}
									ariaLabel={L("Exibir badge de Live Service", "Show Live Service badge")}
									onChange={(val) => onUpdate({ showLiveServiceBadge: val }, true)}
								/>
							}
						/>
					</SettingsAccordion>

					<SettingsAccordion
						icon={<PaletteIcon size={15} />}
						title={L("Aparência do card", "Card appearance")}
						subtitle={L(
							`Cantos ${settings.cardBorderRadius}px`,
							`Corners ${settings.cardBorderRadius}px`
						)}
					>
						<SliderControl
							label={L("Arredondamento dos cantos", "Corner radius")}
							value={settings.cardBorderRadius}
							min={CARD_RADIUS_MIN}
							max={CARD_RADIUS_MAX}
							step={1}
							unit=" px"
							onChange={(radius) => onUpdate({ cardBorderRadius: radius }, false)}
						/>

						<div className="gvh-st-divider" />

						<SettingsRow
							icon={<SparklesIcon size={15} />}
							title={L(
								"Destaque visual em Favoritos e Platinas",
								"Visual highlight for Favorites & Platinums"
							)}
							description={L(
								"Aplica borda luminosa, faixa superior colorida e brilho metálico suave no hover.",
								"Applies a glowing border, colored top stripe, and subtle metallic sheen on hover."
							)}
							control={
								<ToggleSwitch
									checked={settings.highlightFavoritePlatinum}
									ariaLabel={L(
										"Destaque visual em Favoritos e Platinas",
										"Visual highlight for Favorites & Platinums"
									)}
									onChange={(val) =>
										onUpdate({ highlightFavoritePlatinum: val }, true)
									}
								/>
							}
						/>
					</SettingsAccordion>
				</div>
			</div>
		</div>
	);
};
