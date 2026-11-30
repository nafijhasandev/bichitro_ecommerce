// Starts the local storefront and demo API with one command, reusing them if active.
const { spawn } = require("node:child_process");
const path = require("node:path");
const { setTimeout: delay } = require("node:timers/promises");

const root = path.resolve(__dirname, "..");
const storefrontUrl = "http://127.0.0.1:3100";
const apiUrl = "http://127.0.0.1:8200";

async function probe(url, timeout = 5000) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(timeout) });
    return { status: response.status, body: await response.text() };
  } catch { return null; }
}

function isDemoApi(response) {
  if (response?.status !== 200) return false;
  try {
    return JSON.parse(response.body).status === "demo";
  } catch {
    return false;
  }
}

async function main() {
  const [web, api] = await Promise.all([probe(storefrontUrl), probe(`${apiUrl}/health`)]);
  const webIsOurs = Boolean(web?.body.includes('data-storefront="bichitra-shop"') || web?.body.includes("AI Shop"));
  const webIsDemo = webIsOurs && (web.body.includes('data-storefront-mode="demo"') || web.body.includes("Demo preview · No real payment is charged"));
  const apiIsOurs = isDemoApi(api);
  if (web && !webIsOurs || api && !apiIsOurs) {
    console.error("Preview port 3100 or 8200 is in use by another service. Close that service, then retry.");
    process.exitCode = 1;
    return;
  }
  if (webIsOurs && !webIsDemo) {
    console.error("Port 3100 is running the regular storefront. Stop that frontend and run npm run preview to connect to the demo API.");
    process.exitCode = 1;
    return;
  }
  if (webIsDemo && apiIsOurs) {
    if (!isDemoApi(await probe(`${storefrontUrl}/api/health`))) {
      console.error("The demo API is running, but the storefront can’t reach it. Restart the storefront with npm run preview.");
      process.exitCode = 1;
      return;
    }
    console.log("বিচিত্রShop. is already running at http://localhost:3100");
    return;
  }

  const children = [];
  if (!apiIsOurs) children.push(spawn(process.execPath, [path.join(__dirname, "mock-api.cjs")], {
    cwd: root, stdio: "inherit",
    env: { ...process.env, MOCK_PORT: "8200", MOCK_FRONTEND_ORIGIN: "http://localhost:3100" },
  }));
  if (!webIsOurs) children.push(spawn(process.execPath, [path.join(root, "node_modules", "next", "dist", "bin", "next"),
    "dev", "--hostname", "127.0.0.1", "--port", "3100"], {
    cwd: root, stdio: "inherit",
    env: { ...process.env, NEXT_PUBLIC_API_URL: "/api", API_PROXY_URL: "http://127.0.0.1:8200", NEXT_PUBLIC_DEMO_MODE: "true" },
  }));

  let stopping = false;
  function stop(code = 0) {
    if (stopping) return;
    stopping = true;
    for (const child of children) if (!child.killed) child.kill();
    process.exitCode = code;
  }
  for (const child of children) {
    child.on("error", (error) => { console.error(error); stop(1); });
    child.on("exit", (code) => { if (!stopping) stop(code || 1); });
  }
  process.on("SIGINT", () => stop());
  process.on("SIGTERM", () => stop());
  for (let attempt = 0; attempt < 20 && !stopping; attempt++) {
    if (isDemoApi(await probe(`${storefrontUrl}/api/health`, 2500))) {
      console.log("বিচিত্রShop. preview: http://localhost:3100 — keep this terminal running.");
      return;
    }
    await delay(500);
  }
  if (!stopping) {
    console.error("The storefront couldn’t connect to its demo API.");
    stop(1);
  }
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
