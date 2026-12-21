(function () {
  'use strict';
  const boot = document.getElementById('bootStatus');
  const text = document.getElementById('bootText');
  const retry = document.getElementById('bootRetry');
  async function start() {
    retry.hidden = true;
    text.textContent = 'Loading the store…';
    let data;
    try {
      data = await window.VU_RPC('getVUPublicCatalogue', {});
      if (!data || !Array.isArray(data.products) || !Array.isArray(data.categories) ||
          !data.settings || !data.content || !Array.isArray(data.reviews)) throw new Error('Invalid catalogue response.');
    } catch (error) {
      text.textContent = 'We could not load the store. ' + (error?.message || 'Please retry.');
      retry.hidden = false;
      return;
    }
    window.VU_DATA = {...data, images: {...window.VU_STATIC_IMAGES, ...data.images}};
    if (data.settings.SiteTitle) document.title = data.settings.SiteTitle;
    try {
      window.startVUStore();
      document.getElementById('storefront').hidden = false;
      // Observe photos again once containers are visible.
      boot.hidden = true;
    } catch (error) {
      text.textContent = 'The storefront could not start. Reload this page or contact the store.';
      retry.hidden = false;
      retry.onclick = () => location.reload();
    }
  }
  retry.onclick = start;
  start();
})();
