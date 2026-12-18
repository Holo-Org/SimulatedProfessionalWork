import { createSignal, onSettled } from "solid-js";
import { api } from "../api";

export default function Home() {
	const [health, setHealth] = createSignal<string>();

	async function askTheServer() {
		const answer = await api().health.get();
		setHealth(
			answer.error ? `error ${answer.error.status}` : answer.data.status,
		);
	}

	// The page is prerendered when it is built, and hydration keeps what the server
	// rendered: asking from the browser alone shows the server as it is now.
	onSettled(() => {
		void askTheServer();
	});

	return (
		<>
			<h1>EpiTrello</h1>
			<p>Boards, lists and cards, shared with the members of each board.</p>
			<p role="status">Server: {health() ?? "asking…"}</p>
		</>
	);
}
