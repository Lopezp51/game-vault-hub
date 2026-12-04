import React, { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDownIcon, ChevronRightIcon, FolderIcon } from "../../ui/icons/ConsoleIcons";

export interface ToggleSwitchProps {
	checked: boolean;
	onChange: (checked: boolean) => void;
	ariaLabel: string;
	disabled?: boolean;
}

export const ToggleSwitch: React.FC<ToggleSwitchProps> = ({
	checked,
	onChange,
	ariaLabel,
	disabled = false,
}) => (
	<button
		type="button"
		role="switch"
		aria-checked={checked}
		aria-label={ariaLabel}
		disabled={disabled}
		className={`gvh-st-toggle ${checked ? "is-on" : ""}`}
		onClick={() => !disabled && onChange(!checked)}
	>
		<span className="gvh-st-toggle-thumb" />
	</button>
);

export interface SegmentedOption<T extends string> {
	value: T;
	label: string;
	icon?: React.ReactNode;
}

export interface SegmentedControlProps<T extends string> {
	options: SegmentedOption<T>[];
	value: T;
	onChange: (value: T) => void;
	fullWidth?: boolean;
	compact?: boolean;
}

export function SegmentedControl<T extends string>({
	options,
	value,
	onChange,
	fullWidth = false,
	compact = false,
}: SegmentedControlProps<T>): React.ReactElement {
	return (
		<div
			className={`gvh-st-segmented ${fullWidth ? "is-full" : ""} ${compact ? "is-compact" : ""}`}
			role="radiogroup"
		>
			{options.map((opt) => {
				const active = opt.value === value;
				return (
					<button
						key={opt.value}
						type="button"
						role="radio"
						aria-checked={active}
						className={`gvh-st-seg-btn ${active ? "is-active" : ""}`}
						onClick={() => onChange(opt.value)}
					>
						{opt.icon}
						<span>{opt.label}</span>
					</button>
				);
			})}
		</div>
	);
}

export interface SettingsCardProps {
	icon?: React.ReactNode;
	title?: string;
	description?: string;
	right?: React.ReactNode;
	children?: React.ReactNode;
	className?: string;
	danger?: boolean;
}

export const SettingsCard: React.FC<SettingsCardProps> = ({
	icon,
	title,
	description,
	right,
	children,
	className = "",
	danger = false,
}) => (
	<div className={`gvh-st-card ${danger ? "is-danger" : ""} ${className}`}>
		{(title || right || icon) && (
			<div className="gvh-st-card-header">
				<div className="gvh-st-card-title-group">
					{icon && <span className="gvh-st-card-icon">{icon}</span>}
					<div className="gvh-st-card-heading">
						{title && <div className="gvh-st-card-title">{title}</div>}
						{description && <div className="gvh-st-card-desc">{description}</div>}
					</div>
				</div>
				{right && <div className="gvh-st-card-right">{right}</div>}
			</div>
		)}
		{children && <div className="gvh-st-card-body">{children}</div>}
	</div>
);

export interface SettingsRowProps {
	icon?: React.ReactNode;
	title: string;
	description?: string;
	control: React.ReactNode;
}

export const SettingsRow: React.FC<SettingsRowProps> = ({
	icon,
	title,
	description,
	control,
}) => (
	<div className="gvh-st-row">
		<div className="gvh-st-row-info">
			{icon && <span className="gvh-st-row-icon">{icon}</span>}
			<div className="gvh-st-row-text">
				<div className="gvh-st-row-title">{title}</div>
				{description && <div className="gvh-st-row-desc">{description}</div>}
			</div>
		</div>
		<div className="gvh-st-row-control">{control}</div>
	</div>
);

export interface SettingsAccordionProps {
	icon?: React.ReactNode;
	title: string;
	subtitle?: string;
	defaultOpen?: boolean;
	badge?: string;
	children: React.ReactNode;
}

