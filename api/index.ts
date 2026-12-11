import type { IncomingMessage, ServerResponse } from "node:http";

type ExpressHandler = (req: IncomingMessage, res: ServerResponse) => unknown;
let cachedApp: ExpressHandler | null = null;

export default function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  return new Promise<void>((resolve) => {
    const done = () => resolve();
    res.once("finish", done);
    res.once("close", done);

    (async () => {
      try {
        if (!cachedApp) {
          const mod = await import("../backend/server.js");
          cachedApp = (mod.default || mod.app) as ExpressHandler;
        }
        cachedApp(req, res);
      } catch (err) {
        console.error("[vercel-api] Startup/dispatch error:", err);
        if (!res.headersSent) {
          res.statusCode = 500;
          res.setHeader("Content-Type", "application/json; charset=utf-8");
          res.end(
            JSON.stringify({
              error: err instanceof Error ? `API startup error: ${err.message}` : "API serverless startup error.",
            })
          );
        }
        done();
      }
    })();
  });
}
