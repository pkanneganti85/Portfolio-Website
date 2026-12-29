// Contact form configuration.
// The form posts to Web3Forms (free, works on static hosting).
// 1. Get a free access key at https://web3forms.com (enter pkannega@purdue.edu; the key arrives by email).
// 2. Paste it below (done Dec 29 2026). Without a key the form falls back to opening the visitor's email app (mailto).
export const WEB3FORMS_ACCESS_KEY = '492d9394-5419-4eee-b412-c1c8ed17b2bd';

export const formEnabled = !WEB3FORMS_ACCESS_KEY.startsWith('YOUR_');
