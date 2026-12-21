/* Same-origin proxy. No Google credentials, spreadsheet IDs or secrets here. */
window.VU_RPC = async function (action, payload = {}) {
  const abort = new AbortController();
  const timeout = setTimeout(() => abort.abort(), 100000);
  try {
    const response = await fetch(new URL('api/store', document.baseURI), {
      method: 'POST',
      credentials: 'omit',
      cache: 'no-store',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({action, payload}),
      signal: abort.signal
    });
    const result = await response.json().catch(() => null);
    if (!response.ok || !result || result.ok !== true) {
      throw new Error(result?.error || 'The store service is unavailable. Try again shortly.');
    }
    return result.data;
  } catch (error) {
    if (error.name === 'AbortError') throw new Error('The store took too long to respond. Check your order history before trying again.');
    throw error;
  } finally {
    clearTimeout(timeout);
  }
};
