// Address of the FastAPI backend, which provides ALL content (text, links, images, video).
//
// On your own computer the local backend serves the site, so the address stays empty.
// If the hosted backend moves, change the address here and in connect-src, img-src and
// media-src in the Content-Security-Policy tag of index.html.
window.PORTFOLIO_CONFIG = {
  apiBase: ['localhost', '127.0.0.1'].includes(location.hostname) ? '' : 'https://rim-portfolio-api.onrender.com',
};
