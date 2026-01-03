const request = require('supertest');

// Claims gathered from Snopes latest fact checks (Dec 3, 2025)
const claims = [
  "DNA testing proved Prince Harry isn't King Charles III's son",
  "False story about fire hoses running dry during 1963 Birmingham Civil Rights protests",
  "Scientists found fecal contamination in vape products"
];

async function run() {
  try {
    const app = require('../server');

    for (const text of claims) {
      console.log('---');
      console.log('Claim:', text);
      const res = await request(app)
        .post('/api/claims')
        .send({ text })
        .set('Accept', 'application/json')
        .timeout({ response: 5000, deadline: 10000 });

      console.log('Status:', res.statusCode);
      console.log('Response:', JSON.stringify(res.body, null, 2));
    }
  } catch (err) {
    console.error('Error running checks:', err);
    process.exit(1);
  }
}

run();
