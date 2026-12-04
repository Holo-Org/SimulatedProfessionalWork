import { app } from "./app";

app.listen(Number(process.env.PORT ?? 3000));

console.log(`EpiTrello's server is listening on ${app.server?.url}`);
