import type { FullConfig } from "@playwright/test";

export default async function ready(config: FullConfig) {
  const { baseURL } = config.projects[0].use;
  if (!baseURL) throw new Error("Missing demo URL");
  await waitForDioxusBuild(baseURL);
}

// dx serves a loading page with HTTP 200 while compiling. Its WebSocket sends
// the current build state on connection, then updates as the build progresses.
export async function waitForDioxusBuild(baseURL: string) {
  const url = new URL("/_dioxus/build_status", baseURL);
  url.protocol = url.protocol === "https:" ? "wss:" : "ws:";

  const socket = new WebSocket(url);
  const timer = setTimeout(() => socket.close(), 600_000);
  try {
    await new Promise<void>((resolve, reject) => {
      socket.onerror = () => reject(new Error(`Cannot connect to ${url}`));
      socket.onclose = () => reject(new Error(`${url} closed before Ready`));
      socket.onmessage = ({ data }) => {
        try {
          const status = JSON.parse(data);
          if (status.type === "Ready") resolve();
          if (status.type === "BuildError") reject(new Error(status.data.error));
        } catch (error) {
          reject(error);
        }
      };
    });
  } finally {
    clearTimeout(timer);
    socket.close();
  }
}
