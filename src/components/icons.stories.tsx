import preview from '../../.storybook/preview';

function IconGrid() {
	return (
		<ul className="text-ink grid grid-cols-2 gap-6">
			<li className="flex items-center gap-2">
				<span className="icon-[streamline-freehand--calendar-date] size-6" />
				calendar-date
			</li>
			<li className="flex items-center gap-2">
				<span className="icon-[streamline-freehand--archive-box] size-6" />
				archive-box
			</li>
			<li className="flex items-center gap-2">
				<span className="icon-[streamline-freehand--settings-cog] size-6" />
				settings-cog
			</li>
			<li className="flex items-center gap-2">
				<span className="icon-[streamline-freehand--alert-alarm-bell] size-6" />
				alert-alarm-bell
			</li>
		</ul>
	);
}

const meta = preview.meta({
	title: 'Icons',
	component: IconGrid,
	parameters: { layout: 'centered' }
});

export const Freehand = meta.story();
