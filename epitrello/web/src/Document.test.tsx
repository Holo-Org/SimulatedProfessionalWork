// @vitest-environment node
import { renderToString } from "@solidjs/web";
import { expect, test } from "vitest";
import Document from "./Document";

test("the document is in English, titled EpiTrello, and holds the page", () => {
	const html = renderToString(() => (
		<Document>
			<p>The page</p>
		</Document>
	));
	expect(html).toMatch(/^<html lang="en"/);
	expect(html).toContain("<title>EpiTrello</title>");
	expect(html).toMatch(/<body[^>]*><p[^>]*>The page<\/p><\/body>/);
});
