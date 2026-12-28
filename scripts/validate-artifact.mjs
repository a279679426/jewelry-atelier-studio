import assert from "node:assert/strict";
import { Script } from "node:vm";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const projectRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
const workerPath = resolve(projectRoot, "dist/server/index.js");
const manifestPath = resolve(projectRoot, "dist/.openai/hosting.json");

JSON.parse(await readFile(manifestPath, "utf8"));
for (const file of ["index","studio-client","collection-request","gallery-batches","master-media","design-parameters"]) {
  assert.equal(await readFile(resolve(projectRoot, "dist/server", file+".js"), "utf8"),
    await readFile(resolve(projectRoot, "worker", file+".js"), "utf8"),
    "Stale build: " + file + ".js. Run npm run build.");
}

// Resolve the companion client module from the same generated server directory.
const moduleUrl = pathToFileURL(workerPath).href;
const workerModule = await import(moduleUrl);
assert.equal(
  typeof workerModule.default?.fetch,
  "function",
  `${pathToFileURL(workerPath)} must export default.fetch`,
);

const page = await workerModule.default.fetch(new Request("http://localhost/"), {});
assert.equal(page.status, 200);
const html = await page.text();
new Script(html.match(/<script>([\s\S]*?)<\/script>/)[1]);
assert.ok(html.includes("设计参数"));
console.log("Worker source, imports and embedded page script verified.");
