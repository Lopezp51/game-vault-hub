import React, { useMemo, useRef } from "react";
import type { FilterState, GameRecord, GameVaultSettings } from "../../types/game";
import type { CollectionStats } from "../../data/filterAndSort";
import { buildShowcaseData } from "../../data/showcase";
import {
	LIVE_SERVICE_VALUE,
	getFamilyDef,
	getPlaytimeTier,
	getRatingColor,
	getStatusDef,
	isLiveServiceGame,
} from "../../data/consoles";
import {
	ChevronLeftIcon,
	ChevronRightIcon,
	ClockIcon,
	ConsoleFamilyIcon,
	HeartIcon,
	InfinityIcon,
	StarIcon,
	TrophyIcon,
} from "../icons/ConsoleIcons";

interface ShowcaseViewProps {
	games: GameRecord[];
	stats: CollectionStats;
	settings: GameVaultSettings;
	activeScopeLabel: string | null;
	onOpenDetail: (game: GameRecord, initialTab?: "geral" | "midia") => void;
	onJumpToLibrary: (patch?: Partial<FilterState>) => void;
}

function formatShortIsoPt(iso: string): string {
	const m = iso.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
	if (!m) return iso;
	const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
	if (Number.isNaN(d.getTime())) return iso;
	return d.toLocaleDateString("pt-BR", {
		day: "2-digit",
		month: "short",
		year: "numeric",
		timeZone: "UTC",
	});
}

interface ShelfCardProps {
	game: GameRecord;
	settings: GameVaultSettings;
	contextPill?: { text: string; color?: string };
	rank?: number;
	onOpen: (game: GameRecord) => void;
}

const ShelfCard: React.FC<ShelfCardProps> = ({ game, settings, contextPill, rank, onOpen }) => {
	const primaryFamily = getFamilyDef(game.consoleFamilies[0] ?? "unassigned");
	const statusDef = getStatusDef(game.status);
	const ratingColor = getRatingColor(game.nota);
	const showFavBadge = settings.showFavoriteBadge !== false;
	const showPlatBadge = settings.showPlatinumBadge !== false;
	const showLiveBadge = settings.showLiveServiceBadge !== false;
	const isLiveService = isLiveServiceGame(game);
	const statusIsLiveService =
		game.status.trim().toLowerCase() === LIVE_SERVICE_VALUE.toLowerCase();
	const showStandaloneLivePill =
		showLiveBadge &&
		isLiveService &&
		(rank !== undefined || !(settings.showStatusBadge && statusIsLiveService));
	const allowHighlight = settings.highlightFavoritePlatinum !== false;
	const highlightClass = allowHighlight
		? [game.favorito ? "is-favorite" : "", game.platinado ? "is-platinum" : ""]
				.filter(Boolean)
				.join(" ")
		: "";

	return (
		<div
			className={`gvh-card gvh-shelf-card ${highlightClass}`}
			onClick={() => onOpen(game)}
			role="button"
			tabIndex={0}
			style={{ "--gvh-card-family-color": primaryFamily.color } as React.CSSProperties}
		>
			<div className="gvh-card-poster">
				{game.coverUrl ? (
					<img src={game.coverUrl} alt={game.title} loading="lazy" />
				) : (
					<div
						className="gvh-cover-fallback"
						style={{ "--gvh-fallback-color": primaryFamily.color } as React.CSSProperties}
					>
						<ConsoleFamilyIcon family={primaryFamily.id} size={34} className="gvh-fallback-icon" />
						<div className="gvh-fallback-title">
							<span>{game.title}</span>
							{game.releaseYear && <small>{game.releaseYear}</small>}
						</div>
					</div>
				)}

				<div className="gvh-card-top-badges">
					<div className="gvh-card-top-left">
						{rank !== undefined ? (
							<span className="gvh-rank-badge">#{rank}</span>
						) : settings.showStatusBadge && game.status ? (
							<span
								className="gvh-card-status"
								style={{ "--gvh-status-color": statusDef.color } as React.CSSProperties}
							>
								{statusIsLiveService ? (
									<InfinityIcon size={11} className="gvh-icon-live" />
								) : (
									<span className="gvh-dot" style={{ backgroundColor: statusDef.color }} />
								)}
								{statusDef.label}
							</span>
						) : null}

						{((showPlatBadge && game.platinado) ||
							(showFavBadge && game.favorito) ||
							showStandaloneLivePill) && (
							<div className="gvh-card-flags-row">
								{showPlatBadge && game.platinado && (
									<span className="gvh-card-flag-pill is-plat" title="Platinado">
										<TrophyIcon size={10} />
									</span>
								)}
								{showFavBadge && game.favorito && (
									<span className="gvh-card-flag-pill is-fav" title="Favorito">
										<HeartIcon size={10} />
									</span>
								)}
								{showStandaloneLivePill && (
									<span className="gvh-card-flag-pill is-live" title="Live Service / Contínuo">
										<InfinityIcon size={10} />
									</span>
								)}
							</div>
						)}
					</div>

					{settings.showRatingBadge && game.nota !== null && (
						<span className="gvh-card-rating" style={{ color: ratingColor }}>
							<StarIcon size={11} />
							<span>{game.nota}</span>
						</span>
					)}
				</div>

				<div className="gvh-card-bottom">
					{settings.showPlatformBadge && game.plataformas.length > 0 && (
						<div className="gvh-card-platforms">
							<span className="gvh-card-plat-pill">{game.plataformas[0]}</span>
							{game.plataformas.length > 1 && (
								<span className="gvh-card-plat-pill">+{game.plataformas.length - 1}</span>
							)}
						</div>
					)}
					<div className="gvh-card-title" title={game.title}>
						{game.title}
					</div>
					<div className="gvh-shelf-card-meta">
						{contextPill ? (
							<span
								className="gvh-shelf-context"
								style={contextPill.color ? { color: contextPill.color } : undefined}
							>
								{contextPill.text}
							</span>
						) : (
							<span>{game.releaseYear ?? "Sem ano"}</span>
						)}
					</div>
				</div>
			</div>
		</div>
	);
};

