import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();
const port = process.env.PORT || 3001;
const serverDirectory = path.dirname(fileURLToPath(import.meta.url));
const clientDist = path.join(serverDirectory, "..", "dist");

app.use(express.static(clientDist));
app.get("*", (_request, response) => {
  response.sendFile(path.join(clientDist, "index.html"));
});

app.listen(port, () => {
  console.log(`Taskflow app listening on http://localhost:${port}`);
});
