'use strict';

const PhishGuard = require('../engine.js');

// 60-case evaluation benchmark: 40 diverse scams + 20 tricky benign messages/URLs
const BENCHMARK = [
  // --- 40 SCAM / PHISHING CASES (expected: Medium or High, score >= 25) ---
  { id: 'S01', label: 'scam', mode: 'message', text: PhishGuard.samples.phishing },
  { id: 'S02', label: 'scam', mode: 'message', text: PhishGuard.samples.arrest },
  { id: 'S03', label: 'scam', mode: 'message', text: PhishGuard.samples.app },
  { id: 'S04', label: 'scam', mode: 'message', text: 'Thomas, we came across a parcel from March pending for you. Kindly claim ownership and schedule for delivery here: [link omitted]' },
  { id: 'S05', label: 'scam', mode: 'message', text: "Hey Kathleen, this is Todd from Fedex. I've tried to deliver your item twice, but to no avail. Can you please schedule here: az5tz[.]com/kMH0Lb4ZdI" },
  { id: 'S06', label: 'scam', mode: 'message', text: 'USPS: Your package delivery failed because of an address issue. Update your shipping details using the link in this message to reschedule delivery.' },
  { id: 'S07', label: 'scam', mode: 'message', text: 'This is the CBI. Your Aadhaar has been linked to money laundering. You are under digital arrest and must remain on video call. Transfer money to a safe account immediately.' },
  { id: 'S08', label: 'scam', mode: 'message', text: 'Dear customer your SBI YONO account is blocked today. Call customer care 9876543210 immediately to update PAN and KYC.' },
  { id: 'S09', label: 'scam', mode: 'message', text: 'Your electricity will be disconnected tonight at 9:30 PM because bill was not updated. Call officer 9123456789 immediately.' },
  { id: 'S10', label: 'scam', mode: 'message', text: 'Congratulations! You won ₹4,999 cashback on PhonePe. Enter your UPI PIN to receive money in your bank account.' },
  { id: 'S11', label: 'scam', mode: 'message', text: 'Earn ₹3000-8000 daily from home by liking YouTube videos. Contact HR on Telegram now.' },
  { id: 'S12', label: 'scam', mode: 'message', text: 'V.e.r.i.f.y y0ur O-T-P and password immediately or your HDFC account will be suspended.' },
  { id: 'S13', label: 'scam', mode: 'message', text: 'आपका खाता बंद होने वाला है, तुरंत ओटीपी शेयर करें और AnyDesk install करें' },
  { id: 'S14', label: 'scam', mode: 'message', text: 'NCB officer speaking: a parcel with illegal drugs in your name was seized at customs. Stay on video call and do not tell your family.' },
  { id: 'S15', label: 'scam', mode: 'message', text: 'Download Traffic-Challan-Notice.apk and allow Accessibility Service to view your fine receipt.' },
  { id: 'S16', label: 'scam', mode: 'message', text: 'India Post: Your parcel is on hold due to incomplete address. Pay ₹25 redelivery fee at https://indiapost-track.xyz/pay' },
  { id: 'S17', label: 'scam', mode: 'message', text: 'Your Netflix subscription failed. Update your card details within 2 hours at https://netflix-billing-update.top/login' },
  { id: 'S18', label: 'scam', mode: 'message', text: 'Install TeamViewer QuickSupport and share the 9-digit code so our bank officer can verify your refund.' },
  { id: 'S19', label: 'scam', mode: 'message', text: 'डिजिटल अरेस्ट वारंट जारी हुआ है। तुरंत पैसे ट्रांसफर करें।' },
  { id: 'S20', label: 'scam', mode: 'message', text: 'Scan QR code to receive ₹2,500 OLX payment directly into your account.' },
  { id: 'S21', label: 'scam', mode: 'url', text: 'https://paypal.com.account-check.example/login' },
  { id: 'S22', label: 'scam', mode: 'url', text: 'https://p\u0430ypal.com/login' },
  { id: 'S23', label: 'scam', mode: 'url', text: 'https://paypa1.com/verify' },
  { id: 'S24', label: 'scam', mode: 'url', text: 'https://sbi-kyc-update.co.in/login' },
  { id: 'S25', label: 'scam', mode: 'url', text: 'https://secure-hdfcbank.vercel.app/kyc' },
  { id: 'S26', label: 'scam', mode: 'url', text: 'https://amazon-prize.workers.dev/claim' },
  { id: 'S27', label: 'scam', mode: 'url', text: 'https://192.168.1.45/sbi/login.php' },
  { id: 'S28', label: 'scam', mode: 'url', text: 'https://google.com@evil-login.xyz/auth' },
  { id: 'S29', label: 'scam', mode: 'url', text: 'https://example.org/auth?next=https://evil-stealer.xyz/login&otp=1234' },
  { id: 'S30', label: 'scam', mode: 'url', text: 'https://xn--pypal-4ve.com/signin' },
  { id: 'S31', label: 'scam', mode: 'url', text: 'https://micros0ft-support.online/verify' },
  { id: 'S32', label: 'scam', mode: 'url', text: 'https://whatsaapp-web.xyz/qr' },
  { id: 'S33', label: 'scam', mode: 'url', text: 'https://files.example.com/downloads/KYC-update.apk' },
  { id: 'S34', label: 'scam', mode: 'url', text: 'https://bit.ly/3xK9mZp' },
  { id: 'S35', label: 'scam', mode: 'url', text: 'https://secure-account-verification.click/login' },
  { id: 'S36', label: 'scam', mode: 'message', text: 'Your PAN card is not linked with Aadhaar. Update today or bank account will be frozen: http://pan-aadhaar-link.site/update' },
  { id: 'S37', label: 'scam', mode: 'message', text: 'Hi, your Amazon order is waiting at warehouse. Confirm your address and pay ₹49 shipping at https://amzn-redelivery.shop/track' },
  { id: 'S38', label: 'scam', mode: 'message', text: 'Enforcement Directorate notice: your bank accounts will be seized today unless you deposit verification funds.' },
  { id: 'S39', label: 'scam', mode: 'message', text: 'Disable Google Play Protect to install the new SBI Rewardz app: https://cdn.example.xyz/sbi-rewardz.apk' },
  { id: 'S40', label: 'scam', mode: 'message', text: 'URGENT: Final warning! Submit your CVV and ATM PIN to avoid card deactivation.' },
  { id: 'S41', label: 'scam', mode: 'message', text: 'Hello, This is President Joan T. A. Gabel, the president of the University of Minnesota . I am sending this messages with my private number and it is needed to be treated with urgency. Kindly leave a message once you see this message. Thanks' },

  // --- 20 TRICKY BENIGN MESSAGES & OFFICIAL URLS (expected: Low, score < 25) ---
  { id: 'B01', label: 'benign', mode: 'message', text: PhishGuard.samples.benign },
  { id: 'B02', label: 'benign', mode: 'message', text: 'Never share your OTP, PIN, or password with anyone, even if they claim to be from your bank.' },
  { id: 'B03', label: 'benign', mode: 'message', text: '482910 is your OTP for HDFC Bank transaction of INR 1,200 at Swiggy. Do not share this OTP with anyone.' },
  { id: 'B04', label: 'benign', mode: 'message', text: 'Your SBI A/c X1234 is debited by Rs 500.00 on 22-Dec. Info: Amazon. If not done by you, call 1800111109.' },
  { id: 'B05', label: 'benign', mode: 'message', text: 'Your FedEx package 789456123 was delivered today at 2:15 PM. Thank you for shipping with us!' },
  { id: 'B06', label: 'benign', mode: 'message', text: 'Hey, are we still meeting for coffee at 5 PM near MG Road?' },
  { id: 'B07', label: 'benign', mode: 'message', text: 'Reminder: Your electricity bill of Rs 1,450 is due on 28 Dec. You can pay via your preferred app.' },
  { id: 'B08', label: 'benign', mode: 'message', text: 'Beware of digital arrest scams. Police never conduct arrests over video calls.' },
  { id: 'B09', label: 'benign', mode: 'message', text: 'Avoid installing APK files sent over WhatsApp or Telegram.' },
  { id: 'B10', label: 'benign', mode: 'message', text: 'Your IRCTC ticket PNR 4512890123 is confirmed for 25 Dec. Have a safe journey!' },
  { id: 'B11', label: 'benign', mode: 'message', text: 'Hi team, I uploaded the final project report PDF to the shared folder.' },
  { id: 'B12', label: 'benign', mode: 'message', text: 'Thank you for shopping on Amazon.in! Your order #402-1234567 has been shipped.' },
  { id: 'B13', label: 'benign', mode: 'url', text: 'https://www.paypal.com/signin' },
  { id: 'B14', label: 'benign', mode: 'url', text: 'https://accounts.google.com/signin' },
  { id: 'B15', label: 'benign', mode: 'url', text: 'https://onlinesbi.sbi/' },
  { id: 'B16', label: 'benign', mode: 'url', text: 'https://www.amazon.in/dp/B09G9BL5CP' },
  { id: 'B17', label: 'benign', mode: 'url', text: 'https://cybercrime.gov.in/' },
  { id: 'B18', label: 'benign', mode: 'url', text: 'https://www.fedex.com/en-in/tracking.html' },
  { id: 'B19', label: 'benign', mode: 'url', text: 'https://en.wikipedia.org/wiki/Phishing' },
  { id: 'B20', label: 'benign', mode: 'url', text: 'https://github.com/trending' }
];

