import { Router } from "./router";

export default function App() {
	return <Router>{(props) => <main>{props.children}</main>}</Router>;
}
