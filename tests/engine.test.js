'use strict';

const assert = require('assert');
const PhishGuard = require('../engine.js');

let passed = 0;
function test(name, fn) {
  try {
    fn();
    passed++;
    console.log(`PASS: ${name}`);
  } catch (err) {
    console.error(`FAIL: ${name}`);
    console.error(err);
    process.exitCode = 1;
  }
}

// 1. PDF Unit Test Case 1: Phishing example -> High risk (100)
test('UTC-1: Phishing sample scores High (100)', () => {
  const res = PhishGuard.analyze(PhishGuard.samples.phishing, 'message');
  assert.strictEqual(res.level, 'High');
  assert.strictEqual(res.score, 100);
  assert.ok(res.rules.find((r) => r.id === 'request').matched);
  assert.ok(res.rules.find((r) => r.id === 'urgency').matched);
  assert.ok(res.rules.find((r) => r.id === 'url').matched);
});

// 2. PDF Unit Test Case 2: Everyday message -> Low risk (0)
test('UTC-2: Benign sample scores Low (0)', () => {
  const res = PhishGuard.analyze(PhishGuard.samples.benign, 'message');
  assert.strictEqual(res.level, 'Low');
  assert.strictEqual(res.score, 0);
});

// 3. PDF Unit Test Case 3: Empty input throws validation error
test('UTC-3: Empty input throws clear error', () => {
  assert.throws(() => PhishGuard.analyze('   ', 'message'), /Paste a message or link/);
});

// 4. PDF Integration Test Case 1: Digital arrest example -> High risk (>= 95)
test('ITC-1: Digital arrest sample scores High', () => {
  const res = PhishGuard.analyze(PhishGuard.samples.arrest, 'message');
  assert.strictEqual(res.level, 'High');
  assert.ok(res.score >= 95, `Expected >= 95, got ${res.score}`);
  assert.strictEqual(res.intent.category, 'Digital Arrest / Authority Coercion');
});

// 5. PDF System Test Case 1: Fake PayPal URL in URL mode -> High risk (100)
test('STC-1: Fake PayPal link in URL mode scores High (100)', () => {
  const res = PhishGuard.analyze('https://paypal.com.account-check.example/login', 'url');
  assert.strictEqual(res.level, 'High');
  assert.strictEqual(res.score, 100);
  assert.strictEqual(res.urls[0].registeredDomain, 'account-check.example');
});

// 6. PDF System Test Case 2: APK lure example -> High risk (>= 90)
test('STC-2: App scam sample scores High (>= 90)', () => {
  const res = PhishGuard.analyze(PhishGuard.samples.app, 'message');
  assert.strictEqual(res.level, 'High');
  assert.ok(res.score >= 90, `Expected >= 90, got ${res.score}`);
  assert.ok(res.rules.find((r) => r.id === 'install').matched);
});

// 7. PDF System Test Case 3: Parcel examples -> Medium or High warning
test('STC-3: Parcel examples trigger warning (Medium/High)', () => {
  const parcel1 =
    'Thomas, we came across a parcel from March pending for you. Kindly claim ownership and schedule for delivery here: [link omitted]';
  const parcel2 =
    "Hey Kathleen, this is Todd from Fedex. I've tried to deliver your item twice, but to no avail. Can you please schedule here: az5tz[.]com/kMH0Lb4ZdI";
  const parcel3 =
    'USPS: Your package delivery failed because of an address issue. Update your shipping details using the link in this message to reschedule delivery.';

  const r1 = PhishGuard.analyze(parcel1, 'message');
  const r2 = PhishGuard.analyze(parcel2, 'message');
  const r3 = PhishGuard.analyze(parcel3, 'message');

  assert.ok(r1.score >= 50 && (r1.level === 'Medium' || r1.level === 'High'));
  assert.ok(r2.score >= 50 && (r2.level === 'Medium' || r2.level === 'High'));
  // Brand-link mismatch (FedEx vs az5tz.com) + high entropy should be caught on parcel2
  assert.ok(r2.urls.length === 1 && r2.urls[0].wasDefanged);
  assert.ok(r2.urls[0].flags.some((f) => f.includes('Mismatch with FedEx')));
  assert.ok(r3.score >= 50 && (r3.level === 'Medium' || r3.level === 'High'));
});

// 8. Reference [5] Ji et al. 2025: Homoglyph & typosquatting detection
test('Reference [5]: Detects Cyrillic homoglyphs and typosquatting', () => {
  // Cyrillic 'а' (\u0430) in pаypal.com
  const res = PhishGuard.analyze('https://p\u0430ypal.com/login', 'url');
  assert.ok(res.score >= 60, `Expected >= 60, got ${res.score}`);
  assert.ok(res.rules.find((r) => r.id === 'url').evidence.some((e) => e.includes('Lookalike Unicode')));

  const typo = PhishGuard.analyze('https://paypa1.com/verify', 'url');
  assert.ok(typo.score >= 60, `Expected >= 60 for typosquatting, got ${typo.score}`);
});

// 9. Reference [12]/[14]: Open redirect & sensitive query params
test('Reference [12]/[14]: Detects open redirect and sensitive query params', () => {
  const res = PhishGuard.analyze('https://example.org/auth?next=https://evil-stealer.xyz/login&otp=1234', 'url');
  assert.ok(res.score >= 60);
  assert.ok(res.urls[0].flags.some((f) => f.includes('Open redirect')));
  assert.ok(res.urls[0].flags.includes('Sensitive query params'));
});

// 10. Reference [15] DREBIN + Section 8.2 Hindi/Hinglish support
test('Reference [15] & Hindi/Hinglish: Detects risky Android permissions and Hindi scam cues', () => {
  const res = PhishGuard.analyze(
    'आपका खाता बंद होने वाला है, तुरंत ओटीपी शेयर करें और AnyDesk install करें Accessibility Service allow करें',
    'message'
  );
  assert.strictEqual(res.level, 'High');
  assert.ok(res.rules.find((r) => r.id === 'request').matched);
  assert.ok(res.rules.find((r) => r.id === 'urgency').matched);
  assert.ok(res.rules.find((r) => r.id === 'install').matched);
});

// 11. Defensive advice sentences are not false-positived
test('Defensive advice sentences do not trigger false positives', () => {
  const res = PhishGuard.analyze(
    'Never share your OTP or password with anyone. Avoid clicking unknown links.',
    'message'
  );
  assert.strictEqual(res.score, 0);
  assert.strictEqual(res.level, 'Low');
});

console.log(`\nAll ${passed} tests completed.`);