export const SettingsAccordion: React.FC<SettingsAccordionProps> = ({
	icon,
	title,
	subtitle,
	defaultOpen = false,
	badge,
	children,
}) => {
	const [open, setOpen] = useState(defaultOpen);

	return (
		<div className={`gvh-st-accordion ${open ? "is-open" : ""}`}>
			<button
				type="button"
				className="gvh-st-accordion-trigger"
				aria-expanded={open}
				onClick={() => setOpen((o) => !o)}
			>
				<div className="gvh-st-accordion-left">
					{icon && <span className="gvh-st-card-icon">{icon}</span>}
					<div className="gvh-st-accordion-titles">
						<span className="gvh-st-accordion-title">{title}</span>
						{subtitle && <span className="gvh-st-accordion-sub">{subtitle}</span>}
					</div>
				</div>
				<div className="gvh-st-accordion-right">
					{badge && <span className="gvh-st-pill-badge">{badge}</span>}
					<span className="gvh-st-accordion-chevron">
						{open ? <ChevronDownIcon size={15} /> : <ChevronRightIcon size={15} />}
					</span>
				</div>
			</button>
			{open && <div className="gvh-st-accordion-content">{children}</div>}
		</div>
	);
};

export interface SliderControlProps {
	label: string;
	value: number;
	min: number;
	max: number;
	step?: number;
	unit?: string;
	onChange: (value: number) => void;
}

export const SliderControl: React.FC<SliderControlProps> = ({
	label,
	value,
	min,
	max,
	step = 1,
	unit = "",
	onChange,
}) => {
	const pct = Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));

	return (
		<div className="gvh-st-slider-block">
			<div className="gvh-st-slider-head">
				<span className="gvh-st-slider-label">{label}</span>
				<span className="gvh-st-slider-value">
					{value}
					{unit}
				</span>
			</div>
			<input
				type="range"
				className="gvh-st-slider"
				min={min}
				max={max}
				step={step}
				value={value}
				style={{ "--gvh-slider-pct": `${pct}%` } as React.CSSProperties}
				onChange={(e) => onChange(Number(e.target.value))}
			/>
		</div>
	);
};

export interface FolderAutocompleteInputProps {
	label: string;
	description?: string;
	value: string;
	placeholder: string;
	folders: string[];
	onChange: (value: string) => void;
}

export const FolderAutocompleteInput: React.FC<FolderAutocompleteInputProps> = ({
	label,
	description,
	value,
	placeholder,
	folders,
	onChange,
}) => {
	const [draft, setDraft] = useState(value);
	const [open, setOpen] = useState(false);
	const wrapRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		setDraft(value);
	}, [value]);

	useEffect(() => {
		if (!open) return;
		const handleClickOutside = (e: MouseEvent) => {
			if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
				setOpen(false);
			}
		};
		document.addEventListener("mousedown", handleClickOutside);
		return () => document.removeEventListener("mousedown", handleClickOutside);
	}, [open]);

	const suggestions = useMemo(() => {
		const q = draft.trim().toLowerCase();
		const filtered = q
			? folders.filter((f) => f.toLowerCase().includes(q))
			: folders;
		return filtered.slice(0, 8);
	}, [folders, draft]);

	const commit = (next: string) => {
		const cleaned = next.trim().replace(/^\/+|\/+$/g, "");
		setDraft(cleaned);
		onChange(cleaned || placeholder);
	};

	return (
		<div className="gvh-st-folder-field" ref={wrapRef}>
			<div className="gvh-st-folder-meta">
				<span className="gvh-st-folder-label">{label}</span>
				{description && <span className="gvh-st-folder-desc">{description}</span>}
			</div>
			<div className="gvh-st-folder-input-wrap">
				<FolderIcon size={15} className="gvh-st-folder-icon" />
				<input
					type="text"
					className="gvh-st-folder-input"
					value={draft}
					placeholder={placeholder}
					onFocus={() => setOpen(true)}
					onChange={(e) => {
						setDraft(e.target.value);
						setOpen(true);
					}}
					onBlur={() => {
						commit(draft);
					}}
					onKeyDown={(e) => {
						if (e.key === "Enter") {
							commit(draft);
							setOpen(false);
						} else if (e.key === "Escape") {
							setOpen(false);
						}
					}}
				/>
			</div>
			{open && suggestions.length > 0 && (
				<div className="gvh-st-folder-suggest" role="listbox">
					{suggestions.map((folderPath) => (
						<button
							key={folderPath}
							type="button"
							className={`gvh-st-folder-option ${folderPath === draft ? "is-active" : ""}`}
							onMouseDown={(e) => {
								e.preventDefault();
								commit(folderPath);
								setOpen(false);
							}}
						>
							<FolderIcon size={13} />
							<span>{folderPath}</span>
						</button>
					))}
				</div>
			)}
		</div>
	);
};

