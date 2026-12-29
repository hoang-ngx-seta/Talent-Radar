import './favicon.js';
import './appearance.js';
if (new URLSearchParams(location.search).get('design') === 'previous')
  import('./previous/main.jsx');
else import('./main.jsx');
