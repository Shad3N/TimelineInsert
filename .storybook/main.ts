import { defineMain } from '@storybook/nextjs-vite/node';
import tailwindcss from '@tailwindcss/vite';
import { mergeConfig, type Plugin } from 'vite';

/** Reloads the preview with fresh modules whenever a source file is added, so Tailwind regenerates styles for its classes. */
const reloadOnNewFile: Plugin = {
	name: 'reload-on-new-file',
	configureServer(server) {
		server.watcher.on('add', () => {
			server.moduleGraph.invalidateAll();
			server.ws.send({ type: 'full-reload' });
		});
	}
};

export default defineMain({
	framework: '@storybook/nextjs-vite',
	stories: ['../src/**/*.stories.tsx'],
	viteFinal: config =>
		mergeConfig(config, { plugins: [tailwindcss(), reloadOnNewFile] })
});
