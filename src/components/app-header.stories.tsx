import { AppHeader } from '@/components/app-header';

import preview from '../../.storybook/preview';

const meta = preview.meta({
	component: AppHeader
});

export const Today = meta.story({
	parameters: { nextjs: { navigation: { pathname: '/' } } }
});

export const Weekly = meta.story({
	parameters: { nextjs: { navigation: { pathname: '/weekly' } } }
});
