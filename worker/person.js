// ONE REWARD PER PERSON: the place for the UK mobile number check.
//
// issueReward() in rewards.js calls this right before a code is created. Nothing after it can refuse a claim
// except the database itself, so anything added here protects every code.
//
// To add it later:
//  1. Send a text with a one-time code and verify it on the server.
//  2. Add a migration: a `person` column on rewards with a UNIQUE index on (mode, person). Store a keyed hash
//     (hmac with a new secret), never the number itself.
//  3. Return { ok: false, error: '...' } here if the number isn't verified or has had a reward, otherwise
//     { ok: true, person: <hash> }, and save it in the INSERT.
//  4. Update pages/privacy.html and pages/terms.html before switching it on.
export async function checkPerson(/* env, request, data */) {
  return { ok: true };
}
