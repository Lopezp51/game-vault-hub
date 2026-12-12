import React, { useEffect, useRef, useState } from "react";
import { FilmIcon } from "../icons/ConsoleIcons";

interface LocalVideoThumbProps {
	src: string | null;
	fallbackLabel?: string;
	compact?: boolean;
}

const MAX_CACHE_ENTRIES = 150;
const MAX_CONCURRENT_CAPTURES = 2;
const THUMB_MAX_WIDTH = 360;

const thumbCache = new Map<string, string>();
const inFlight = new Map<string, Promise<string | null>>();

let activeCaptures = 0;
const waitQueue: Array<() => void> = [];

function acquireCaptureSlot(): Promise<void> {
	if (activeCaptures < MAX_CONCURRENT_CAPTURES) {
		activeCaptures += 1;
		return Promise.resolve();
	}
	return new Promise((resolve) => {
		waitQueue.push(() => {
			activeCaptures += 1;
			resolve();
		});
	});
}

function releaseCaptureSlot(): void {
	activeCaptures = Math.max(0, activeCaptures - 1);
	const next = waitQueue.shift();
	if (next) next();
}

function setCachedThumb(key: string, dataUrl: string): void {
	if (thumbCache.size >= MAX_CACHE_ENTRIES) {
		const oldestKey = thumbCache.keys().next().value;
		if (oldestKey !== undefined) {
			thumbCache.delete(oldestKey);
		}
	}
	thumbCache.set(key, dataUrl);
}

/**
 * Decodes a single frame from a local video into a lightweight JPEG data URL,
 * then immediately releases the HTML5 video decoder to keep memory usage flat.
 */
async function captureVideoFrameThumbnail(videoUrl: string): Promise<string | null> {
	const cached = thumbCache.get(videoUrl);
	if (cached) return cached;

	const existing = inFlight.get(videoUrl);
	if (existing) return existing;

	const task = (async (): Promise<string | null> => {
		await acquireCaptureSlot();
		const video = document.createElement("video");
		video.muted = true;
		video.playsInline = true;
		video.preload = "auto";
		video.crossOrigin = "anonymous";

		const cleanup = () => {
			try {
				video.pause();
				video.removeAttribute("src");
				video.load();
			} catch {
				// Ignore teardown errors
			}
		};

		try {
			const dataUrl = await new Promise<string | null>((resolve) => {
				let settled = false;
				const finish = (result: string | null) => {
					if (settled) return;
					settled = true;
					clearTimeout(timer);
					resolve(result);
				};

				const timer = window.setTimeout(() => finish(null), 7000);

				const drawCurrentFrame = () => {
					try {
						const vw = video.videoWidth;
						const vh = video.videoHeight;
						if (!vw || !vh) {
							finish(null);
							return;
						}
						const scale = Math.min(1, THUMB_MAX_WIDTH / vw);
						const w = Math.max(1, Math.round(vw * scale));
						const h = Math.max(1, Math.round(vh * scale));
						const canvas = document.createElement("canvas");
						canvas.width = w;
						canvas.height = h;
						const ctx = canvas.getContext("2d");
						if (!ctx) {
							finish(null);
							return;
						}
						ctx.drawImage(video, 0, 0, w, h);
						finish(canvas.toDataURL("image/jpeg", 0.78));
					} catch {
						finish(null);
					}
				};

				video.onloadedmetadata = () => {
					const dur = video.duration;
					const target =
						Number.isFinite(dur) && dur > 0
							? Math.min(1, Math.max(0.1, dur * 0.12))
							: 0;
					if (target > 0) {
						try {
							video.currentTime = target;
							return;
						} catch {
							// Fall through to onloadeddata
						}
					}
					if (video.readyState >= 2) {
						drawCurrentFrame();
					}
				};

				video.onseeked = () => {
					drawCurrentFrame();
				};

				video.onloadeddata = () => {
					if (video.currentTime === 0 && (!Number.isFinite(video.duration) || video.duration <= 0.15)) {
						drawCurrentFrame();
					}
				};

				video.onerror = () => finish(null);
				video.src = videoUrl;
			});

			if (dataUrl) {
				setCachedThumb(videoUrl, dataUrl);
			}
			return dataUrl;
		} finally {
			cleanup();
			releaseCaptureSlot();
			inFlight.delete(videoUrl);
		}
	})();

	inFlight.set(videoUrl, task);
	return task;
}

/**
 * Lazy-loaded static JPEG thumbnail for local vault videos (MP4/WebM/MOV).
 * Uses IntersectionObserver + max 2 concurrent decoders + immediate decoder cleanup
 * so even games with dozens of clips stay lightweight and responsive.
 */
export const LocalVideoThumb: React.FC<LocalVideoThumbProps> = ({
	src,
	fallbackLabel,
	compact = false,
}) => {
	const hostRef = useRef<HTMLDivElement | null>(null);
	const [isNearViewport, setIsNearViewport] = useState<boolean>(() =>
		Boolean(src && thumbCache.has(src))
	);
	const [thumbUrl, setThumbUrl] = useState<string | null>(() =>
		src ? thumbCache.get(src) ?? null : null
	);

	useEffect(() => {
		if (!src) {
			setThumbUrl(null);
			return;
		}
		const cached = thumbCache.get(src);
		if (cached) {
			setThumbUrl(cached);
			setIsNearViewport(true);
			return;
		}
		setThumbUrl(null);
		if (typeof IntersectionObserver === "undefined") {
			setIsNearViewport(true);
			return;
		}
		const node = hostRef.current;
		if (!node) return;

		const observer = new IntersectionObserver(
			(entries) => {
				if (entries.some((entry) => entry.isIntersecting)) {
					setIsNearViewport(true);
					observer.disconnect();
				}
			},
			{ rootMargin: "140px" }
		);
		observer.observe(node);
		return () => observer.disconnect();
	}, [src]);

	useEffect(() => {
		if (!src || !isNearViewport || thumbUrl) return;
		let cancelled = false;
		void captureVideoFrameThumbnail(src).then((captured) => {
			if (!cancelled && captured) {
				setThumbUrl(captured);
			}
		});
		return () => {
			cancelled = true;
		};
	}, [src, isNearViewport, thumbUrl]);

	if (thumbUrl) {
		return <img src={thumbUrl} alt="" className="gvh-video-frame-thumb" loading="lazy" />;
	}

	if (compact) {
		return (
			<div ref={hostRef} className="gvh-video-thumb-placeholder">
				<FilmIcon size={15} />
			</div>
		);
	}

	return (
		<div ref={hostRef} className="gvh-gallery-tile-fallback">
			<FilmIcon size={24} />
			{fallbackLabel && <span>{fallbackLabel}</span>}
		</div>
	);
};
