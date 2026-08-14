const fc = require('fast-check');
const keys = Object.keys(fc);
const filtered = keys.filter(k => k.includes('char') || k.includes('Char') || k.includes('ascii') || k.includes('Ascii') || k.includes('string') || k.includes('String') || k.includes('unicode') || k.includes('Unicode'));
console.log('Matching keys:', filtered.join(', '));
console.log('Has stringOf:', typeof fc.stringOf);
console.log('Has char16bits:', typeof fc.char16bits);
console.log('Has unicode:', typeof fc.unicode);
console.log('Has fullUnicode:', typeof fc.fullUnicode);
console.log('fc version:', require('./node_modules/fast-check/package.json').version);
