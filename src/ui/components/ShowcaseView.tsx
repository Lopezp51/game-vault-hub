import React, { useEffect, useMemo, useState } from "react";
import type {
	CuratedListRecord,
	FilterState,
	GameRecord,
	GameVaultSettings,
} from "../../types/game";
import type { CollectionStats } from "../../data/filterAndSort";
import { buildShowcaseData } from "../../data/showcase";
import { computeCuratedListStats, resolveCuratedListEntries } from "../../data/curatedLists";
import {
	getFamilyDef,
	getMetacriticColor,
	getPlaytimeTier,
	getRatingColor,
	getStatusDef,
} from "../../data/consoles";
import {
	ChevronLeftIcon,
	ChevronRightIcon,
	ClockIcon,
	ConsoleFamilyIcon,
	CrownIcon,
	HeartIcon,
	ImageIcon,
	ShuffleIcon,
	SparklesIcon,
	StarIcon,
	StatusIcon,
	TrophyIcon,
} from "../icons/ConsoleIcons";
import { PlatinumRibbon, ribbonStaggerFromKey } from "./PlatinumRibbon";
import { useI18n } from "../../i18n/react";

interface ShowcaseViewProps {
	games: GameRecord[];
	allGames: GameRecord[];
	lists: CuratedListRecord[];
	stats: CollectionStats;
	settings: GameVaultSettings;
	activeScopeLabel: string | null;
	onOpenDetail: (game: GameRecord, initialTab?: "geral" | "midia") => void;
	onJumpToLibrary: (patch?: Partial<FilterState>) => void;
	onOpenList: (filePath: string) => void;
	onOpenListsTab: () => void;
}

function formatRankTone(rank: number): string {
	if (rank === 1) return "is-gold";
	if (rank === 2) return "is-silver";
	if (rank === 3) return "is-bronze";
	return "";
}

interface MissingCoverCtaProps {
	onClick: (e: React.MouseEvent) => void;
	compact?: boolean;
}

const MissingCoverCta: React.FC<MissingCoverCtaProps> = ({ onClick, compact = false }) => {
	const { L } = useI18n();
	return (
		<button
			type="button"
			className={`gvh-missing-cover-cta ${compact ? "is-compact" : ""}`}
			title={L("Buscar e adicionar capa pelo SteamGridDB", "Search and add cover from SteamGridDB")}
			onClick={(e) => {
				e.stopPropagation();
				onClick(e);
			}}
		>
			<ImageIcon size={compact ? 11 : 12} />
			<span>{compact ? L("Capa", "Cover") : L("Adicionar capa", "Add cover")}</span>
		</button>
	);
};

interface CapsuleCardProps {
	game: GameRecord;
	onOpenDetail: (game: GameRecord, tab?: "geral" | "midia") => void;
}

/** Steam / PS5 style 16:9 widescreen capsule for Jogando Agora */
const PlayingCapsuleCard: React.FC<CapsuleCardProps> = ({ game, onOpenDetail }) => {
	const { L, formatHours, formatIsoDate, getStatusLabel } = useI18n();
	const primaryFamily = getFamilyDef(game.consoleFamilies[0] ?? "unassigned");
	const statusDef = getStatusDef(game.status);
	const playtime = getPlaytimeTier(game.tempoJogadoHoras);
	const ratingColor = getRatingColor(game.nota);
	const hasHero = Boolean(game.heroUrl);
	const hasCover = Boolean(game.coverUrl);
	const isNoArt = !hasHero && !hasCover;

	return (
		<article
			className={`gvh-capsule-card ${hasHero ? "has-hero" : hasCover ? "has-cover-only" : "is-editorial-fallback"}`}
			style={{ "--gvh-card-family-color": primaryFamily.color } as React.CSSProperties}
			onClick={() => onOpenDetail(game, "geral")}
			role="button"
			tabIndex={0}
			onKeyDown={(e) => {
				if (e.key === "Enter" || e.key === " ") {
					e.preventDefault();
					onOpenDetail(game, "geral");
				}
			}}
		>
			{/* Backdrop Layer */}
			{hasHero ? (
				<img src={game.heroUrl!} alt="" className="gvh-capsule-bg is-hero" loading="lazy" />
			) : hasCover ? (
				<img src={game.coverUrl!} alt="" className="gvh-capsule-bg is-blur" loading="lazy" />
			) : (
				<div className="gvh-capsule-editorial-bg">
					<ConsoleFamilyIcon family={primaryFamily.id} size={76} className="gvh-editorial-watermark" />
				</div>
			)}
			<div className="gvh-capsule-scrim" />

			{/* Top Row: Status + Rating / Quick Cover CTA */}
			<div className="gvh-capsule-top">
				<span
					className="gvh-card-status"
					style={{ "--gvh-status-color": statusDef.color } as React.CSSProperties}
				>
					<StatusIcon status={game.status} size={11} color={statusDef.color} />
					{getStatusLabel(game.status)}
				</span>

				<div className="gvh-capsule-top-right">
					{isNoArt && <MissingCoverCta onClick={() => onOpenDetail(game, "midia")} />}
					{game.nota !== null && (
						<span className="gvh-card-rating" style={{ color: ratingColor }}>
							<StarIcon size={11} />
							<span>{game.nota}</span>
						</span>
					)}
				</div>
			</div>

			{/* Main Content: Poster-assisted when no hero, sleek bottom overlay when hero exists */}
			{hasHero ? (
				<div className="gvh-capsule-bottom">
					<div className="gvh-capsule-meta-row">
						{game.plataformas.length > 0 && (
							<span className="gvh-card-plat-pill">{game.plataformas[0]}</span>
						)}
						{game.tempoJogadoHoras > 0 && (
							<span className="gvh-capsule-hours" style={{ color: playtime.color }}>
								<ClockIcon size={11} /> {formatHours(game.tempoJogadoHoras)}
							</span>
						)}
						{game.steamPlaytime2WeeksHours !== null && game.steamPlaytime2WeeksHours > 0 && (
							<span
								className="gvh-14d-pill"
								title={L("Tempo jogado na Steam nos últimos 14 dias", "Steam playtime in the last 14 days")}
							>
								14d: {formatHours(game.steamPlaytime2WeeksHours)}
							</span>
						)}
						{game.ultimaSessao && (
							<span className="gvh-capsule-date">• {formatIsoDate(game.ultimaSessao)}</span>
						)}
					</div>
					<h4 className="gvh-capsule-title" title={game.title}>
						{game.title}
					</h4>
				</div>
			) : (
				<div className="gvh-capsule-split">
					{hasCover && (
						<div className="gvh-capsule-mini-poster">
							<img src={game.coverUrl!} alt={game.title} loading="lazy" />
						</div>
					)}
					<div className="gvh-capsule-split-info">
						<h4 className="gvh-capsule-title" title={game.title}>
							{game.title}
						</h4>
						<div className="gvh-capsule-meta-row">
							{game.plataformas.length > 0 && (
								<span className="gvh-card-plat-pill">{game.plataformas[0]}</span>
							)}
							{game.releaseYear && <span className="gvh-capsule-date">{game.releaseYear}</span>}
						</div>
						<div className="gvh-capsule-stats-line">
							{game.tempoJogadoHoras > 0 ? (
								<span className="gvh-capsule-hours" style={{ color: playtime.color }}>
									<ClockIcon size={11} /> {formatHours(game.tempoJogadoHoras)}{" "}
									{L("jogadas", "played")}
								</span>
							) : (
								<span className="gvh-capsule-date">{L("Recém iniciado", "Just started")}</span>
							)}
							{game.steamPlaytime2WeeksHours !== null && game.steamPlaytime2WeeksHours > 0 && (
								<span
									className="gvh-14d-pill"
									title={L("Tempo jogado na Steam nos últimos 14 dias", "Steam playtime in the last 14 days")}
								>
									14d: {formatHours(game.steamPlaytime2WeeksHours)}
								</span>
							)}
							{game.ultimaSessao && (
								<span className="gvh-capsule-date">
									{L("Sessão", "Session")} {formatIsoDate(game.ultimaSessao)}
								</span>
							)}
						</div>
					</div>
				</div>
			)}
		</article>
	);
};

