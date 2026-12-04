import { createRouter } from "@solidjs/router";
import Home from "./pages/Home";

export const Router = createRouter({
	routes: [{ path: "/", component: Home }],
});
