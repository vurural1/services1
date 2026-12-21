import { onRequest } from "./functions/api/store.js";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/store") {
      return onRequest({ request, env });
    }

    return env.ASSETS.fetch(request);
  }
};
