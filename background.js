chrome.runtime.onInstalled.addListener(async ({ reason }) => {
  if (reason === 'install') {
    await chrome.tabs.create({ url: chrome.runtime.getURL('demo/index.html') });
  }
});
