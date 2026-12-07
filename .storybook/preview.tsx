import { definePreview } from '@storybook/nextjs-vite';
import { useEffect } from 'react';

import { bodyFont, titleFont } from '@/app/fonts';
import { AncientGradientMap } from '@/components/ornaments/strokes/ancient-gradient-map';

import '@/app/globals.css';

const fontClassNames = [titleFont.variable, bodyFont.variable, 'font-sans'];

export default definePreview({
	addons: [],
	parameters: {
		nextjs: { appDirectory: true }
	},
	decorators: [
		Story => {
			useEffect(() => {
				document.body.classList.add(...fontClassNames);
			}, []);
			return (
				<>
					<AncientGradientMap />
					<Story />
				</>
			);
		}
	]
});
