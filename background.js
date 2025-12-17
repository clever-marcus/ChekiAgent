chrome.runtime.onMessage.addListener(async (msg) => {
  if (msg.action === "START_PITCH") {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["content.js"]
    });
  }
});
