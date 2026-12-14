// The same rule the game applies: no control or direction characters, at most 12 characters.
const HIDDEN = /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g;
const cleanName = v => (typeof v === 'string' ? [...v.slice(0, 200).replace(HIDDEN, '').trim()].slice(0, 12).join('') : '');
module.exports = { cleanName };
