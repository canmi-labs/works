/**
 * The address the tab showed last, kept in the sitting's record as the page goes and read as the
 * next document loads, which tells a reload where the browser gives no Navigation Timing.
 */
import type { Container, Store } from '../../behavior/src/state.ts';

const KEY = 'address.last';

/** The tab's last address in `tab`, read and kept. */
export function lastAddress(tab: Container) {
	return {
		/** The address kept, none where the tab kept nothing. */
		recall(storage: Store): string | undefined {
			const address = tab.recall<string>(storage, KEY, '');
			return address === '' ? undefined : address;
		},
		keep(storage: Store, address: string) {
			tab.remember(storage, KEY, address);
		},
	};
}
