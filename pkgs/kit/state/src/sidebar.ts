/**
 * Where the sidebar's pages were scrolled to, kept in the sitting's record beside ./place.ts's,
 * one for each host as each keeps its own `sessionStorage`.
 */
import type { Container, Store } from '../../behavior/src/state.ts';

const KEY = 'sidebar.at';

/** The sidebar's place in `tab`, read and kept, and written back before the first frame. */
export function sidebarPlace(tab: Container) {
	return {
		/** How far down the sidebar stood, the top where nothing is kept. */
		top(storage: Store): number {
			const top = tab.recall<number>(storage, KEY, 0);
			return Number.isFinite(top) && top > 0 ? top : 0;
		},
		keep(storage: Store, top: number) {
			tab.remember(storage, KEY, Math.round(top));
		},
		/**
		 * Sets the place once the whole sidebar is parsed, its foot too, so the list has its height;
		 * run in one script with the main area's, `placeTag` of ./index.ts.
		 */
		script: `try{var s=JSON.parse(sessionStorage.getItem(${JSON.stringify(tab.key)})||"{}")[${JSON.stringify(KEY)}],n=document.querySelector("[data-sidebar-pages]");if(n&&s>0)n.scrollTop=s}catch(e){}`,
	};
}
