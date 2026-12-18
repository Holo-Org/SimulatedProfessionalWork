import { treaty } from "@elysia/eden";
import type { App } from "@epitrello/server/app";

export function api() {
	return treaty<App>(window.location.origin);
}