interface BentoRankCardProps {
	game: GameRecord;
	rank: number;
	isLead?: boolean;
	onOpenDetail: (game: GameRecord, tab?: "geral" | "midia") => void;
}

/** Asymmetric Bento Podium card for Top 5 Most Played */
const BentoRankCard: React.FC<BentoRankCardProps> = ({
	game,
	rank,
	isLead = false,
	onOpenDetail,
}) => {
	const { t, formatHours, getStatusLabel } = useI18n();
	const primaryFamily = getFamilyDef(game.consoleFamilies[0] ?? "unassigned");
	const playtime = getPlaytimeTier(game.tempoJogadoHoras);
	const ratingColor = getRatingColor(game.nota);
	const hasHero = Boolean(game.heroUrl);
	const hasCover = Boolean(game.coverUrl);
	const isNoArt = !hasHero && !hasCover;
	const rankTone = formatRankTone(rank);

	return (
		<article
			className={`gvh-bento-card ${isLead ? "is-lead" : "is-sub"} ${isNoArt ? "is-editorial-fallback" : ""}`}
			style={{ "--gvh-card-family-color": primaryFamily.color } as React.CSSProperties}
			onClick={() => onOpenDetail(game, "geral")}
			role="button"
			tabIndex={0}
			onKeyDown={(e) => {
				if (e.key === "Enter" || e.key === " ") {
					e.preventDefault();
					onOpenDetail(game, "geral");
				}
			}}
		>
			{hasHero ? (
				<img src={game.heroUrl!} alt="" className="gvh-bento-bg is-hero" loading="lazy" />
			) : hasCover ? (
				<img src={game.coverUrl!} alt="" className="gvh-bento-bg is-blur" loading="lazy" />
			) : (
				<div className="gvh-capsule-editorial-bg">
					<ConsoleFamilyIcon
						family={primaryFamily.id}
						size={isLead ? 108 : 68}
						className="gvh-editorial-watermark"
					/>
				</div>
			)}
			<div className="gvh-bento-scrim" />

			<div className="gvh-bento-top-row">
				<span className={`gvh-podium-rank ${rankTone}`}>
					{rank === 1 && <CrownIcon size={12} />}
					#{rank}
				</span>

				<div className="gvh-capsule-top-right">
					{isNoArt && <MissingCoverCta onClick={() => onOpenDetail(game, "midia")} compact={!isLead} />}
					{game.platinado && (
						<span className="gvh-card-flag-pill is-plat" title={t("common.platinumed")}>
							<PlatinumRibbon
								size={15}
								animated
								stagger={ribbonStaggerFromKey(game.filePath)}
							/>
						</span>
					)}
					{game.favorito && (
						<span className="gvh-card-flag-pill is-fav" title={t("common.favorite")}>
							<HeartIcon size={10} />
						</span>
					)}
					{game.nota !== null && (
						<span className="gvh-card-rating" style={{ color: ratingColor }}>
							<StarIcon size={11} />
							<span>{game.nota}</span>
						</span>
					)}
				</div>
			</div>

			<div className="gvh-bento-body">
				{!hasHero && hasCover && (
					<div className={`gvh-bento-poster ${isLead ? "is-lead" : ""}`}>
						<img src={game.coverUrl!} alt={game.title} loading="lazy" />
					</div>
				)}
				<div className="gvh-bento-info">
					<div className="gvh-bento-hours-wrap">
						<strong className="gvh-bento-hours" style={{ color: playtime.color }}>
							{formatHours(game.tempoJogadoHoras)}
						</strong>
					</div>
					<h4 className="gvh-bento-title" title={game.title}>
						{game.title}
					</h4>
					<div className="gvh-bento-meta">
						{game.plataformas.length > 0 && (
							<span className="gvh-card-plat-pill">{game.plataformas[0]}</span>
						)}
						{isLead && game.status && (
							<span className="gvh-bento-status-inline">
								<StatusIcon status={game.status} size={11} color={getStatusDef(game.status).color} />
								{getStatusLabel(game.status)}
							</span>
						)}
						{game.releaseYear && <span>{game.releaseYear}</span>}
					</div>
				</div>
			</div>
		</article>
	);
};

interface HallCardProps {
	game: GameRecord;
	settings: GameVaultSettings;
	onOpenDetail: (game: GameRecord, tab?: "geral" | "midia") => void;
}

