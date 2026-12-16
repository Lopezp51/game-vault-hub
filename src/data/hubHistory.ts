import type { FilterState, HubTabId } from "../types/game";

export interface HubHistorySnapshot {
	activeTab: HubTabId;
	filter: FilterState;
	selectedListPath: string | null;
	activeDetailPath: string | null;
	detailInitialTab: "geral" | "midia";
}

export interface HubHistoryStack {
	entries: HubHistorySnapshot[];
	index: number;
}

export const MAX_HUB_HISTORY = 50;

export function cloneFilterState(filter: FilterState): FilterState {
	return {
		...filter,
		statuses: [...filter.statuses],
		genres: [...filter.genres],
	};
}

export function cloneHubSnapshot(snapshot: HubHistorySnapshot): HubHistorySnapshot {
	return {
		activeTab: snapshot.activeTab,
		filter: cloneFilterState(snapshot.filter),
		selectedListPath: snapshot.selectedListPath,
		activeDetailPath: snapshot.activeDetailPath,
		detailInitialTab: snapshot.detailInitialTab,
	};
}

function areStringArraysEqual(a: string[], b: string[]): boolean {
	if (a.length !== b.length) return false;
	for (let i = 0; i < a.length; i += 1) {
		if (a[i] !== b[i]) return false;
	}
	return true;
}

export function areFiltersEqual(a: FilterState, b: FilterState, ignoreSearch = false): boolean {
	if (!ignoreSearch && a.search !== b.search) return false;
	return (
		a.family === b.family &&
		a.subConsole === b.subConsole &&
		a.decade === b.decade &&
		a.finishedYear === b.finishedYear &&
		a.modo === b.modo &&
		a.midia === b.midia &&
		a.franquia === b.franquia &&
		a.dev === b.dev &&
		a.pub === b.pub &&
		a.tag === b.tag &&
		a.collection === b.collection &&
		a.onlyFavorites === b.onlyFavorites &&
		a.onlyPlatinum === b.onlyPlatinum &&
		a.onlyAlmostPlatinum === b.onlyAlmostPlatinum &&
		a.onlyLiveService === b.onlyLiveService &&
		a.onlyMissingCover === b.onlyMissingCover &&
		a.onlyMissingRating === b.onlyMissingRating &&
		a.onlyShortGames === b.onlyShortGames &&
		a.onlyShamePile === b.onlyShamePile &&
		a.estimatedBucket === b.estimatedBucket &&
		a.dlcFilter === b.dlcFilter &&
		a.minRating === b.minRating &&
		a.sort === b.sort &&
		areStringArraysEqual(a.statuses, b.statuses) &&
		areStringArraysEqual(a.genres, b.genres)
	);
}

export function areHubSnapshotsEqual(a: HubHistorySnapshot, b: HubHistorySnapshot): boolean {
	return (
		a.activeTab === b.activeTab &&
		a.selectedListPath === b.selectedListPath &&
		a.activeDetailPath === b.activeDetailPath &&
		a.detailInitialTab === b.detailInitialTab &&
		areFiltersEqual(a.filter, b.filter, false)
	);
}

function isIncrementalSearchEdit(prev: HubHistorySnapshot, next: HubHistorySnapshot): boolean {
	if (
		prev.activeTab !== next.activeTab ||
		prev.selectedListPath !== next.selectedListPath ||
		prev.activeDetailPath !== next.activeDetailPath ||
		prev.detailInitialTab !== next.detailInitialTab
	) {
		return false;
	}
	if (!areFiltersEqual(prev.filter, next.filter, true)) return false;
	const prevSearch = prev.filter.search.trim();
	const nextSearch = next.filter.search.trim();
	// Coalesce continuous typing in the search input into a single history step
	return prevSearch.length > 0 && nextSearch.length > 0 && prev.filter.search !== next.filter.search;
}

export function createHubHistory(initial: HubHistorySnapshot): HubHistoryStack {
	return {
		entries: [cloneHubSnapshot(initial)],
		index: 0,
	};
}

export function pushHubHistory(
	stack: HubHistoryStack,
	next: HubHistorySnapshot,
	maxEntries = MAX_HUB_HISTORY
): HubHistoryStack {
	const current = stack.entries[stack.index];
	if (current && areHubSnapshotsEqual(current, next)) {
		return stack;
	}

	const clonedNext = cloneHubSnapshot(next);
	const truncated = stack.entries.slice(0, stack.index + 1);

	if (current && isIncrementalSearchEdit(current, clonedNext)) {
		truncated[truncated.length - 1] = clonedNext;
		return {
			entries: truncated,
			index: truncated.length - 1,
		};
	}

	truncated.push(clonedNext);
	const safeMax = Math.max(2, maxEntries);
	const trimmed = truncated.length > safeMax ? truncated.slice(truncated.length - safeMax) : truncated;

	return {
		entries: trimmed,
		index: trimmed.length - 1,
	};
}

export function canGoBack(stack: HubHistoryStack): boolean {
	return stack.index > 0;
}

export function canGoForward(stack: HubHistoryStack): boolean {
	return stack.index < stack.entries.length - 1;
}

export function stepHubHistoryBack(
	stack: HubHistoryStack
): { stack: HubHistoryStack; snapshot: HubHistorySnapshot } | null {
	if (!canGoBack(stack)) return null;
	const nextIndex = stack.index - 1;
	return {
		stack: { entries: stack.entries, index: nextIndex },
		snapshot: cloneHubSnapshot(stack.entries[nextIndex]),
	};
}

export function stepHubHistoryForward(
	stack: HubHistoryStack
): { stack: HubHistoryStack; snapshot: HubHistorySnapshot } | null {
	if (!canGoForward(stack)) return null;
	const nextIndex = stack.index + 1;
	return {
		stack: { entries: stack.entries, index: nextIndex },
		snapshot: cloneHubSnapshot(stack.entries[nextIndex]),
	};
}
