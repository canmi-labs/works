/**
 * The theme choice in force, one for the page, so every switch and the Preferences page show the
 * same. The layout sets it from the server's reading; a switch or a save moves it.
 */
import { preference } from '../../state/src/kept.svelte.ts';
import { choiceOf, parseTheme, type Choice } from '@canmi/kit/theme/choice';
import { applyTheme, paintNow } from '@canmi/kit/theme';

export const applied = $state<{ choice: Choice }>({ choice: 'system' });

/**
 * The choice as the `theme` cookie holds it, followed so a save or a switch in another tab paints
 * this one too; the server and the switches write the cookie, so it is read here and never written.
 */
export const themeKept = preference<Choice>({
	cookie: 'theme',
	read: (raw) => choiceOf(parseTheme(raw) ?? { theme: 'light', mode: 'system' }),
	apply(choice) {
		applied.choice = choice;
		applyTheme(paintNow(choice));
	},
});