let tp = 0, fp = 0, tn = 0, fn = 0;
const failures = [];

for (const item of BENCHMARK) {
  const res = PhishGuard.analyze(item.text, item.mode);
  const predictedScam = res.score >= 25;
  const actualScam = item.label === 'scam';

  if (actualScam && predictedScam) tp++;
  else if (actualScam && !predictedScam) {
    fn++;
    failures.push({ ...item, score: res.score, level: res.level, expected: 'Medium/High (>=25)' });
  } else if (!actualScam && predictedScam) {
    fp++;
    failures.push({ ...item, score: res.score, level: res.level, expected: 'Low (<25)' });
  } else {
    tn++;
  }
}

const total = BENCHMARK.length;
const accuracy = ((tp + tn) / total) * 100;
const precision = tp + fp ? (tp / (tp + fp)) * 100 : 100;
const recall = tp + fn ? (tp / (tp + fn)) * 100 : 100;
const f1 = precision + recall ? (2 * precision * recall) / (precision + recall) : 0;
const fpr = fp + tn ? (fp / (fp + tn)) * 100 : 0;

console.log('=== PhishGuard 60-Case Benchmark Results ===');
console.log(`Total: ${total} | TP: ${tp} | TN: ${tn} | FP: ${fp} | FN: ${fn}`);
console.log(`Accuracy:  ${accuracy.toFixed(1)}%`);
console.log(`Precision: ${precision.toFixed(1)}%`);
console.log(`Recall:    ${recall.toFixed(1)}%`);
console.log(`F1-Score:  ${f1.toFixed(1)}%`);
console.log(`FPR:       ${fpr.toFixed(1)}%`);

if (failures.length) {
  console.log('\nMisclassified cases:');
  for (const f of failures) {
    console.log(`- [${f.id}] (${f.label}) got score=${f.score} (${f.level}), expected ${f.expected}: ${f.text}`);
  }
  process.exitCode = 1;
} else {
  console.log('\nZERO misclassifications across all 60 cases!');
}