interface ShelfRowProps {
	title: string;
	subtitle?: string;
	games: GameRecord[];
	onSeeAll: () => void;
	renderCard: (game: GameRecord, index: number) => React.ReactNode;
}

const ShelfRow: React.FC<ShelfRowProps> = ({ title, subtitle, games, onSeeAll, renderCard }) => {
	const trackRef = useRef<HTMLDivElement>(null);

	if (games.length === 0) return null;

	const scrollTrack = (direction: -1 | 1) => {
		const el = trackRef.current;
		if (!el) return;
		const delta = Math.max(360, Math.round(el.clientWidth * 0.78));
		el.scrollBy({ left: direction * delta, behavior: "smooth" });
	};

	return (
		<section className="gvh-shelf">
			<div className="gvh-shelf-header">
				<div className="gvh-shelf-title-wrap">
					<h3>{title}</h3>
					{subtitle && <span className="gvh-shelf-sub">{subtitle}</span>}
				</div>
				<div className="gvh-shelf-controls">
					<button
						type="button"
						className="gvh-shelf-nav-btn"
						onClick={() => scrollTrack(-1)}
						aria-label={`Rolar ${title} para esquerda`}
					>
						<ChevronLeftIcon size={15} />
					</button>
					<button
						type="button"
						className="gvh-shelf-nav-btn"
						onClick={() => scrollTrack(1)}
						aria-label={`Rolar ${title} para direita`}
					>
						<ChevronRightIcon size={15} />
					</button>
					<button type="button" className="gvh-link-btn" onClick={onSeeAll}>
						Ver todos →
					</button>
				</div>
			</div>

			<div className="gvh-shelf-track" ref={trackRef}>
				{games.map((g, i) => renderCard(g, i))}
			</div>
		</section>
	);
};

