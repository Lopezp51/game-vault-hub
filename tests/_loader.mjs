import esbuild from "esbuild";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

/**
 * Bundles a TypeScript source module in memory (with an optional mock for 'obsidian')
 * and imports it as an ES module so tests run with zero extra build artifacts.
 */
export async function importTs(relPath) {
	const entry = path.resolve(rootDir, relPath);
	const result = await esbuild.build({
		entryPoints: [entry],
		bundle: true,
		write: false,
		format: "esm",
		platform: "node",
		plugins: [
			{
				name: "mock-obsidian",
				setup(build) {
					build.onResolve({ filter: /^obsidian$/ }, () => ({
						path: "obsidian",
						namespace: "mock-obsidian",
					}));
					build.onLoad({ filter: /.*/, namespace: "mock-obsidian" }, () => ({
						contents: `
							export const requestUrl = async () => { throw new Error("requestUrl mocked"); };
							export const normalizePath = (p) => p.replace(/\\\\/g, "/").replace(/\\/+/g, "/").replace(/^\\/+|\\/+$/g, "");
						`,
						loader: "js",
					}));
				},
			},
		],
	});

	const code = result.outputFiles[0].text;
	const dataUrl = `data:text/javascript;base64,${Buffer.from(code).toString("base64")}`;
	return await import(dataUrl);
}

