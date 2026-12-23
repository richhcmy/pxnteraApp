/* Al pulsar el icono se abre (o se enfoca) Haxball; el menu esta en Ajustes de Haxball. */
chrome.action.onClicked.addListener(async () => {
  const tabs = await chrome.tabs.query({ url: '*://*.haxball.com/*' });
  if (tabs.length) {
    await chrome.tabs.update(tabs[0].id, { active: true });
    await chrome.windows.update(tabs[0].windowId, { focused: true });
  } else {
    chrome.tabs.create({ url: 'https://www.haxball.com/play' });
  }
});
