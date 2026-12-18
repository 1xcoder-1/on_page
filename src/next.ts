import type { NextConfig } from "next";
import {
  type OnpageOptions,
  sidecarAddress,
  startSidecarOnce,
} from "./server/server";
import { uploadsProxy } from "./shared/config";

export type { OnpageOptions } from "./server/server";

type ConfigFunction = (
  phase: string,
  context: { defaultConfig: NextConfig }
) => NextConfig | Promise<NextConfig>;

export function withOnpage<T extends NextConfig | ConfigFunction>(
  config: T,
  options: OnpageOptions = {}
): T {
  if (process.env.NODE_ENV !== "development") {
    return config;
  }

  const root = process.cwd();
  const { url, token } = sidecarAddress(root);
  void startSidecarOnce(root, options);

  const proxy = uploadsProxy(url, options);

  const withUploads = (resolved: NextConfig): NextConfig => {
    const rewrites = resolved.rewrites;
    if (!proxy) {
      return resolved;
    }
    return {
      ...resolved,
      rewrites: async () => {
        const existing =
          typeof rewrites === "function" ? await rewrites() : rewrites;
        if (Array.isArray(existing)) {
          return [...existing, proxy];
        }
        return {
          ...existing,
          afterFiles: [...(existing?.afterFiles ?? []), proxy],
        };
      },
    };
  };

  const withEnv = (resolved: NextConfig): NextConfig =>
    withUploads({
      ...resolved,
      env: {
        ...resolved.env,
        NEXT_PUBLIC_ONPAGE_TOKEN: token,
        NEXT_PUBLIC_ONPAGE_URL: url,
      },
    });

  if (typeof config === "function") {
    return (async (phase: string, context: { defaultConfig: NextConfig }) =>
      withEnv(await config(phase, context))) as T;
  }
  return withEnv(config) as T;
}
