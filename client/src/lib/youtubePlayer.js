const SCRIPT_ATTR = 'data-sift-youtube-api';
let apiPromise = null;

export function loadYouTubeApi() {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.reject(new Error('YouTube player is not available.'));
  }
  if (window.YT && typeof window.YT.Player === 'function') {
    return Promise.resolve(window.YT);
  }
  if (apiPromise) {
    return apiPromise;
  }
  apiPromise = new Promise((resolve, reject) => {
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof previous === 'function') {
        previous();
      }
      if (window.YT && typeof window.YT.Player === 'function') {
        resolve(window.YT);
      } else {
        apiPromise = null;
        reject(new Error('YouTube player could not load.'));
      }
    };
    let script = document.querySelector(`script[${SCRIPT_ATTR}]`);
    if (!script) {
      script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.setAttribute(SCRIPT_ATTR, 'true');
      document.head.appendChild(script);
    }
    script.addEventListener(
      'error',
      () => {
        apiPromise = null;
        reject(new Error('YouTube player could not load.'));
      },
      { once: true },
    );
  });
  return apiPromise;
}
