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

const WIDTH_PRESETS = [
	{ label: "Compacto", px: 145 },
	{ label: "Médio", px: 180 },
	{ label: "Grande", px: 225 },
];

export const CardsTab: React.FC<CardsTabProps> = ({ settings, games, onUpdate }) => {
	const [previewMode, setPreviewMode] = useState<"grid" | "horizontal">("grid");
	const [sampleIndex, setSampleIndex] = useState(0);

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
							<span>{cat.pluralLabel}</span>
						</button>
					))}
				</div>
			)}

			<div className="gvh-st-cards-split">
				{/* Left Column: Sticky Live Preview Card (Lorebase style) */}
				<div className="gvh-st-preview-panel">
					<div className="gvh-st-preview-top">
						<div className="gvh-st-preview-title-wrap">
							<span className="gvh-st-preview-heading">Preview ao vivo</span>
							<span className="gvh-st-preview-source" title={activePreviewGame.title}>
								{isRealGame ? activePreviewGame.title : "Jogo demonstrativo"}
							</span>
						</div>
						{previewPool.length > 1 && (
							<button
								type="button"
								className="gvh-st-mini-icon-btn"
								title="Trocar jogo de exemplo do seu cofre"
								onClick={handleCycleSample}
							>
								<ShuffleIcon size={13} />
								<span>Trocar</span>
							</button>
						)}
					</div>

					<SegmentedControl<"grid" | "horizontal">
						fullWidth
						compact
						value={previewMode}
						onChange={setPreviewMode}
						options={[
							{ value: "grid", label: "Pôster 2:3", icon: <GridIcon size={13} /> },
							{
								value: "horizontal",
								label: "Horizontal",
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
								? "Usando um card real da sua coleção"
								: "Adicione jogos para visualizar suas capas reais"}
						</span>
						<button
							type="button"
							className="gvh-st-ghost-btn"
							onClick={handleResetAppearance}
						>
							<RotateCcwIcon size={13} />
							<span>Resetar card</span>
						</button>
					</div>
				</div>

				{/* Right Column: Collapsible Accordions (Size & Grid, Badges, Appearance) */}
				<div className="gvh-st-accordions-col">
					<SettingsAccordion
						icon={<GridIcon size={16} />}
						title="Tamanho e grid"
						subtitle={
							settings.gridSizingMode === "columns"
								? `${settings.gridColumns} colunas fixas · ${settings.gridGapPx}px de espaço`
								: `${settings.cardWidthPx}px por card · ${settings.gridGapPx}px de espaço`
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
									label: "Largura do card",
									icon: <GridIcon size={14} />,
								},
								{
									value: "columns",
									label: "Colunas fixas",
									icon: <ColumnsIcon size={14} />,
								},
							]}
						/>

						{settings.gridSizingMode === "width" ? (
							<>
								<SliderControl
									label="Largura mínima do card"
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
									{WIDTH_PRESETS.map((p) => (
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
								label="Colunas por linha"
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
									{gridMetrics.columns === 1 ? "coluna" : "colunas"} · ~
									{gridMetrics.cardWidth} × {gridMetrics.cardHeight} px
								</strong>
								<span>
									Simulação em janela de 1200 px. Em painéis menores ou mobile, o
									grid se adapta automaticamente.
								</span>
							</div>
						</div>

						<SliderControl
							label="Espaçamento entre cards (gap)"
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
								<span>Resetar grid</span>
							</button>
						</div>
					</SettingsAccordion>

					<SettingsAccordion
						icon={<TagIcon size={15} />}
						title="Badges visíveis"
						badge={`${activeBadgesCount}/7 ativos`}
						defaultOpen
					>
						<SettingsRow
							title="Badge de Status"
							description="Exibe a pílula colorida de progresso (Jogando, Finalizado, Backlog...)."
							control={
								<ToggleSwitch
									checked={settings.showStatusBadge}
									ariaLabel="Exibir badge de Status"
									onChange={(val) => onUpdate({ showStatusBadge: val }, true)}
								/>
							}
						/>
						<div className="gvh-st-divider" />
						<SettingsRow
							title="Badge de Nota"
							description="Mostra a estrela com sua nota 0–10 no canto superior direito."
							control={
								<ToggleSwitch
									checked={settings.showRatingBadge}
									ariaLabel="Exibir badge de Nota"
									onChange={(val) => onUpdate({ showRatingBadge: val }, true)}
								/>
							}
						/>
						<div className="gvh-st-divider" />
						<SettingsRow
							title="Badges de Plataforma"
							description="Exibe os consoles/plataformas do jogo acima do título."
							control={
								<ToggleSwitch
									checked={settings.showPlatformBadge}
									ariaLabel="Exibir badge de Plataforma"
									onChange={(val) => onUpdate({ showPlatformBadge: val }, true)}
								/>
							}
						/>
						<div className="gvh-st-divider" />
						<SettingsRow
							title="Horas jogadas"
							description="Exibe o relógio e tempo total jogado no rodapé do card."
							control={
								<ToggleSwitch
									checked={settings.showHoursBadge}
									ariaLabel="Exibir Horas jogadas"
									onChange={(val) => onUpdate({ showHoursBadge: val }, true)}
								/>
							}
						/>
						<div className="gvh-st-divider" />
						<SettingsRow
							title="Badge de Favorito"
							description="Mostra o selo de coração nos jogos marcados como favorito."
							control={
								<ToggleSwitch
									checked={settings.showFavoriteBadge}
									ariaLabel="Exibir badge de Favorito"
									onChange={(val) => onUpdate({ showFavoriteBadge: val }, true)}
								/>
							}
						/>
						<div className="gvh-st-divider" />
						<SettingsRow
							title="Badge de Platina / 100%"
							description="Mostra a medalha azul animada (estilo Steam Replay) nos jogos platinados."
							control={
								<ToggleSwitch
									checked={settings.showPlatinumBadge}
									ariaLabel="Exibir badge de Platina"
									onChange={(val) => onUpdate({ showPlatinumBadge: val }, true)}
								/>
							}
						/>
						<div className="gvh-st-divider" />
						<SettingsRow
							title="Badge de Live Service"
							description="Exibe o selo discreto (♾️) em jogos marcados como Live Service no status ou modo."
							control={
								<ToggleSwitch
									checked={settings.showLiveServiceBadge}
									ariaLabel="Exibir badge de Live Service"
									onChange={(val) => onUpdate({ showLiveServiceBadge: val }, true)}
								/>
							}
						/>
					</SettingsAccordion>

					<SettingsAccordion
						icon={<PaletteIcon size={15} />}
						title="Aparência do card"
						subtitle={`Cantos ${settings.cardBorderRadius}px`}
					>
						<SliderControl
							label="Arredondamento dos cantos"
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
							title="Destaque visual em Favoritos e Platinas"
							description="Aplica borda luminosa, faixa superior colorida e brilho metálico suave no hover."
							control={
								<ToggleSwitch
									checked={settings.highlightFavoritePlatinum}
									ariaLabel="Destaque visual em Favoritos e Platinas"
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