/** Steam "Colecionador de jogos" wide header tile for Hall da Fama (no horizontal scroll) */
const HallOfFameCard: React.FC<HallCardProps> = ({ game, settings, onOpenDetail }) => {
	const { t, formatHours, getFamilyLabel } = useI18n();
	const primaryFamily = getFamilyDef(game.consoleFamilies[0] ?? "unassigned");
	const ratingColor = getRatingColor(game.nota);
	const hasHero = Boolean(game.heroUrl);
	const hasCover = Boolean(game.coverUrl);
	const isNoArt = !hasHero && !hasCover;
	const allowHighlight = settings.highlightFavoritePlatinum !== false;
	const highlightClass = allowHighlight
		? [game.favorito ? "is-favorite" : "", game.platinado ? "is-platinum" : ""]
				.filter(Boolean)
				.join(" ")
		: "";

	return (
		<article
			className={`gvh-hall-tile ${hasHero ? "has-hero" : hasCover ? "has-cover-only" : "is-editorial-fallback"} ${highlightClass}`}
			onClick={() => onOpenDetail(game, "geral")}
			role="button"
			tabIndex={0}
			onKeyDown={(e) => {
				if (e.key === "Enter" || e.key === " ") {
					e.preventDefault();
					onOpenDetail(game, "geral");
				}
			}}
			style={{ "--gvh-card-family-color": primaryFamily.color } as React.CSSProperties}
		>
			{hasHero ? (
				<img src={game.heroUrl!} alt="" className="gvh-hall-bg is-hero" loading="lazy" />
			) : hasCover ? (
				<img src={game.coverUrl!} alt="" className="gvh-hall-bg is-blur" loading="lazy" />
			) : (
				<div className="gvh-capsule-editorial-bg">
					<ConsoleFamilyIcon family={primaryFamily.id} size={58} className="gvh-editorial-watermark" />
				</div>
			)}
			<div className="gvh-hall-scrim" />

			<div className="gvh-hall-tile-top">
				<div className="gvh-hall-seals">
					{game.platinado && (
						<span className="gvh-hall-seal is-plat" title={t("common.platinumed")}>
							<PlatinumRibbon
								size={16}
								animated
								stagger={ribbonStaggerFromKey(game.filePath)}
							/>
						</span>
					)}
					{game.favorito && (
						<span className="gvh-hall-seal is-fav" title={t("common.favorite")}>
							<HeartIcon size={10} />
						</span>
					)}
				</div>

				<div className="gvh-capsule-top-right">
					{isNoArt && <MissingCoverCta onClick={() => onOpenDetail(game, "midia")} compact />}
					{settings.showRatingBadge && game.nota !== null && (
						<span className="gvh-card-rating" style={{ color: ratingColor }}>
							<StarIcon size={10} />
							<span>{game.nota}</span>
						</span>
					)}
				</div>
			</div>

			{hasHero ? (
				<div className="gvh-hall-tile-bottom">
					<div className="gvh-hall-tile-title" title={game.title}>
						{game.title}
					</div>
					<div className="gvh-hall-meta">
						<span>{game.plataformas[0] ?? getFamilyLabel(primaryFamily.id, true)}</span>
						{game.tempoJogadoHoras > 0 && (
							<span style={{ color: getPlaytimeTier(game.tempoJogadoHoras).color }}>
								{formatHours(game.tempoJogadoHoras)}
							</span>
						)}
					</div>
				</div>
			) : (
				<div className="gvh-hall-tile-split">
					{hasCover && (
						<div className="gvh-hall-mini-poster">
							<img src={game.coverUrl!} alt={game.title} loading="lazy" />
						</div>
					)}
					<div className="gvh-hall-split-info">
						<div className="gvh-hall-tile-title" title={game.title}>
							{game.title}
						</div>
						<div className="gvh-hall-meta">
							<span>{game.plataformas[0] ?? getFamilyLabel(primaryFamily.id, true)}</span>
							{game.tempoJogadoHoras > 0 && (
								<span style={{ color: getPlaytimeTier(game.tempoJogadoHoras).color }}>
									{formatHours(game.tempoJogadoHoras)}
								</span>
							)}
						</div>
					</div>
				</div>
			)}
		</article>
	);
};

