import React, { useEffect, useRef, useState } from "react";
import type { GameRecord, GameVaultSettings, ViewMode } from "../../types/game";
import { GamepadIcon, PlusIcon } from "../icons/ConsoleIcons";
import { GameCard } from "./GameCard";
import { useI18n } from "../../i18n/react";

interface GameGridProps {
	games: GameRecord[];
	totalAll: number;
	viewMode: ViewMode;
	settings: GameVaultSettings;
	onOpenDetail: (game: GameRecord, initialTab?: "geral" | "midia") => void;
	onOpenNote: (game: GameRecord) => void;
	onResetFilters: () => void;
	onOpenAddModal: () => void;
}

const BATCH_SIZE = 60;

export const GameGrid: React.FC<GameGridProps> = React.memo(({
	games,
	totalAll,
	viewMode,
	settings,
	onOpenDetail,
	onOpenNote,
	onResetFilters,
	onOpenAddModal,
}) => {
	const { isPt, L } = useI18n();
	const [visibleCount, setVisibleCount] = useState(BATCH_SIZE);
	const sentinelRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		setVisibleCount(BATCH_SIZE);
	}, [games, viewMode]);

	useEffect(() => {
		if (visibleCount >= games.length) return;
		const el = sentinelRef.current;
		if (!el) return;

		const observer = new IntersectionObserver(
			(entries) => {
				if (entries.some((e) => e.isIntersecting)) {
					setVisibleCount((prev) => Math.min(prev + BATCH_SIZE, games.length));
				}
			},
			{ rootMargin: "400px" }
		);
		observer.observe(el);
		return () => observer.disconnect();
	}, [visibleCount, games.length]);

	if (totalAll === 0) {
		return (
			<div className="gvh-empty-state">
				<div className="gvh-empty-icon">
					<GamepadIcon size={44} />
				</div>
				<h3>{L("Sua coleção está pronta para começar", "Your collection is ready to begin")}</h3>
				<p>
					{isPt ? (
						<>
							Nenhum jogo encontrado na pasta <code>{settings.gamesFolder}</code> (ou com{" "}
							<code>type: jogo</code>). Adicione seu primeiro jogo usando RAWG + SteamGridDB ou
							cadastro manual!
						</>
					) : (
						<>
							No games found in folder <code>{settings.gamesFolder}</code> (or with{" "}
							<code>type: jogo</code>). Add your first game using RAWG + SteamGridDB or manual
							entry!
						</>
					)}
				</p>
				<button type="button" className="gvh-add-btn" onClick={onOpenAddModal}>
					<PlusIcon size={16} />
					<span>{L("Adicionar primeiro jogo", "Add first game")}</span>
				</button>
			</div>
		);
	}

	if (games.length === 0) {
		return (
			<div className="gvh-empty-state">
				<div className="gvh-empty-icon">
					<GamepadIcon size={40} />
				</div>
				<h3>{L("Nenhum jogo corresponde aos filtros atuais", "No games match the current filters")}</h3>
				<p>
					{L(
						"Tente remover alguns filtros ou limpar a busca para ver mais jogos da coleção.",
						"Try removing some filters or clearing your search to see more games in your collection."
					)}
				</p>
				<button type="button" className="gvh-secondary-btn" onClick={onResetFilters}>
					{L("Limpar todos os filtros", "Clear all filters")}
				</button>
			</div>
		);
	}

	const slice = games.slice(0, visibleCount);
	const gridModeClass =
		settings.gridSizingMode === "columns" ? "is-mode-columns" : "is-mode-width";
	const containerClass =
		viewMode === "grid"
			? `gvh-grid gvh-grid-${settings.cardSize} ${gridModeClass}`
			: viewMode === "horizontal"
				? "gvh-hgrid"
				: "gvh-list";

	const gridStyle: React.CSSProperties | undefined =
		viewMode === "grid"
			? ({
					"--gvh-card-width": `${settings.cardWidthPx}px`,
					"--gvh-grid-cols": String(settings.gridColumns),
					"--gvh-grid-gap": `${settings.gridGapPx}px`,
				} as React.CSSProperties)
			: viewMode === "horizontal"
				? ({
						"--gvh-grid-gap": `${settings.gridGapPx}px`,
					} as React.CSSProperties)
				: undefined;

	return (
		<div className="gvh-grid-wrapper">
			{viewMode === "list" && (
				<div className="gvh-list-header">
					<span></span>
					<span>{L("Jogo", "Game")}</span>
					<span>{L("Plataforma", "Platform")}</span>
					<span>{L("Ano", "Year")}</span>
					<span>{L("Status", "Status")}</span>
					<span>{L("Horas", "Hours")}</span>
					<span>{L("Nota", "Rating")}</span>
					<span>{L("Ações", "Actions")}</span>
				</div>
			)}

			<div className={containerClass} style={gridStyle}>
				{slice.map((game) => (
					<GameCard
						key={game.filePath}
						game={game}
						viewMode={viewMode}
						settings={settings}
						onOpenDetail={onOpenDetail}
						onOpenNote={onOpenNote}
					/>
				))}
			</div>

			{visibleCount < games.length && (
				<div ref={sentinelRef} className="gvh-load-more">
					<button
						type="button"
						className="gvh-secondary-btn"
						onClick={() => setVisibleCount((prev) => Math.min(prev + BATCH_SIZE, games.length))}
					>
						{L(
							`Carregar mais (${games.length - visibleCount} restantes)`,
							`Load more (${games.length - visibleCount} remaining)`
						)}
					</button>
				</div>
			)}
		</div>
	);
});

