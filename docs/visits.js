(() => {
  const endpoint = document.currentScript?.dataset.endpoint;
  if (
    !endpoint ||
    location.origin !== "https://slai-aitp-team.github.io" ||
    !/^\/VisualFD-27K\/(index\.html)?$/.test(location.pathname) ||
    navigator.doNotTrack === "1" ||
    navigator.globalPrivacyControl ||
    navigator.webdriver
  )
    return;

  function record() {
    if (document.visibilityState !== "visible") return;
    document.removeEventListener("visibilitychange", record);
    const host = document.referrer ? new URL(document.referrer).hostname : "";
    const source = !host
      ? "direct"
      : /(^|\.)github\.com$/.test(host)
        ? "github"
        : /(^|\.)huggingface\.co$/.test(host)
          ? "huggingface"
          : /(^|\.)arxiv\.org$/.test(host)
            ? "arxiv"
            : /(^|\.)(google|bing|baidu|duckduckgo)\./.test(host)
              ? "search"
              : "other";
    fetch(endpoint + "?source=" + source, {
      method: "POST",
      credentials: "omit",
      referrerPolicy: "no-referrer",
      keepalive: true,
    }).catch(() => {});
  }
  document.addEventListener("visibilitychange", record);
  record();
})();
