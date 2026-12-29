// Contact form configuration.
// The form posts to Web3Forms (free, works on static hosting).
// 1. Get a free access key at https://web3forms.com (enter pkannega@purdue.edu; the key arrives by email).
// 2. Paste it below. Until then, the form falls back to opening the visitor's email app (mailto).
export const WEB3FORMS_ACCESS_KEY = 'YOUR_WEB3FORMS_ACCESS_KEY';

export const formEnabled = !WEB3FORMS_ACCESS_KEY.startsWith('YOUR_');
