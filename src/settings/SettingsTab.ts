import { App, PluginSettingTab } from "obsidian";
import React from "react";
import { createRoot, type Root } from "react-dom/client";
import type GameVaultHubPlugin from "../main";
import { SettingsApp } from "./SettingsApp";

export class GameVaultSettingTab extends PluginSettingTab {
	plugin: GameVaultHubPlugin;
	private root: Root | null = null;
	private mountEl: HTMLElement | null = null;

	constructor(app: App, plugin: GameVaultHubPlugin) {
		super(app, plugin);
		this.plugin = plugin;
		// Supported in Obsidian 1.11+ for showing a crisp Lucide icon in the Settings sidebar
		this.icon = "gamepad-2";
	}

	display(): void {
		const { containerEl } = this;
		this.unmountReact();

		containerEl.empty();
		containerEl.addClass("gvh-settings-host");

		this.mountEl = containerEl.createDiv({ cls: "gvh-settings-mount" });
		this.root = createRoot(this.mountEl);
		this.root.render(React.createElement(SettingsApp, { plugin: this.plugin }));
	}

	hide(): void {
		super.hide();
		this.unmountReact();
		this.containerEl.removeClass("gvh-settings-host");
	}

	private unmountReact(): void {
		if (this.root) {
			this.root.unmount();
			this.root = null;
		}
		if (this.mountEl) {
			this.mountEl.empty();
			this.mountEl = null;
		}
	}
}