export const ShowcaseView: React.FC<ShowcaseViewProps> = ({
	games,
	stats,
	settings,
	activeScopeLabel,
	allGames,
	lists,
	onOpenDetail,
	onJumpToLibrary,
	onOpenList,
	onOpenListsTab,
}) => {
	const { t, L, formatHours, formatIsoDate, getStatusLabel } = useI18n();
	const showcase = useMemo(() => buildShowcaseData(games, 18), [games]);
	const [spotlightIndex, setSpotlightIndex] = useState(0);
	const [backlogIndex, setBacklogIndex] = useState(0);
	const [hallFilter, setHallFilter] = useState<"all" | "favorites" | "platinums">("all");
	const [hallExpanded, setHallExpanded] = useState(false);

	useEffect(() => {
		setSpotlightIndex(0);
		setBacklogIndex(0);
		setHallExpanded(false);
	}, [activeScopeLabel, games.length]);

	// Hall da Fama Steam-style collector grid datasets (kept above early return per React Rules of Hooks)
	const hallMetrics = useMemo(() => {
		let bothCount = 0;
		let perfectTenCount = 0;
		for (const g of games) {
			if (g.platinado && g.favorito) bothCount++;
			if (g.nota !== null && g.nota >= 10) perfectTenCount++;
		}
		return { bothCount, perfectTenCount };
	}, [games]);

	const hallGamesPool = useMemo(() => {
		const filtered = games.filter((g) => {
			if (hallFilter === "favorites") return g.favorito;
			if (hallFilter === "platinums") return g.platinado;
			return g.platinado || g.favorito;
		});
		return filtered.sort((a, b) => {
			if (hallFilter === "all") {
				const scoreA = (a.platinado ? 2 : 0) + (a.favorito ? 2 : 0);
				const scoreB = (b.platinado ? 2 : 0) + (b.favorito ? 2 : 0);
				if (scoreB !== scoreA) return scoreB - scoreA;
			}
			const ra = a.nota ?? -1;
			const rb = b.nota ?? -1;
			if (rb !== ra) return rb - ra;
			return b.tempoJogadoHoras - a.tempoJogadoHoras;
		});
	}, [games, hallFilter]);

	const showcaseLists = useMemo(() => {
		if (!lists || lists.length === 0) return [];
		return lists.slice(0, 4).map((list) => {
			const entries = resolveCuratedListEntries(list.items, allGames);
			return { list, stats: computeCuratedListStats(entries) };
		});
	}, [lists, allGames]);

	if (games.length === 0) {
		return (
			<div className="gvh-empty-state">
				<h3>
					{L(
						"Nenhum jogo neste filtro para montar a Vitrine",
						"No games in this filter to build the Showcase"
					)}
				</h3>
				<p>
					{L(
						"Limpe os filtros ou troque de console para visualizar os destaques da sua coleção.",
						"Clear filters or switch console to view highlights from your collection."
					)}
				</p>
				<button type="button" className="gvh-secondary-btn" onClick={() => onJumpToLibrary({})}>
					{L("Ir para a Biblioteca", "Go to Library")}
				</button>
			</div>
		);
	}

	const queue = showcase.spotlightQueue;
	const safeSpotIndex = queue.length > 0 ? spotlightIndex % queue.length : 0;
	const spot = queue[safeSpotIndex] ?? showcase.spotlight;
	const spotFamily = spot ? getFamilyDef(spot.consoleFamilies[0] ?? "unassigned") : null;
	const spotStatus = spot ? getStatusDef(spot.status) : null;
	const spotPlaytime = spot ? getPlaytimeTier(spot.tempoJogadoHoras) : null;
	const spotRatingColor = spot ? getRatingColor(spot.nota) : "#6b7280";
	const spotIsPlaying =
		spot && ["jogando", "rejogando"].includes(spot.status.trim().toLowerCase());

	const stepSpotlight = (delta: -1 | 1) => {
		if (queue.length <= 1) return;
		setSpotlightIndex((prev) => (prev + delta + queue.length) % queue.length);
	};

	// Deduplicate active Hero game from the Jogando Agora capsule grid right below
	const playingCapsules = spot
		? showcase.playingNow.filter((g) => g.filePath !== spot.filePath)
		: showcase.playingNow;

	// Most Played split: Top 5 Bento Podium + #6–#10 compact strip
	const topFive = showcase.mostPlayed.slice(0, 5);
	const topSixToTen = showcase.mostPlayed.slice(5, 10);

	// Dual editorial lists: compact, high-signal top 6
	const recentList = showcase.recentlyPlayed.slice(0, 6);
	const finishedList = showcase.recentlyFinished.slice(0, 6);

	// Backlog suggestion + shuffle
	const backlogPicks = showcase.backlogPicks;
	const safeBacklogIndex = backlogPicks.length > 0 ? backlogIndex % backlogPicks.length : 0;
	const backlogPick = backlogPicks[safeBacklogIndex] ?? null;
	const handleShuffleBacklog = () => {
		if (backlogPicks.length <= 1) return;
		let next = Math.floor(Math.random() * backlogPicks.length);
		if (next === safeBacklogIndex) {
			next = (safeBacklogIndex + 1) % backlogPicks.length;
		}
		setBacklogIndex(next);
	};

	const hallVisibleLimit = hallExpanded ? 24 : 12;
	const hallVisibleGames = hallGamesPool.slice(0, hallVisibleLimit);

	return (
		<div className="gvh-showcase">
			{/* 1. Interactive Hero Spotlight + Quick Collection Tiles */}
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
									<StatusIcon
										status={spot.status}
										size={12}
										color={spotIsPlaying ? "#4ade80" : spotStatus.color}
									/>
									<span>
										{spotIsPlaying
											? L("Jogando Agora", "Playing Now")
											: L("Destaque da Coleção", "Collection Spotlight")}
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
											• <ClockIcon size={12} /> {formatHours(spot.tempoJogadoHoras)}
										</span>
									)}
									{spot.steamPlaytime2WeeksHours !== null && spot.steamPlaytime2WeeksHours > 0 && (
										<span
											className="gvh-14d-pill"
											title={L("Horas nos últimos 14 dias na Steam", "Steam playtime in the last 14 days")}
										>
											🔥 14d: {formatHours(spot.steamPlaytime2WeeksHours)}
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
										{L(
											`Última sessão registrada em ${formatIsoDate(spot.ultimaSessao)}.`,
											`Last session recorded on ${formatIsoDate(spot.ultimaSessao)}.`
										)}
									</p>
								) : null}

								<div className="gvh-spotlight-actions" onClick={(e) => e.stopPropagation()}>
									<button
										type="button"
										className="gvh-add-btn"
										onClick={() => onOpenDetail(spot, "geral")}
									>
										{L("Abrir ficha do jogo", "Open game sheet")}
									</button>
									<button
										type="button"
										className="gvh-secondary-btn gvh-top-glass-btn"
										onClick={() => onJumpToLibrary()}
									>
										{L(
											`Ver biblioteca completa (${stats.totalGames})`,
											`View full library (${stats.totalGames})`
										)}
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
								<span>{L("Coleção", "Collection")}</span>
								<strong>{stats.totalGames}</strong>
								<small>{activeScopeLabel ?? L("Total de jogos", "Total games")}</small>
							</button>
							<button
								type="button"
								className="gvh-spot-tile"
								onClick={() => onJumpToLibrary({ statuses: ["Finalizado"] })}
							>
								<span>{L("Finalizados", "Completed")}</span>
								<strong style={{ color: "#60a5fa" }}>{stats.finishedCount}</strong>
								<small>{L("Zerados", "Beaten")}</small>
							</button>
							<button
								type="button"
								className="gvh-spot-tile"
								onClick={() => onJumpToLibrary({ sort: "hours-desc" })}
							>
								<span>{L("Horas Jogadas", "Hours Played")}</span>
								<strong style={{ color: "#4ade80" }}>
									{formatHours(stats.totalHours)}
								</strong>
								<small>{L("Acumulado", "Total")}</small>
							</button>
							<button
								type="button"
								className="gvh-spot-tile"
								onClick={() => onJumpToLibrary({ onlyPlatinum: true })}
							>
								<span>{L("Platinas", "Platinums")}</span>
								<strong style={{ color: "#38bdf8" }}>{stats.platinumCount}</strong>
								<small>
									❤️ {stats.favoritesCount} {L("favoritos", "favorites")}
								</small>
							</button>
						</div>
					</div>

					{/* Interactive Hero Switcher Strip (Steam / PS Store style) */}
					{queue.length > 1 && (
						<div className="gvh-spotlight-switcher">
							<div
								className="gvh-spot-tabs"
								role="tablist"
								aria-label={L("Alternar destaque", "Switch spotlight")}
							>
								{queue.map((item, idx) => {
									const isActive = idx === safeSpotIndex;
									const fam = getFamilyDef(item.consoleFamilies[0] ?? "unassigned");
									return (
										<button
											key={item.filePath}
											type="button"
											role="tab"
											aria-selected={isActive}
											className={`gvh-spot-tab ${isActive ? "is-active" : ""}`}
											onClick={() => setSpotlightIndex(idx)}
											title={item.title}
										>
											<span className="gvh-spot-tab-thumb">
												{item.coverUrl ? (
													<img src={item.coverUrl} alt="" />
												) : (
													<ConsoleFamilyIcon family={fam.id} size={12} />
												)}
											</span>
											<span className="gvh-spot-tab-label">{item.title}</span>
										</button>
									);
								})}
							</div>
							<div className="gvh-spot-nav">
								<button
									type="button"
									className="gvh-spot-arrow"
									onClick={() => stepSpotlight(-1)}
									aria-label={L("Destaque anterior", "Previous spotlight")}
								>
									<ChevronLeftIcon size={14} />
								</button>
								<button
									type="button"
									className="gvh-spot-arrow"
									onClick={() => stepSpotlight(1)}
									aria-label={L("Próximo destaque", "Next spotlight")}
								>
									<ChevronRightIcon size={14} />
								</button>
							</div>
						</div>
					)}
				</section>
			)}

			{/* 2. Jogando Agora — Steam/PS5 16:9 Widescreen Capsules (deduplicated from active Hero) */}
			{playingCapsules.length > 0 && (
				<section className="gvh-home-section">
					<div className="gvh-shelf-header">
						<div className="gvh-shelf-title-wrap">
							<span className="gvh-section-icon is-playing">
								<StatusIcon status="Jogando" size={14} color="#4ade80" />
							</span>
							<h3>{L("Jogando Agora", "Playing Now")}</h3>
							<span className="gvh-shelf-sub">
								{L(
									`${showcase.playingNow.length} em andamento`,
									`${showcase.playingNow.length} in progress`
								)}
							</span>
						</div>
						<button
							type="button"
							className="gvh-link-btn"
							onClick={() => onJumpToLibrary({ statuses: ["Jogando", "Rejogando"] })}
						>
							{L("Ver todos →", "View all →")}
						</button>
					</div>

					<div className="gvh-capsule-grid">
						{playingCapsules.slice(0, 6).map((game) => (
							<PlayingCapsuleCard
								key={game.filePath}
								game={game}
								onOpenDetail={onOpenDetail}
							/>
						))}
					</div>
				</section>
			)}

			{/* 3. Mais Jogados — Asymmetric Bento Grid / Top 5 Podium + #6-#10 Compact Strip */}
			{topFive.length > 0 && (
				<section className="gvh-home-section">
					<div className="gvh-shelf-header">
						<div className="gvh-shelf-title-wrap">
							<span className="gvh-section-icon is-gold">
								<CrownIcon size={15} />
							</span>
							<h3>{L("Mais Jogados", "Most Played")}</h3>
							<span className="gvh-shelf-sub">
								{L("Pódio de horas acumuladas", "Total playtime podium")}
							</span>
						</div>
						<button
							type="button"
							className="gvh-link-btn"
							onClick={() => onJumpToLibrary({ sort: "hours-desc" })}
						>
							{L("Ver ranking completo →", "View full ranking →")}
						</button>
					</div>

					<div className={`gvh-bento-top ${topFive.length === 1 ? "is-single" : ""}`}>
						<BentoRankCard
							game={topFive[0]}
							rank={1}
							isLead
							onOpenDetail={onOpenDetail}
						/>
						{topFive.length > 1 && (
							<div className="gvh-bento-subgrid">
								{topFive.slice(1).map((game, idx) => (
									<BentoRankCard
										key={game.filePath}
										game={game}
										rank={idx + 2}
										onOpenDetail={onOpenDetail}
									/>
								))}
							</div>
						)}
					</div>

					{topSixToTen.length > 0 && (
						<div className="gvh-bento-strip">
							{topSixToTen.map((game, idx) => {
								const rank = idx + 6;
								const fam = getFamilyDef(game.consoleFamilies[0] ?? "unassigned");
								const pt = getPlaytimeTier(game.tempoJogadoHoras);
								return (
									<div
										key={game.filePath}
										className="gvh-strip-item"
										style={{ "--gvh-card-family-color": fam.color } as React.CSSProperties}
										onClick={() => onOpenDetail(game, "geral")}
										role="button"
										tabIndex={0}
									>
										<span className="gvh-strip-rank">#{rank}</span>
										<div className="gvh-strip-thumb">
											{game.coverUrl ? (
												<img src={game.coverUrl} alt={game.title} loading="lazy" />
											) : (
												<ConsoleFamilyIcon family={fam.id} size={16} />
											)}
										</div>
										<div className="gvh-strip-info">
											<span className="gvh-strip-title" title={game.title}>
												{game.title}
											</span>
											<span className="gvh-strip-hours" style={{ color: pt.color }}>
												{formatHours(game.tempoJogadoHoras)}
											</span>
										</div>
										{!game.coverUrl && (
											<MissingCoverCta
												onClick={() => onOpenDetail(game, "midia")}
												compact
											/>
										)}
									</div>
								);
							})}
						</div>
					)}
				</section>
			)}

			{/* 4. Dual Editorial Panels: Jogados Recentemente (deduped) + Últimos Zerados (Timeline) */}
			{(recentList.length > 0 || finishedList.length > 0) && (
				<section className="gvh-dual-panels">
					{/* Left Panel: Recent Activity */}
					{recentList.length > 0 && (
						<div className="gvh-editorial-panel">
							<div className="gvh-shelf-header">
								<div className="gvh-shelf-title-wrap">
									<span className="gvh-section-icon">
										<ClockIcon size={14} />
									</span>
									<h3>{L("Jogados Recentemente", "Recently Played")}</h3>
									<span className="gvh-shelf-sub">{L("Sessões anteriores", "Recent sessions")}</span>
								</div>
								<button
									type="button"
									className="gvh-link-btn"
									onClick={() => onJumpToLibrary({ sort: "last-session-desc" })}
								>
									{L("Ver todos →", "View all →")}
								</button>
							</div>

							<div className="gvh-activity-list">
								{recentList.map((game) => {
									const fam = getFamilyDef(game.consoleFamilies[0] ?? "unassigned");
									const st = getStatusDef(game.status);
									const pt = getPlaytimeTier(game.tempoJogadoHoras);
									return (
										<div
											key={game.filePath}
											className="gvh-activity-row"
											style={{ "--gvh-card-family-color": fam.color } as React.CSSProperties}
											onClick={() => onOpenDetail(game, "geral")}
											role="button"
											tabIndex={0}
										>
											<div className="gvh-activity-thumb">
												{game.coverUrl ? (
													<img src={game.coverUrl} alt={game.title} loading="lazy" />
												) : (
													<ConsoleFamilyIcon family={fam.id} size={18} />
												)}
											</div>
											<div className="gvh-activity-main">
												<div className="gvh-activity-title" title={game.title}>
													{game.title}
												</div>
												<div className="gvh-activity-sub">
													{game.plataformas.length > 0 && (
														<span className="gvh-plat-badge">{game.plataformas[0]}</span>
													)}
													{game.status && (
														<span
															className="gvh-activity-status"
															style={{ color: st.color }}
														>
															<StatusIcon status={game.status} size={11} color={st.color} />
															{getStatusLabel(game.status)}
														</span>
													)}
												</div>
											</div>
											<div className="gvh-activity-right">
												{!game.coverUrl && (
													<MissingCoverCta
														onClick={() => onOpenDetail(game, "midia")}
														compact
													/>
												)}
												<span className="gvh-activity-date">
													{formatIsoDate(game.ultimaSessao)}
												</span>
												{game.tempoJogadoHoras > 0 && (
													<span className="gvh-activity-hours" style={{ color: pt.color }}>
														{formatHours(game.tempoJogadoHoras)}
													</span>
												)}
											</div>
										</div>
									);
								})}
							</div>
						</div>
					)}

					{/* Right Panel: Recently Finished Timeline */}
					{finishedList.length > 0 && (
						<div className="gvh-editorial-panel">
							<div className="gvh-shelf-header">
								<div className="gvh-shelf-title-wrap">
									<span className="gvh-section-icon is-finished">
										<StatusIcon status="Finalizado" size={14} color="#60a5fa" />
									</span>
									<h3>{L("Últimos Zerados", "Recently Completed")}</h3>
									<span className="gvh-shelf-sub">
										{L("Diário de conclusões", "Completion log")}
									</span>
								</div>
								<button
									type="button"
									className="gvh-link-btn"
									onClick={() =>
										onJumpToLibrary({ statuses: ["Finalizado"], sort: "rating-desc" })
									}
								>
									{L("Ver todos →", "View all →")}
								</button>
							</div>

							<div className="gvh-home-timeline-list">
								{finishedList.map((game) => {
									const fam = getFamilyDef(game.consoleFamilies[0] ?? "unassigned");
									const ratingColor = getRatingColor(game.nota);
									return (
										<div
											key={game.filePath}
											className="gvh-home-timeline-row"
											style={{ "--gvh-card-family-color": fam.color } as React.CSSProperties}
											onClick={() => onOpenDetail(game, "geral")}
											role="button"
											tabIndex={0}
										>
											<span className="gvh-home-timeline-node" aria-hidden="true" />
											<div className="gvh-activity-thumb">
												{game.coverUrl ? (
													<img src={game.coverUrl} alt={game.title} loading="lazy" />
												) : (
													<ConsoleFamilyIcon family={fam.id} size={18} />
												)}
											</div>
											<div className="gvh-activity-main">
												<div className="gvh-activity-title" title={game.title}>
													{game.title}
												</div>
												<div className="gvh-activity-sub">
													<span className="gvh-home-timeline-date">
														{formatIsoDate(game.dataFim)}
													</span>
													{game.plataformas.length > 0 && (
														<span className="gvh-plat-badge">{game.plataformas[0]}</span>
													)}
													{game.platinado && (
														<span
															className="gvh-home-timeline-flag is-plat"
															title={t("common.platinumed")}
														>
															<PlatinumRibbon
																size={15}
																animated
																stagger={ribbonStaggerFromKey(game.filePath)}
															/>
														</span>
													)}
													{game.favorito && (
														<span
															className="gvh-home-timeline-flag is-fav"
															title={t("common.favorite")}
														>
															<HeartIcon size={11} />
														</span>
													)}
												</div>
											</div>
											<div className="gvh-activity-right">
												{!game.coverUrl && (
													<MissingCoverCta
														onClick={() => onOpenDetail(game, "midia")}
														compact
													/>
												)}
												{game.nota !== null ? (
													<span className="gvh-home-timeline-rating" style={{ color: ratingColor }}>
														<StarIcon size={12} /> {game.nota}
													</span>
												) : (
													<span className="gvh-activity-date">{t("common.noRating")}</span>
												)}
											</div>
										</div>
									);
								})}
							</div>
						</div>
					)}
				</section>
			)}

			{/* 5. Discovery Row: Próximo do Backlog (with Shuffle) + Explorar por Gênero (Steam Tiles) */}
			{(backlogPick || showcase.topGenres.length > 0) && (
				<section className="gvh-discover-grid">
					{backlogPick && (
						<div className="gvh-discover-panel gvh-backlog-panel">
							<div className="gvh-shelf-header">
								<div className="gvh-shelf-title-wrap">
									<span className="gvh-section-icon is-backlog">
										<SparklesIcon size={14} />
									</span>
									<h3>{L("Próximo do Backlog", "Next from Backlog")}</h3>
									<span className="gvh-shelf-sub">
										{L(`${backlogPicks.length} na fila`, `${backlogPicks.length} in queue`)}
									</span>
								</div>
								<div className="gvh-shelf-controls">
									{backlogPicks.length > 1 && (
										<button
											type="button"
											className="gvh-quick-btn"
											onClick={handleShuffleBacklog}
											title={L("Sortear outro jogo do Backlog", "Pick another random game from Backlog")}
										>
											<ShuffleIcon size={12} /> {L("Sortear", "Shuffle")}
										</button>
									)}
									<button
										type="button"
										className="gvh-link-btn"
										onClick={() => onJumpToLibrary({ statuses: ["Backlog", "Rejogar"] })}
									>
										{L("Ver fila →", "View queue →")}
									</button>
								</div>
							</div>

							{(() => {
								const fam = getFamilyDef(backlogPick.consoleFamilies[0] ?? "unassigned");
								const st = getStatusDef(backlogPick.status);
								return (
									<div
										className="gvh-backlog-card"
										style={{ "--gvh-card-family-color": fam.color } as React.CSSProperties}
										onClick={() => onOpenDetail(backlogPick, "geral")}
										role="button"
										tabIndex={0}
									>
										{backlogPick.heroUrl ? (
											<img
												src={backlogPick.heroUrl}
												alt=""
												className="gvh-backlog-bg is-hero"
												loading="lazy"
											/>
										) : backlogPick.coverUrl ? (
											<img
												src={backlogPick.coverUrl}
												alt=""
												className="gvh-backlog-bg is-blur"
												loading="lazy"
											/>
										) : (
											<div className="gvh-capsule-editorial-bg" />
										)}
										<div className="gvh-backlog-scrim" />

										<div className="gvh-backlog-inner">
											<div className="gvh-backlog-poster">
												{backlogPick.coverUrl ? (
													<img src={backlogPick.coverUrl} alt={backlogPick.title} />
												) : (
													<div className="gvh-studio-poster-empty">
														<ConsoleFamilyIcon family={fam.id} size={28} />
													</div>
												)}
											</div>

											<div className="gvh-backlog-info">
												<span
													className="gvh-status-pill"
													style={{ "--gvh-status-color": st.color } as React.CSSProperties}
												>
													<StatusIcon status={backlogPick.status} size={11} color={st.color} />
													{getStatusLabel(backlogPick.status)}
												</span>
												<h4 className="gvh-backlog-title">{backlogPick.title}</h4>
												<div className="gvh-backlog-meta">
													{backlogPick.plataformas.length > 0 && (
														<span className="gvh-card-plat-pill">
															{backlogPick.plataformas[0]}
														</span>
													)}
													{backlogPick.releaseYear && <span>{backlogPick.releaseYear}</span>}
													{backlogPick.tempoEstimadoHoras && backlogPick.tempoEstimadoHoras > 0 && (
														<span>• ~{formatHours(backlogPick.tempoEstimadoHoras)}</span>
													)}
													{backlogPick.metacritic !== null && (
														<span
															className="gvh-backlog-meta-score"
															style={{ color: getMetacriticColor(backlogPick.metacritic) }}
														>
															• MC {backlogPick.metacritic}
														</span>
													)}
												</div>
												{backlogPick.generos.length > 0 && (
													<div className="gvh-backlog-genres">
														{backlogPick.generos.slice(0, 3).map((g) => (
															<span key={g} className="gvh-mini-tag">
																{g}
															</span>
														))}
													</div>
												)}
												<div
													className="gvh-backlog-actions"
													onClick={(e) => e.stopPropagation()}
												>
													<button
														type="button"
														className="gvh-add-btn gvh-btn-sm"
														onClick={() => onOpenDetail(backlogPick, "geral")}
													>
														{L("Abrir ficha", "Open sheet")}
													</button>
													{backlogPicks.length > 1 && (
														<button
															type="button"
															className="gvh-secondary-btn gvh-top-glass-btn gvh-btn-sm"
															onClick={handleShuffleBacklog}
														>
															<ShuffleIcon size={12} /> {L("Outro jogo", "Another game")}
														</button>
													)}
												</div>
											</div>
										</div>
									</div>
								);
							})()}
						</div>
					)}

					{showcase.topGenres.length > 0 && (
						<div className="gvh-discover-panel">
							<div className="gvh-shelf-header">
								<div className="gvh-shelf-title-wrap">
									<h3>{L("Explorar por Gênero", "Explore by Genre")}</h3>
									<span className="gvh-shelf-sub">
										{L("Clique para filtrar a biblioteca", "Click to filter your library")}
									</span>
								</div>
							</div>

							<div className="gvh-genre-grid">
								{showcase.topGenres.map((item) => {
									const bgUrl = item.sampleHeroUrl || item.sampleCoverUrl;
									return (
										<button
											key={item.genre}
											type="button"
											className="gvh-genre-tile"
											style={{ "--gvh-genre-accent": item.accentColor } as React.CSSProperties}
											onClick={() => onJumpToLibrary({ genres: [item.genre] })}
											title={L(
												`Ver ${item.count} jogos de ${item.genre}`,
												`View ${item.count} ${item.genre} games`
											)}
										>
											{bgUrl && (
												<img
													src={bgUrl}
													alt=""
													className={`gvh-genre-bg ${item.sampleHeroUrl ? "is-hero" : "is-cover"}`}
													loading="lazy"
												/>
											)}
											<div className="gvh-genre-scrim" />
											<div className="gvh-genre-content">
												<span className="gvh-genre-name">{item.genre}</span>
												<span className="gvh-genre-count">
													{item.count} {item.count === 1 ? t("common.game") : t("common.games")}
												</span>
											</div>
										</button>
									);
								})}
							</div>
						</div>
					)}
				</section>
			)}

			{/* 5b. Minhas Listas & Rankings (rendered only when at least 1 curated list exists) */}
			{showcaseLists.length > 0 && (
				<section className="gvh-home-section">
					<div className="gvh-shelf-header">
						<div className="gvh-shelf-title-wrap">
							<span className="gvh-section-icon is-gold">
								<SparklesIcon size={15} />
							</span>
							<h3>{L("Minhas Listas & Rankings", "My Lists & Rankings")}</h3>
							<span className="gvh-shelf-sub">
								{L("Prateleiras curadas e rankings pessoais", "Curated shelves and personal rankings")}
							</span>
						</div>
						<button
							type="button"
							className="gvh-link-btn"
							onClick={onOpenListsTab}
						>
							{L(`Ver todas (${lists.length}) →`, `View all (${lists.length}) →`)}
						</button>
					</div>

					<div className="gvh-list-showcase-grid">
						{showcaseLists.map(({ list, stats: lStats }) => (
							<button
								key={list.filePath}
								type="button"
								className="gvh-list-showcase-card"
								onClick={() => onOpenList(list.filePath)}
							>
								<div className="gvh-list-showcase-mosaic">
									{lStats.mosaicCovers.length > 0 ? (
										<div
											className={`gvh-list-mosaic-grid is-count-${Math.min(4, lStats.mosaicCovers.length)}`}
										>
											{lStats.mosaicCovers.map((url, idx) => (
												<img key={idx} src={url} alt="" loading="lazy" />
											))}
										</div>
									) : (
										<div className="gvh-list-mosaic-empty">
											<span>{list.icone || "🏆"}</span>
										</div>
									)}
									<div className="gvh-list-card-mosaic-scrim" />
									<span className={`gvh-list-mode-badge gvh-list-showcase-badge ${list.ranked ? "is-ranked" : ""}`}>
										{list.ranked ? L("🏆 Ranking", "🏆 Ranking") : L("📚 Prateleira", "📚 Shelf")}
									</span>
								</div>
								<div className="gvh-list-showcase-body">
									<strong className="gvh-list-showcase-title">
										<span>{list.icone || "🏆"}</span> {list.title}
									</strong>
									<div className="gvh-list-showcase-meta">
										<span>
											{lStats.totalItems}{" "}
											{lStats.totalItems === 1 ? t("common.game") : t("common.games")}
										</span>
										{lStats.averageRating !== null && (
											<span style={{ color: getRatingColor(lStats.averageRating) }}>
												★ {lStats.averageRating}
											</span>
										)}
									</div>
								</div>
							</button>
						))}
					</div>
				</section>
			)}

			{/* 6. Hall da Fama — Steam "Colecionador de jogos" Grid (sem scroll lateral) */}
			{(stats.favoritesCount > 0 || stats.platinumCount > 0) && (
				<section className="gvh-hall-section">
					<div className="gvh-shelf-header">
						<div className="gvh-shelf-title-wrap">
							<span className="gvh-section-icon is-gold">
								<TrophyIcon size={15} />
							</span>
							<h3>{L("Hall da Fama", "Hall of Fame")}</h3>
							<span className="gvh-shelf-sub">
								{L("Colecionador · Platinas & Favoritos", "Collector · Platinums & Favorites")}
							</span>
						</div>
						<div className="gvh-shelf-controls">
							<div
								className="gvh-hall-tabs"
								role="tablist"
								aria-label={L("Filtrar Hall da Fama", "Filter Hall of Fame")}
							>
								<button
									type="button"
									role="tab"
									aria-selected={hallFilter === "all"}
									className={`gvh-hall-tab ${hallFilter === "all" ? "is-active" : ""}`}
									onClick={() => {
										setHallFilter("all");
										setHallExpanded(false);
									}}
								>
									{L("Destaques", "Highlights")}
								</button>
								<button
									type="button"
									role="tab"
									aria-selected={hallFilter === "favorites"}
									className={`gvh-hall-tab ${hallFilter === "favorites" ? "is-active" : ""}`}
									onClick={() => {
										setHallFilter("favorites");
										setHallExpanded(false);
									}}
								>
									<HeartIcon size={11} /> {t("common.favorites")} ({stats.favoritesCount})
								</button>
								<button
									type="button"
									role="tab"
									aria-selected={hallFilter === "platinums"}
									className={`gvh-hall-tab ${hallFilter === "platinums" ? "is-active" : ""}`}
									onClick={() => {
										setHallFilter("platinums");
										setHallExpanded(false);
									}}
								>
									<PlatinumRibbon size={14} /> {L("Platinas", "Platinums")} ({stats.platinumCount})
								</button>
							</div>
							<button
								type="button"
								className="gvh-link-btn"
								onClick={() =>
									onJumpToLibrary(
										hallFilter === "platinums"
											? { onlyPlatinum: true, sort: "rating-desc" }
											: { onlyFavorites: true, sort: "rating-desc" }
									)
								}
							>
								{L("Ver na biblioteca →", "View in library →")}
							</button>
						</div>
					</div>

					{/* Steam Collector Summary Bar */}
					<div className="gvh-hall-stats-bar">
						<button
							type="button"
							className="gvh-hall-stat"
							onClick={() => onJumpToLibrary({ onlyFavorites: true, sort: "rating-desc" })}
						>
							<strong style={{ color: "#fda4af" }}>{stats.favoritesCount}</strong>
							<span>{t("common.favorites")}</span>
						</button>
						<button
							type="button"
							className="gvh-hall-stat"
							onClick={() => onJumpToLibrary({ onlyPlatinum: true, sort: "rating-desc" })}
						>
							<strong style={{ color: "#38bdf8" }}>{stats.platinumCount}</strong>
							<span>{L("Platinas", "Platinums")}</span>
						</button>
						<div className="gvh-hall-stat is-static">
							<strong>{hallMetrics.bothCount}</strong>
							<span>{L("Platina & Favorito", "Platinum & Favorite")}</span>
						</div>
						<button
							type="button"
							className="gvh-hall-stat"
							onClick={() => onJumpToLibrary({ minRating: 9, sort: "rating-desc" })}
						>
							<strong style={{ color: "#4ade80" }}>{hallMetrics.perfectTenCount}</strong>
							<span>{L("Nota 10/10", "10/10 Rating")}</span>
						</button>
					</div>

					<div className="gvh-hall-grid-label">
						<span>
							{hallFilter === "favorites"
								? L("Seus favoritos em destaque", "Your featured favorites")
								: hallFilter === "platinums"
									? L("Platinas em destaque", "Featured platinums")
									: L("Jogos em destaque", "Featured games")}
						</span>
						{hallGamesPool.length > 12 && (
							<button
								type="button"
								className="gvh-link-btn"
								onClick={() => setHallExpanded((v) => !v)}
							>
								{hallExpanded
									? L("Mostrar menos", "Show less")
									: L(
											`Expandir (+${Math.min(12, hallGamesPool.length - 12)})`,
											`Show more (+${Math.min(12, hallGamesPool.length - 12)})`
										)}
							</button>
						)}
					</div>

					<div className="gvh-hall-grid">
						{hallVisibleGames.map((game) => (
							<HallOfFameCard
								key={game.filePath}
								game={game}
								settings={settings}
								onOpenDetail={onOpenDetail}
							/>
						))}
					</div>
				</section>
			)}
		</div>
	);
};
