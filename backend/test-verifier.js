const v = require('./src/services/verifier');
const norm = require('./src/utils/normalize');

const cases = [
  'Vaccines contain microchips - this is fake',
  'The Earth is flat',
  '5G causes COVID',
  'Water boils at 100 degrees Celsius at sea level'
];

console.log('=== TESTING VERIFIER WITH RULES ===\n');
cases.forEach(c => {
  const n = norm.normalize(c);
  const result = v.simpleVerifier(c, n);
  console.log(`Input: ${c}`);
  console.log(`Normalized: ${n}`);
  console.log(`Result: ${JSON.stringify(result, null, 2)}`);
  console.log('---\n');
});
