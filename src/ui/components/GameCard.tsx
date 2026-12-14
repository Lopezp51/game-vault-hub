import React from "react";
import type { GameRecord, GameVaultSettings, ViewMode } from "../../types/game";
import {
	LIVE_SERVICE_VALUE,
	getFamilyDef,
	getRatingColor,
	getStatusDef,
	isLiveServiceGame,
} from "../../data/consoles";
import {
	ClockIcon,
	ConsoleFamilyIcon,
	EditIcon,
	FileTextIcon,
	HeartIcon,
	ImageIcon,
	InfinityIcon,
	StarIcon,
	StatusIcon,
} from "../icons/ConsoleIcons";
import { PlatinumRibbon, ribbonStaggerFromKey } from "./PlatinumRibbon";
import { useI18n } from "../../i18n/react";

interface GameCardProps {
	game: GameRecord;
	viewMode: ViewMode;
	settings: GameVaultSettings;
	onOpenDetail: (game: GameRecord, initialTab?: "geral" | "midia") => void;
	onOpenNote: (game: GameRecord) => void;
	isPreview?: boolean;
}

export const GameCard: React.FC<GameCardProps> = React.memo(({
	game,
	viewMode,
	settings,
	onOpenDetail,
	onOpenNote,
	isPreview = false,
}) => {
	const { t, L, formatHours, getStatusLabel } = useI18n();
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
		showLiveBadge && isLiveService && !(settings.showStatusBadge && statusIsLiveService);
	const allowHighlight = settings.highlightFavoritePlatinum !== false;
	const highlightClass = allowHighlight
		? [game.favorito ? "is-favorite" : "", game.platinado ? "is-platinum" : ""]
				.filter(Boolean)
				.join(" ")
		: "";

	const handlePrimaryClick = () => {
		if (isPreview) return;
		if (settings.cardClickAction === "note") {
			onOpenNote(game);
		} else {
			onOpenDetail(game, "geral");
		}
	};

	const renderFallbackCover = (compact = false) => (
		<div
			className={`gvh-cover-fallback ${compact ? "is-compact" : ""}`}
			style={{ "--gvh-fallback-color": primaryFamily.color } as React.CSSProperties}
		>
			<ConsoleFamilyIcon family={primaryFamily.id} size={compact ? 20 : 38} className="gvh-fallback-icon" />
			{!compact && (
				<div className="gvh-fallback-title">
					<span>{game.title}</span>
					{game.releaseYear && <small>{game.releaseYear}</small>}
				</div>
			)}
		</div>
	);

	// 1. Compact List Mode
	if (viewMode === "list") {
		return (
			<div
				className={`gvh-list-row ${highlightClass}`}
				onClick={handlePrimaryClick}
				role="button"
				tabIndex={0}
			>
				<div className="gvh-list-thumb">
					{game.coverUrl ? (
						<img src={game.coverUrl} alt={game.title} loading="lazy" decoding="async" />
					) : (
						renderFallbackCover(true)
					)}
				</div>
				<div className="gvh-list-main">
					<div className="gvh-list-title">
						<span>{game.title}</span>
						{showLiveBadge && isLiveService && (
							<span title={t("common.liveService")}>
								<InfinityIcon size={12} className="gvh-icon-live" />
							</span>
						)}
						{showFavBadge && game.favorito && <HeartIcon size={12} className="gvh-icon-fav" />}
						{showPlatBadge && game.platinado && (
							<PlatinumRibbon
								size={16}
								animated
								stagger={ribbonStaggerFromKey(game.filePath)}
							/>
						)}
					</div>
					<div className="gvh-list-sub">
						{game.franquia && <span>{game.franquia}</span>}
						{game.generos.slice(0, 3).map((g) => (
							<span key={g} className="gvh-mini-tag">
								{g}
							</span>
						))}
					</div>
				</div>
				<div className="gvh-list-platforms">
					{game.plataformas.length > 0 ? (
						game.plataformas.slice(0, 2).map((p) => (
							<span key={p} className="gvh-plat-badge">
								{p}
							</span>
						))
					) : (
						<span className="gvh-plat-badge is-muted">—</span>
					)}
					{game.plataformas.length > 2 && (
						<span className="gvh-plat-badge">+{game.plataformas.length - 2}</span>
					)}
				</div>
				<div className="gvh-list-year">{game.releaseYear ?? "—"}</div>
				<div className="gvh-list-status">
					{game.status ? (
						<span className="gvh-status-pill" style={{ "--gvh-status-color": statusDef.color } as React.CSSProperties}>
							<StatusIcon status={game.status} size={11} color={statusDef.color} />
							{getStatusLabel(game.status)}
						</span>
					) : (
						<span className="gvh-muted-dash">—</span>
					)}
				</div>
				<div className="gvh-list-hours">
					{game.tempoJogadoHoras > 0 ? formatHours(game.tempoJogadoHoras) : "—"}
				</div>
				<div className="gvh-list-rating">
					{game.nota !== null ? (
						<span className="gvh-rating-pill" style={{ color: ratingColor }}>
							<StarIcon size={12} /> {game.nota}
						</span>
					) : (
						<span className="gvh-muted-dash">—</span>
					)}
				</div>
				<div className="gvh-list-actions" onClick={(e) => e.stopPropagation()}>
					<button
						type="button"
						className="gvh-action-mini"
						title={L("Editar detalhes", "Edit details")}
						onClick={() => onOpenDetail(game, "geral")}
					>
						<EditIcon size={13} />
					</button>
					<button
						type="button"
						className="gvh-action-mini"
						title={L("Buscar capa no SteamGridDB", "Find cover on SteamGridDB")}
						onClick={() => onOpenDetail(game, "midia")}
					>
						<ImageIcon size={13} />
					</button>
					<button
						type="button"
						className="gvh-action-mini"
						title={L("Abrir nota Markdown", "Open Markdown note")}
						onClick={() => onOpenNote(game)}
					>
						<FileTextIcon size={13} />
					</button>
				</div>
			</div>
		);
	}

	// 2. Horizontal Card Mode
	if (viewMode === "horizontal") {
		return (
			<div
				className={`gvh-hcard ${highlightClass}`}
				onClick={handlePrimaryClick}
				role="button"
				tabIndex={0}
			>
				<div className="gvh-hcard-poster">
					{game.coverUrl ? (
						<img src={game.coverUrl} alt={game.title} loading="lazy" decoding="async" />
					) : (
						renderFallbackCover()
					)}
				</div>
				<div className="gvh-hcard-body">
					<div className="gvh-hcard-top">
						<div className="gvh-hcard-title-wrap">
							<h3 className="gvh-hcard-title">{game.title}</h3>
							<div className="gvh-hcard-meta">
								{game.releaseYear && <span>{game.releaseYear}</span>}
								{game.dev.length > 0 && <span>• {game.dev[0]}</span>}
								{game.franquia && <span>• {game.franquia}</span>}
							</div>
						</div>
						{settings.showRatingBadge && game.nota !== null && (
							<span className="gvh-rating-badge" style={{ color: ratingColor }}>
								<StarIcon size={12} />
								{game.nota}
							</span>
						)}
					</div>

					<div className="gvh-hcard-badges">
						{settings.showStatusBadge && game.status && (
							<span className="gvh-status-pill" style={{ "--gvh-status-color": statusDef.color } as React.CSSProperties}>
								<StatusIcon status={game.status} size={11} color={statusDef.color} />
								{getStatusLabel(game.status)}
							</span>
						)}
						{settings.showPlatformBadge &&
							game.plataformas.slice(0, 3).map((p) => (
								<span key={p} className="gvh-plat-badge">
									{p}
								</span>
							))}
						{settings.showHoursBadge && game.tempoJogadoHoras > 0 && (
							<span className="gvh-hours-chip">
								<ClockIcon size={11} /> {formatHours(game.tempoJogadoHoras)}
							</span>
						)}
						{showPlatBadge && game.platinado && (
							<span className="gvh-highlight-pill is-plat" title={t("common.platinumed")}>
								<PlatinumRibbon
									size={15}
									animated
									stagger={ribbonStaggerFromKey(game.filePath)}
								/>{" "}
								{t("common.platinumed")}
							</span>
						)}
						{showFavBadge && game.favorito && (
							<span className="gvh-highlight-pill is-fav" title={t("common.favorite")}>
								<HeartIcon size={11} /> {t("common.favorite")}
							</span>
						)}
						{showStandaloneLivePill && (
							<span
								className="gvh-highlight-pill is-live"
								title={`${t("common.liveService")} / ${t("common.continuous")}`}
							>
								<InfinityIcon size={11} /> {t("common.liveService")}
							</span>
						)}
					</div>

					{game.observacoes ? (
						<p className="gvh-hcard-notes">{game.observacoes}</p>
					) : game.generos.length > 0 ? (
						<div className="gvh-hcard-genres">
							{game.generos.slice(0, 4).map((g) => (
								<span key={g} className="gvh-mini-tag">
									{g}
								</span>
							))}
						</div>
					) : null}

					{!isPreview && (
						<div className="gvh-hcard-actions" onClick={(e) => e.stopPropagation()}>
							<button type="button" className="gvh-quick-btn" onClick={() => onOpenDetail(game, "geral")}>
								<EditIcon size={12} /> {t("common.edit")}
							</button>
							<button type="button" className="gvh-quick-btn" onClick={() => onOpenDetail(game, "midia")}>
								<ImageIcon size={12} /> {L("Capa", "Cover")}
							</button>
							<button type="button" className="gvh-quick-btn" onClick={() => onOpenNote(game)}>
								<FileTextIcon size={12} /> {L("Nota", "Note")}
							</button>
						</div>
					)}
				</div>
			</div>
		);
	}

	// 3. Default Grid Mode — Lorebase-inspired full-bleed 2:3 Poster Card
	return (
		<div
			className={`gvh-card ${highlightClass}`}
			onClick={handlePrimaryClick}
			role="button"
			tabIndex={0}
			style={{ "--gvh-card-family-color": primaryFamily.color } as React.CSSProperties}
		>
			<div className="gvh-card-poster">
				{game.coverUrl ? (
					<img src={game.coverUrl} alt={game.title} loading="lazy" decoding="async" />
				) : (
					renderFallbackCover()
				)}

				{/* Top Badges Row */}
				<div className="gvh-card-top-badges">
					<div className="gvh-card-top-left">
						{settings.showStatusBadge && game.status && (
							<span
								className="gvh-card-status"
								style={{ "--gvh-status-color": statusDef.color } as React.CSSProperties}
							>
								<StatusIcon status={game.status} size={11} color={statusDef.color} />
								{getStatusLabel(game.status)}
							</span>
						)}
						{((showPlatBadge && game.platinado) ||
							(showFavBadge && game.favorito) ||
							showStandaloneLivePill) && (
							<div className="gvh-card-flags-row">
								{showPlatBadge && game.platinado && (
									<span className="gvh-card-flag-pill is-plat" title={t("common.platinumed")}>
										<PlatinumRibbon
											size={15}
											animated
											stagger={ribbonStaggerFromKey(game.filePath)}
										/>
										<span>{t("common.platinum")}</span>
									</span>
								)}
								{showFavBadge && game.favorito && (
									<span className="gvh-card-flag-pill is-fav" title={t("common.favorite")}>
										<HeartIcon size={11} />
										{!(showPlatBadge && game.platinado) && <span>{t("common.favorite")}</span>}
									</span>
								)}
								{showStandaloneLivePill && (
									<span
										className="gvh-card-flag-pill is-live"
										title={`${t("common.liveService")} / ${t("common.continuous")}`}
									>
										<InfinityIcon size={11} />
										{!(showPlatBadge && game.platinado) &&
											!(showFavBadge && game.favorito) && <span>Live</span>}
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

				{/* Bottom Gradient Info */}
				<div className="gvh-card-bottom">
					{settings.showPlatformBadge && game.plataformas.length > 0 && (
						<div className="gvh-card-platforms">
							{game.plataformas.slice(0, 2).map((p) => (
								<span key={p} className="gvh-card-plat-pill">
									{p}
								</span>
							))}
							{game.plataformas.length > 2 && (
								<span className="gvh-card-plat-pill">+{game.plataformas.length - 2}</span>
							)}
						</div>
					)}
					<div className="gvh-card-title" title={game.title}>
						{game.title}
					</div>
					<div className="gvh-card-sub">
						<span>{game.releaseYear ?? L("Sem ano", "No year")}</span>
						<div className="gvh-card-sub-right">
							{settings.showHoursBadge && game.tempoJogadoHoras > 0 && (
								<span className="gvh-card-hours">
									<ClockIcon size={11} /> {formatHours(game.tempoJogadoHoras)}
								</span>
							)}
							{!isPreview && (
								<div className="gvh-card-corner-actions" onClick={(e) => e.stopPropagation()}>
									<button
										type="button"
										className="gvh-corner-icon-btn"
										title={L("Trocar capa (SteamGridDB)", "Change cover (SteamGridDB)")}
										aria-label={L("Trocar capa", "Change cover")}
										onClick={() => onOpenDetail(game, "midia")}
									>
										<ImageIcon size={12} />
									</button>
									<button
										type="button"
										className="gvh-corner-icon-btn"
										title={t("common.openNote")}
										aria-label={L("Abrir nota Markdown", "Open Markdown note")}
										onClick={() => onOpenNote(game)}
									>
										<FileTextIcon size={12} />
									</button>
								</div>
							)}
						</div>
					</div>
				</div>
			</div>
		</div>
	);
});

