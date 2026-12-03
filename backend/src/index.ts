import { createApp } from "./app.js";
import { config } from "./config.js";
import { migrate } from "./migrate.js";

await migrate();

const app = createApp();

app.listen(config.port, () => {
  console.log(`[api] listening on http://localhost:${config.port}`);
});
