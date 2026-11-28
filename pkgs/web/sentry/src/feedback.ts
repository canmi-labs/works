/**
 * Sentry's feedback dialog, 24KB gzipped, a module of its own that only `report` reaches with a
 * dynamic import, so no page's entry carries it and the Worker never does.
 */
import { feedbackIntegration, getClient, getFeedback } from '@sentry/sveltekit';

/** What this uses of Sentry's dialog, whose own type is not published. */
type Dialog = { appendToDom: () => void; open: () => void };

let form: Dialog | undefined;

/** Shows the dialog, answering whether it opened. */
export async function openReport(): Promise<boolean> {
	try {
		const client = getClient();
		if (!client) return false;
		// Without `autoInject: false` Sentry floats a button of its own in the corner too.
		if (!getFeedback()) client.addIntegration(feedbackIntegration({ autoInject: false }));
		const feedback = getFeedback();
		if (!feedback) return false;
		form ??= await feedback.createForm();
		form.appendToDom();
		form.open();
		return true;
	} catch {
		return false;
	}
}