export const ShowcaseView: React.FC<ShowcaseViewProps> = ({
	games,
	stats,
	settings,
	activeScopeLabel,
	onOpenDetail,
	onJumpToLibrary,
}) => {
	const showcase = useMemo(() => buildShowcaseData(games, 18), [games]);

	if (games.length === 0) {
		return (
			<div className="gvh-empty-state">
				<h3>Nenhum jogo neste filtro para montar a Vitrine</h3>
				<p>Limpe os filtros ou troque de console para visualizar os destaques da sua coleção.</p>
				<button type="button" className="gvh-secondary-btn" onClick={() => onJumpToLibrary({})}>
					Ir para a Biblioteca
				</button>
			</div>
		);
	}

	const spot = showcase.spotlight;
	const spotFamily = spot ? getFamilyDef(spot.consoleFamilies[0] ?? "unassigned") : null;
	const spotStatus = spot ? getStatusDef(spot.status) : null;
	const spotPlaytime = spot ? getPlaytimeTier(spot.tempoJogadoHoras) : null;
	const spotRatingColor = spot ? getRatingColor(spot.nota) : "#6b7280";
	const spotIsPlaying =
		spot && ["jogando", "rejogando"].includes(spot.status.toLowerCase());

	return (
		<div className="gvh-showcase">
			{/* Top Hero Spotlight + Quick Collection Tiles */}
			{spot && spotFamily && spotStatus && spotPlaytime && (
				<section
					className="gvh-spotlight"
					style={{ "--gvh-fallback-color": spotFamily.color } as React.CSSProperties}
				>
					{spot.heroUrl ? (
						<img src={spot.heroUrl} alt="" className="gvh-spotlight-bg is-hero" />
					) : spot.coverUrl ? (
						<img src={spot.coverUrl} alt="" className="gvh-spotlight-bg is-blur" />
					) : (
						<div className="gvh-detail-hero-gradient" />
					)}
					<div className="gvh-spotlight-scrim" />

					<div className="gvh-spotlight-inner">
						<div className="gvh-spotlight-left" onClick={() => onOpenDetail(spot, "geral")}>
							<div className="gvh-spotlight-poster">
								{spot.coverUrl ? (
									<img src={spot.coverUrl} alt={spot.title} />
								) : (
									<div className="gvh-studio-poster-empty">
										<ConsoleFamilyIcon family={spotFamily.id} size={36} />
									</div>
								)}
							</div>

							<div className="gvh-spotlight-info">
								<div className="gvh-spotlight-eyebrow">
									<span
										className="gvh-dot"
										style={{ backgroundColor: spotIsPlaying ? "#4ade80" : "var(--gvh-accent)" }}
									/>
									<span>
										{spotIsPlaying ? "Jogando Agora" : "Destaque da Coleção"}
										{activeScopeLabel ? ` · ${activeScopeLabel}` : ""}
									</span>
								</div>

								<h2 className="gvh-spotlight-title">{spot.title}</h2>

								<div className="gvh-spotlight-meta">
									{spot.plataformas.length > 0 && (
										<span className="gvh-card-plat-pill">{spot.plataformas.join(" · ")}</span>
									)}
									{spot.releaseYear && <span>{spot.releaseYear}</span>}
									{spot.dev.length > 0 && <span>• {spot.dev[0]}</span>}
									{spot.tempoJogadoHoras > 0 && (
										<span style={{ color: spotPlaytime.color, fontWeight: 700 }}>
											• <ClockIcon size={12} /> {spot.tempoJogadoHoras}h
										</span>
									)}
									{spot.nota !== null && (
										<span style={{ color: spotRatingColor, fontWeight: 800 }}>
											• ★ {spot.nota}/10
										</span>
									)}
								</div>

								{spot.observacoes ? (
									<p className="gvh-spotlight-obs">{spot.observacoes}</p>
								) : spot.ultimaSessao ? (
									<p className="gvh-spotlight-obs">
										Última sessão registrada em {formatShortIsoPt(spot.ultimaSessao)}.
									</p>
								) : null}

								<div className="gvh-spotlight-actions" onClick={(e) => e.stopPropagation()}>
									<button
										type="button"
										className="gvh-add-btn"
										onClick={() => onOpenDetail(spot, "geral")}
									>
										Abrir ficha do jogo
									</button>
									<button
										type="button"
										className="gvh-secondary-btn gvh-top-glass-btn"
										onClick={() => onJumpToLibrary()}
									>
										Ver biblioteca completa ({stats.totalGames})
									</button>
								</div>
							</div>
						</div>

						{/* Right 2x2 Quick Overview Tiles */}
						<div className="gvh-spotlight-tiles">
							<button
								type="button"
								className="gvh-spot-tile"
								onClick={() => onJumpToLibrary()}
							>
								<span>Coleção</span>
								<strong>{stats.totalGames}</strong>
								<small>{activeScopeLabel ?? "Total de jogos"}</small>
							</button>
							<button
								type="button"
								className="gvh-spot-tile"
								onClick={() => onJumpToLibrary({ statuses: ["Finalizado"] })}
							>
								<span>Finalizados</span>
								<strong style={{ color: "#60a5fa" }}>{stats.finishedCount}</strong>
								<small>Zerados</small>
							</button>
							<button
								type="button"
								className="gvh-spot-tile"
								onClick={() => onJumpToLibrary({ sort: "hours-desc" })}
							>
								<span>Horas Jogadas</span>
								<strong style={{ color: "#4ade80" }}>
									{stats.totalHours.toLocaleString("pt-BR")}h
								</strong>
								<small>Acumulado</small>
							</button>
							<button
								type="button"
								className="gvh-spot-tile"
								onClick={() => onJumpToLibrary({ onlyPlatinum: true })}
							>
								<span>Platinas</span>
								<strong style={{ color: "#facc15" }}>{stats.platinumCount}</strong>
								<small>🏆 {stats.favoritesCount} favoritos</small>
							</button>
						</div>
					</div>
				</section>
			)}

			{/* Shelf 1: Playing Now */}
			<ShelfRow
				title="Jogando Agora"
				subtitle={`${showcase.playingNow.length} em andamento`}
				games={showcase.playingNow}
				onSeeAll={() => onJumpToLibrary({ statuses: ["Jogando", "Rejogando"] })}
				renderCard={(g) => (
					<ShelfCard
						key={g.filePath}
						game={g}
						settings={settings}
						contextPill={
							g.tempoJogadoHoras > 0
								? {
										text: `${g.tempoJogadoHoras}h jogadas`,
										color: getPlaytimeTier(g.tempoJogadoHoras).color,
									}
								: { text: g.status }
						}
						onOpen={(game) => onOpenDetail(game, "geral")}
					/>
				)}
			/>

			{/* Shelf 2: Recently Played (ultima_sessao) */}
			<ShelfRow
				title="Jogados Recentemente"
				subtitle="Por última sessão"
				games={showcase.recentlyPlayed}
				onSeeAll={() => onJumpToLibrary({ sort: "last-session-desc" })}
				renderCard={(g) => (
					<ShelfCard
						key={g.filePath}
						game={g}
						settings={settings}
						contextPill={{ text: `Sessão: ${formatShortIsoPt(g.ultimaSessao)}` }}
						onOpen={(game) => onOpenDetail(game, "geral")}
					/>
				)}
			/>

			{/* Shelf 3: Most Played (tempo_jogado_horas) */}
			<ShelfRow
				title="Mais Jogados"
				subtitle="Top horas acumuladas"
				games={showcase.mostPlayed}
				onSeeAll={() => onJumpToLibrary({ sort: "hours-desc" })}
				renderCard={(g, i) => (
					<ShelfCard
						key={g.filePath}
						game={g}
						settings={settings}
						rank={i + 1}
						contextPill={{
							text: `${g.tempoJogadoHoras}h jogadas`,
							color: getPlaytimeTier(g.tempoJogadoHoras).color,
						}}
						onOpen={(game) => onOpenDetail(game, "geral")}
					/>
				)}
			/>

			{/* Shelf 4: Recently Finished (data_fim) */}
			<ShelfRow
				title="Últimos Zerados"
				subtitle="Por data de término"
				games={showcase.recentlyFinished}
				onSeeAll={() => onJumpToLibrary({ statuses: ["Finalizado"], sort: "rating-desc" })}
				renderCard={(g) => (
					<ShelfCard
						key={g.filePath}
						game={g}
						settings={settings}
						contextPill={{ text: `Zerado: ${formatShortIsoPt(g.dataFim)}`, color: "#4ade80" }}
						onOpen={(game) => onOpenDetail(game, "geral")}
					/>
				)}
			/>

			{/* Shelf 5: Hall of Fame (Platinas & Favoritos) */}
			<ShelfRow
				title="Platinas & Favoritos"
				subtitle={`${showcase.hallOfFame.length} destaques`}
				games={showcase.hallOfFame}
				onSeeAll={() => onJumpToLibrary({ onlyFavorites: true, sort: "rating-desc" })}
				renderCard={(g) => (
					<ShelfCard
						key={g.filePath}
						game={g}
						settings={settings}
						contextPill={
							g.platinado && g.favorito
								? { text: "🏆 Platina · ❤️ Favorito", color: "#fde047" }
								: g.platinado
									? { text: "🏆 Platinado", color: "#fde047" }
									: { text: "❤️ Favorito", color: "#fda4af" }
						}
						onOpen={(game) => onOpenDetail(game, "geral")}
					/>
				)}
			/>
		</div>
	);
};

