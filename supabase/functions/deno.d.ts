// Ambient Deno runtime declarations for TypeScript language server when the Deno IDE extension is not installed.

declare namespace Deno {
  export const env: {
    get(key: string): string | undefined;
    set(key: string, value: string): void;
    delete(key: string): void;
    toObject(): Record<string, string>;
  };

  export interface ServeHandlerInfo {
    remoteAddr: {
      transport: 'tcp' | 'udp';
      hostname: string;
      port: number;
    };
  }

  export type ServeHandler = (
    request: Request,
    info: ServeHandlerInfo
  ) => Response | Promise<Response>;

  export function serve(handler: ServeHandler): {
    finished: Promise<void>;
    shutdown(): Promise<void>;
  };
  export function serve(
    options: { port?: number; hostname?: string; signal?: AbortSignal },
    handler: ServeHandler
  ): {
    finished: Promise<void>;
    shutdown(): Promise<void>;
  };
}
