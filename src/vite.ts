import type { IncomingMessage, ServerResponse } from "node:http";
import path from "node:path";
import {
  type OnpageOptions,
  type Sidecar,
  sidecarAddress,
  startSidecarOnce,
} from "./server/server";
import { uploadsProxy } from "./shared/config";

export type { OnpageOptions } from "./server/server";

interface InjectedTag {
  children: string;
  injectTo: "head-prepend";
  tag: string;
}

export interface VitePlugin {
  apply: "serve";
  config: (config: {
    root?: string;
  }) => { define: Record<string, string> } | undefined;
  configureServer: (server: {
    middlewares: {
      use: (
        handler: (
          req: IncomingMessage,
          res: ServerResponse,
          next: () => void
        ) => void
      ) => void;
    };
  }) => void;
  name: string;
  transformIndexHtml: () => InjectedTag[];
}

export function onpage(options: OnpageOptions = {}): VitePlugin {
  let address: Sidecar | null = null;

  return {
    apply: "serve",
    config(config) {
      const root = path.resolve(process.cwd(), config.root ?? "");
      address = sidecarAddress(root);
      void startSidecarOnce(root, options);
      return {
        define: {
          "process.env.NEXT_PUBLIC_ONPAGE_OPEN": JSON.stringify("false"),
          "process.env.NEXT_PUBLIC_ONPAGE_TOKEN": JSON.stringify(address.token),
          "process.env.NEXT_PUBLIC_ONPAGE_URL": JSON.stringify(address.url),
        },
      };
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!address || !req.url) {
          next();
          return;
        }
        const proxy = uploadsProxy(address.url, options);
        const prefix = proxy?.source.replace(/:\w+\*?$/, "");
        if (!prefix || !req.url.startsWith(prefix)) {
          next();
          return;
        }
        fetch(`${address.url}${req.url}`)
          .then(async (upstream) => {
            res.statusCode = upstream.status;
            const type = upstream.headers.get("content-type");
            if (type) {
              res.setHeader("content-type", type);
            }
            const body = Buffer.from(await upstream.arrayBuffer());
            res.end(body);
          })
          .catch(() => {
            res.statusCode = 502;
            res.end();
          });
      });
    },
    name: "onpage",
    transformIndexHtml() {
      if (!address) {
        return [];
      }
      const config = {
        open: false,
        token: address.token,
        url: address.url,
      };
      return [
        {
          children: `globalThis.__onpage=${JSON.stringify(config)}`,
          injectTo: "head-prepend",
          tag: "script",
        },
      ];
    },
  };
}

export default onpage;
