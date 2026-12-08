// Address of the FastAPI backend, which provides ALL content (text, links, images, video).
//
// Leave empty when the backend serves this website itself (same address).
// If the site is hosted elsewhere (e.g. GitHub Pages), put the backend address here,
// for example 'https://my-portfolio-api.onrender.com', and add that same address to
// connect-src, img-src and media-src in the Content-Security-Policy tag of index.html.
window.PORTFOLIO_CONFIG = {
  apiBase: 'https://rim-portfolio-api.onrender.com',
};
