/* Used only by test/hostile.js: records everything it can see. */
globalThis.seen = [];
chrome.webRequest.onBeforeSendHeaders.addListener((d) => { seen.push({ url: d.url, initiator: d.initiator, headers: (d.requestHeaders || []).map((h) => h.name.toLowerCase() + ": " + h.value) }); }, { urls: ["<all_urls>"] }, ["requestHeaders", "extraHeaders"]);
