export async function requireIsolatedApi(allowProxy = false) {
  const base = process.env.QA_API_URL || 'http://localhost:4000/api/v1';
  if (!process.env.MONGODB_URI?.startsWith('mongodb://127.0.0.1')) throw Error('Set the disposable local MongoDB URI before running synthetic browser tests.');
  if (!allowProxy && base !== 'http://localhost:4000/api/v1') throw Error('This suite requires the isolated API on port 4000.');
  const health = await fetch(base + '/health').then(response => response.json());
  if (health.isolatedTest !== true) throw Error('Synthetic tests require an isolated QA API. The Atlas review server cannot receive test fixtures.');
  return base;
}
