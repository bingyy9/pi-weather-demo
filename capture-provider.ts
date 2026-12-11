import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

// Load explicitly for a dedicated debug run. Never logs authentication headers.
export default function captureProvider(pi: ExtensionAPI) {
  let directory: string | undefined;
  let sequence = 0;

  pi.on("before_provider_request", (event, ctx) => {
    if (!directory) {
      const logs = join(ctx.cwd, "logs");
      mkdirSync(logs, { recursive: true });
      directory = mkdtempSync(join(logs, "weather-api-"));
    }
    const name = `request-${String(++sequence).padStart(2, "0")}.json`;
    writeFileSync(join(directory, name), `${JSON.stringify(event.payload, null, 2)}\n`, {
      mode: 0o600,
      flag: "wx",
    });
  });
}
