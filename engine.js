/**
 * PhishGuard Threat Intelligence Engine
 * Pure, zero-dependency, isomorphic (Browser + Node.js) detection engine.
 *
 * Implements practical, explainable adaptations of techniques from the
 * PhishGuard Community Project Report literature survey:
 *  - Unicode normalization & homoglyph/evasion defense (Ji et al. 2025; Phishpedia 2021)
 *  - URL lexical, Shannon entropy & eTLD+1 analysis (URLNet 2018; PhishStorm 2014)
 *  - Dynamic brand-context consistency check (Liu et al. 2024; Know Your Phish 2015)
 *  - Attacker intention inference & threat taxonomy (PhishIntentionLLM 2025; Daoud et al. 2026)
 *  - N-gram template similarity (PhishSim 2022)
 *  - Explainable Android APK & permission lure analysis (DREBIN 2014)
 *  - Persuasion & AI-phishing social-engineering cues (Sivaneswaran et al. 2026)
 */
(function (root) {
  'use strict';

  const GROUPS = [
    {
      id: 'request',
      name: 'Sensitive information or payment',
      weight: 30,
      description: 'Requests to reveal passwords, OTPs, PINs, card details, or transfer money.'
    },
    {
      id: 'urgency',
      name: 'Urgency and pressure',
      weight: 20,
      description: 'Artificial deadlines, account-blocking threats, or pressure to act without thinking.'
    },
    {
      id: 'authority',
      name: 'Authority impersonation and threats',
      weight: 45,
      description: 'Police, CBI, customs, or government claims combined with arrest, legal, or secrecy coercion.'
    },
    {
      id: 'url',
      name: 'Deceptive URL indicators',
      weight: 25,
      description: 'Brand spoofing, lookalike characters, high-entropy links, IP hosts, or hidden redirects.'
    },
    {
      id: 'install',
      name: 'Risky application installation',
      weight: 40,
      description: 'APK sideloading, Play Protect disablement, dangerous permissions, or remote-access lures.'
    }
  ];

  const samples = {
    phishing:
      'URGENT: Your PayPal account will be blocked today. Verify your password and OTP now at https://paypal.com.account-check.example/login',
    arrest:
      'This is the CBI police department. You are under digital arrest. Transfer money to our verification account immediately. Do not tell your family.',
    app:
      'Install the attached KYC-update.apk immediately to prevent your account from being blocked. Disable Play Protect and enter your OTP to verify your account.',
    benign:
      'Hello everyone, our community project review is on Saturday at 10 AM in room 204. Please bring your presentation. Thank you!'
  };

  // Official domain allowlist for reference-based brand-context verification (Liu et al. 2024; Marchal et al. 2015)
  const BRANDS = {
    paypal: { label: 'PayPal', domains: ['paypal.com', 'paypal.me'] },
    google: { label: 'Google', domains: ['google.com', 'accounts.google.com', 'google.co.in', 'goo.gl'] },
    microsoft: { label: 'Microsoft', domains: ['microsoft.com', 'live.com', 'microsoftonline.com', 'outlook.com'] },
    amazon: { label: 'Amazon', domains: ['amazon.com', 'amazon.in', 'amzn.to'] },
    apple: { label: 'Apple', domains: ['apple.com', 'icloud.com'] },
    sbi: { label: 'State Bank of India (SBI)', domains: ['sbi.co.in', 'onlinesbi.sbi', 'sbi.bank.in', 'bank.sbi'] },
    hdfc: { label: 'HDFC Bank', domains: ['hdfcbank.com', 'hdfc.com'] },
    icici: { label: 'ICICI Bank', domains: ['icicibank.com'] },
    axisbank: { label: 'Axis Bank', domains: ['axisbank.com'] },
    paytm: { label: 'Paytm', domains: ['paytm.com', 'paytmbank.com'] },
    phonepe: { label: 'PhonePe', domains: ['phonepe.com'] },
    whatsapp: { label: 'WhatsApp', domains: ['whatsapp.com', 'whatsapp.net', 'wa.me'] },
    instagram: { label: 'Instagram', domains: ['instagram.com'] },
    facebook: { label: 'Facebook', domains: ['facebook.com', 'fb.com'] },
    fedex: { label: 'FedEx', domains: ['fedex.com'] },
    usps: { label: 'USPS', domains: ['usps.com'] },
    dhl: { label: 'DHL', domains: ['dhl.com'] },
    ups: { label: 'UPS', domains: ['ups.com'] },
    indiapost: { label: 'India Post', domains: ['indiapost.gov.in'] },
    bluedart: { label: 'Blue Dart', domains: ['bluedart.com'] },
    aadhaar: { label: 'UIDAI / Aadhaar', domains: ['uidai.gov.in', 'myaadhaar.uidai.gov.in'] },
    cybercrime: { label: 'Cybercrime Portal', domains: ['cybercrime.gov.in'] },
    irctc: { label: 'IRCTC', domains: ['irctc.co.in'] },
    epfo: { label: 'EPFO', domains: ['epfindia.gov.in'] }
  };

  const BRAND_TEXT_ALIASES = {
    'state bank': 'sbi',
    'sbi': 'sbi',
    'hdfc': 'hdfc',
    'icici': 'icici',
    'axis bank': 'axisbank',
    'paytm': 'paytm',
    'phonepe': 'phonepe',
    'paypal': 'paypal',
    'fedex': 'fedex',
    'usps': 'usps',
    'dhl': 'dhl',
    'ups': 'ups',
    'india post': 'indiapost',
    'indiapost': 'indiapost',
    'blue dart': 'bluedart',
    'bluedart': 'bluedart',
    'whatsapp': 'whatsapp',
    'amazon': 'amazon',
    'google': 'google',
    'microsoft': 'microsoft',
    'apple': 'apple',
    'instagram': 'instagram',
    'facebook': 'facebook',
    'aadhaar': 'aadhaar',
    'irctc': 'irctc',
    'epfo': 'epfo'
  };

  const SHORTENERS = new Set([
    'bit.ly', 'tinyurl.com', 't.co', 'shorturl.at', 'is.gd', 'rb.gy', 'ow.ly', 'cutt.ly', 'tiny.cc'
  ]);

  const HIGH_RISK_TLDS = new Set([
    'xyz', 'top', 'click', 'work', 'zip', 'mov', 'online', 'site', 'tk', 'ml', 'ga', 'cf', 'gq', 'icu', 'buzz', 'shop', 'rest', 'cam', 'cfd'
  ]);

  const FREE_HOST_SUFFIXES = [
    'vercel.app', 'netlify.app', 'workers.dev', 'pages.dev', 'web.app', 'firebaseapp.com',
    'blogspot.com', 'wordpress.com', 'wixsite.com', 'weebly.com', 'ngrok-free.app', 'trycloudflare.com', 'github.io'
  ];

  // Curated scam archetypes for PhishSim-inspired character 3-gram similarity
  const SCAM_TEMPLATES = [
    {
      id: 'digital_arrest',
      label: 'Digital Arrest / Law-Enforcement Coercion',
      text: 'cbi police cybercrime aadhaar linked to money laundering you are under digital arrest remain on video call transfer money to safe verification account do not tell family'
    },
    {
      id: 'parcel_smishing',
      label: 'Parcel / Delivery Redelivery Smishing',
      text: 'your package parcel delivery failed pending incomplete address issue kindly claim ownership update shipping details reschedule delivery here'
    },
    {
      id: 'kyc_apk',
      label: 'Banking KYC / Malicious APK Sideloading',
      text: 'install attached kyc update apk immediately prevent your account from being blocked disable play protect enter otp verify account'
    },
    {
      id: 'credential_phish',
      label: 'Urgent Account Suspension / Credential Phishing',
      text: 'urgent your account will be suspended blocked today verify your password otp pin security code immediately to restore access'
    },
    {
      id: 'utility_bill',
      label: 'Electricity / Utility Disconnection & Remote Access',
      text: 'your electricity power bill is unpaid connection will be disconnected tonight call officer install anydesk teamviewer quicksupport update'
    }
  ];

  // Cyrillic/Greek confusable characters commonly used in IDN homoglyph attacks (Ji et al. 2025)
  const HOMOGLYPH_MAP = {
    '\u0430': 'a', '\u0435': 'e', '\u043E': 'o', '\u0440': 'p', '\u0441': 'c',
    '\u0443': 'y', '\u0445': 'x', '\u0456': 'i', '\u0458': 'j', '\u04BB': 'h',
    '\u03B1': 'a', '\u03B5': 'e', '\u03BF': 'o', '\u03C1': 'p', '\u03B9': 'i'
  };

  function shannonEntropy(str) {
    if (!str || str.length === 0) return 0;
    const freq = Object.create(null);
    for (let i = 0; i < str.length; i++) {
      freq[str[i]] = (freq[str[i]] || 0) + 1;
    }
    let entropy = 0;
    const len = str.length;
    for (const ch in freq) {
      const p = freq[ch] / len;
      entropy -= p * Math.log2(p);
    }
    return Number(entropy.toFixed(2));
  }

  function levenshtein(a, b) {
    if (a === b) return 0;
    if (!a.length) return b.length;
    if (!b.length) return a.length;
    const dp = Array.from({ length: a.length + 1 }, (_, i) => i);
    for (let j = 1; j <= b.length; j++) {
      let prev = dp[0];
      dp[0] = j;
      for (let i = 1; i <= a.length; i++) {
        const temp = dp[i];
        dp[i] = Math.min(
          dp[i] + 1,
          dp[i - 1] + 1,
          prev + (a[i - 1] === b[j - 1] ? 0 : 1)
        );
        prev = temp;
      }
    }
    return dp[a.length];
  }

  function getRegisteredDomain(hostname) {
    const parts = hostname.toLowerCase().split('.').filter(Boolean);
    if (parts.length <= 2) return hostname;
    const secondLevelTLDs = new Set(['co', 'com', 'org', 'net', 'gov', 'ac', 'edu', 'nic', 'bank']);
    const last = parts[parts.length - 1];
    const secondLast = parts[parts.length - 2];
    if (last.length === 2 && secondLevelTLDs.has(secondLast) && parts.length >= 3) {
      return parts.slice(-3).join('.');
    }
    return parts.slice(-2).join('.');
  }

  function detectHomoglyphs(text) {
    const found = [];
    for (const ch of text) {
      if (HOMOGLYPH_MAP[ch]) {
        found.push(ch);
      }
    }
    return [...new Set(found)];
  }

  function normalizeConfusables(str) {
    let out = '';
    for (const ch of str) {
      out += HOMOGLYPH_MAP[ch] || ch;
    }
    return out;
  }

  function charNgrams(str, n = 3) {
    const clean = str.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
    const set = new Set();
    if (clean.length < n) {
      if (clean) set.add(clean);
      return set;
    }
    for (let i = 0; i <= clean.length - n; i++) {
      set.add(clean.slice(i, i + n));
    }
    return set;
  }

  function jaccardSimilarity(setA, setB) {
    if (!setA.size || !setB.size) return 0;
    let intersection = 0;
    for (const item of setA) {
      if (setB.has(item)) intersection++;
    }
    const union = setA.size + setB.size - intersection;
    return union === 0 ? 0 : intersection / union;
  }

  function computeTemplateSimilarity(text) {
    const inputGrams = charNgrams(text, 3);
    let best = { id: null, label: null, similarity: 0 };
    for (const tpl of SCAM_TEMPLATES) {
      const tplGrams = charNgrams(tpl.text, 3);
      const sim = jaccardSimilarity(inputGrams, tplGrams);
      if (sim > best.similarity) {
        best = { id: tpl.id, label: tpl.label, similarity: Number((sim * 100).toFixed(0)) };
      }
    }
    return best;
  }

  function isDomainOfBrand(host, brandKey) {
    const brand = BRANDS[brandKey];
    if (!brand) return false;
    return brand.domains.some((d) => host === d || host.endsWith('.' + d));
  }

  function isAnyRecognisedDomain(host) {
    return Object.values(BRANDS).some((b) =>
      b.domains.some((d) => host === d || host.endsWith('.' + d))
    );
  }

  function extractMentionedBrands(text) {
    const lower = text.toLowerCase();
    const found = new Set();
    for (const [alias, key] of Object.entries(BRAND_TEXT_ALIASES)) {
      const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (new RegExp(`\\b${escaped}\\b`, 'i').test(lower)) {
        found.add(key);
      }
    }
    return [...found];
  }

  function analyze(input, mode = 'message') {
    const raw = String(input || '').trim();
    if (!raw) throw new Error('Paste a message or link to begin.');
    if (raw.length > 10000) throw new Error('Please keep the input under 10,000 characters.');

    // Layer 1: Normalization & zero-width obfuscation check
    const hadZeroWidth = /[\u200B-\u200D\uFEFF]/.test(raw);
    const homoglyphs = detectHomoglyphs(raw);
    const normalized = raw.normalize('NFKC').replace(/[\u200B-\u200D\uFEFF]/g, '');
    const deobfuscated = normalizeConfusables(normalized);

    // Filter out defensive/advisory sentences ("Never share your OTP...")
    const active = deobfuscated
      .split(/(?<=[.!?\n])\s+/)
      .filter((s) => !/^\s*(?:never|do not|don't|avoid|beware|remember not to|if not done by you)\b/i.test(s))
      .join(' ');

    // Secondary evasion-normalized view (catches "O.T.P", "O-T-P", "0TP", "v e r i f y")
    const evasionClean = active
      .replace(/\b([a-z0-9])[.\-_ ](?=[a-z0-9]\b)/gi, '$1')
      .replace(/\b0tp\b/gi, 'otp')
      .replace(/\bp1n\b/gi, 'pin')
      .replace(/\bpassw0rd\b/gi, 'password');

    const matches = {};
    const highlights = []; // { text, groupId } for UI inline highlighting

    const add = (id, evidence, snippet = null) => {
      if (!matches[id]) matches[id] = [];
      if (!matches[id].includes(evidence)) matches[id].push(evidence);
      if (snippet && typeof snippet === 'string' && snippet.length >= 2) {
        highlights.push({ text: snippet, groupId: id });
      }
    };

    function detect(id, pattern) {
      const m = active.match(pattern) || evasionClean.match(pattern);
      if (m) add(id, m[0], m[0]);
    }

    if (hadZeroWidth) {
      add('url', 'Hidden zero-width characters detected (common filter-evasion technique)');
    }
    if (homoglyphs.length > 0) {
      add('url', `Lookalike Unicode characters (${homoglyphs.join(', ')}) used to imitate standard letters`);
    }

    // Layer 2: Multilingual (English + Hindi/Hinglish) Sensitive Request & Payment Detection
    detect(
      'request',
      /\b(?:share|send|enter|provide|confirm|verify|reveal|submit|give|bhejo|bataye|daale)\b[^.!?\n]{0,65}\b(?:otp|password|pin|cvv|card details|bank details|credentials|security code|upi pin|mpin)\b/i
    );
    detect(
      'request',
      /\b(?:transfer|send|pay|deposit|jama)\b[^.!?\n]{0,55}\b(?:money|funds|fee|fine|amount|rupees|payment|account|paise|₹|rs\.?|\$\d)\b/i
    );
    if (/(?:ओटीपी|पासवर्ड|पिन|खाता|रुपये|पैसे|ट्रांसफर)/.test(active)) {
      add('request', 'Sensitive banking or payment terms in Hindi script');
    }

    // Urgency & Pressure (English + Hinglish/Hindi)
    detect(
      'urgency',
      /\b(?:urgent|urgency|treated with urgency|matter of urgency|immediately|act now|right now|within \d+ (?:minutes?|hours?)|last warning|final warning|tonight|today only|account (?:will be |is )?(?:blocked|suspended|closed|frozen)|prevent your account from being blocked|turant|abhi)\b/i
    );
    if (/(?:तुरंत|खाता बंद|ब्लॉक|अंतिम चेतावनी)/.test(active)) {
      add('urgency', 'Urgent account-blocking warning in Hindi script');
    }

    // Authority Impersonation & Digital Arrest Coercion (English + Hindi)
    const authority = /\b(?:police|cbi|rbi|customs|government|cybercrime officer|enforcement directorate|ed|ncb|trai|income tax|court)\b/i;
    const threat = /\b(?:arrest|warrant|criminal case|jail|custody|transfer money|verification account|safe account|seize|freeze)\b/i;
    if (authority.test(active) && threat.test(active)) {
      const aMatch = active.match(authority)[0];
      const tMatch = active.match(threat)[0];
      add('authority', `${aMatch} + ${tMatch}`, aMatch);
      highlights.push({ text: tMatch, groupId: 'authority' });
    }
    if (/\b(?:you are|you're|placed|under|face)\b[^.!?\n]{0,30}\bdigital arrest\b/i.test(active)) {
      add('authority', 'Digital arrest threat', active.match(/digital arrest/i)[0]);
    }
    if (/(?:डिजिटल अरेस्ट|पुलिस|सीबीआई|गिरफ्तार|वारंट)/.test(active)) {
      add('authority', 'Law-enforcement or digital arrest claim in Hindi script');
    }

    // Delivery / Parcel Lures
    const delivery = /\b(?:parcel|package|shipment|delivery|courier|postage|redelivery|re-delivery|usps|india post|fedex|dhl|ups|bluedart)\b/i;
    const deliveryProblem = /\b(?:pending|waiting|on hold|undelivered|missed|failed|incomplete address|wrong address|address issue|claim ownership|schedule|reschedule|return(?:ed)? to sender|update (?:your )?(?:address|shipping)|confirm (?:your )?(?:address|delivery)|unpaid postage)\b/i;
    const deliveryAction = /\b(?:click|tap|visit|open|follow|claim|schedule|reschedule|update|confirm|pay|reply|provide|complete)\b/i;
    if (delivery.test(active) && deliveryProblem.test(active) && deliveryAction.test(active)) {
      add('request', 'Unsolicited parcel problem with a requested action', active.match(delivery)[0]);
      add('urgency', 'Delivery disruption used to prompt a response', active.match(deliveryProblem)[0]);
    }

    // Legal / Coercion + Secrecy (AI-phishing / social engineering cues)
    const legalClaim = /\b(?:cbi|police|cyber ?crime|customs|narcotics|investigation|officer|court|terroris(?:m|t)|money laundering|illegal transaction|criminal|case filed|fir|warrant|national security)\b/i;
    const legalPressure = /\b(?:accused|suspect|linked to|involved in|under investigation|arrest|detain|detention|prosecution|seize|freeze|questioning|interrogation|legal action|video call|do not (?:disconnect|tell)|keep (?:this|it) confidential|verify (?:your )?(?:identity|funds|account))\b/i;
    if (legalClaim.test(active) && legalPressure.test(active)) {
      add('authority', 'Law-enforcement or legal claim combined with coercion');
      add('urgency', 'Legal pressure or investigation pretext');
    }
    if (/\b(?:digital arrest|virtual arrest|online arrest)\b/i.test(active)) {
      add('authority', 'Digital arrest claim');
    }
    if (/\b(?:do not tell your family|keep this secret|do not disconnect|stay on video call|do not inform anyone)\b/i.test(active)) {
      const sec = active.match(/\b(?:do not tell your family|keep this secret|do not disconnect|stay on video call|do not inform anyone)\b/i)[0];
      add('authority', `Isolation / secrecy tactic: "${sec}"`, sec);
    }

    // Executive / VIP Spear-Phishing (e.g. President/CEO/Dean + private/personal number + reply/urgency)
    const execClaim = /\b(?:president|ceo|cfo|director|dean|chancellor|principal|chairman|vice chancellor|manager|boss)\b/i;
    const privateNumPretext = /\b(?:private number|personal number|new number|my other number|alternate number|leave a message|text me back|reply (?:to )?this (?:number|message)|reach out to me)\b/i;
    if (execClaim.test(active) && privateNumPretext.test(active)) {
      const roleMatch = active.match(execClaim)[0];
      const pretextMatch = active.match(privateNumPretext)[0];
      add('authority', `Executive / leadership impersonation (${roleMatch}) using "${pretextMatch}"`, roleMatch);
      add('urgency', `Spear-phishing reply lure: "${pretextMatch}"`, pretextMatch);
    }

    // UPI / Cashback / QR-Receive Scams
    if (
      /\b(?:enter|type|put|approve|scan)\b[^.!?\n]{0,65}\b(?:upi pin|mpin|qr code|collect request)\b[^.!?\n]{0,65}\b(?:receive|claim|get|credit|cashback|prize|won|reward|refund)\b/i.test(
        active
      ) ||
      /\b(?:won|cashback|prize|reward|lottery)\b[^.!?\n]{0,65}\b(?:upi pin|scan qr|collect request)\b/i.test(active)
    ) {
      add('request', 'UPI PIN or QR code requested to receive money (classic payment scam)');
      add('urgency', 'Reward or cashback pretext used to rush payment approval');
    }

    // Callback Phishing (no URL needed: account/utility threat + personal 10-digit mobile number)
    const hasPersonalMobile = /(?:\+91[\s-]?)?[6-9]\d{9}\b/.test(active);
    const hasThreatPretext =
      /\b(?:kyc|pan|aadhaar|account|yono|electricity|power|bill|gas|fastag|challan|sim|card)\b[^.!?\n]{0,70}\b(?:blocked|suspended|deactivated|disconnected|expired|pending|update|verify)\b/i.test(
        active
      );
    if (hasPersonalMobile && hasThreatPretext && /\b(?:call|contact|helpline|officer|care|dial)\b/i.test(active)) {
      add('request', 'Account or utility threat directing you to call a personal mobile number');
      add('urgency', 'Service disconnection or blocking threat used to force a callback');
    }

    // Part-time / Task / Crypto Job Lures
    if (
      /\b(?:earn|income|salary|profit)\b[^.!?\n]{0,45}\b(?:daily|per day|per task|weekly|from home)\b/i.test(active) &&
      /\b(?:like|subscribe|review|telegram|whatsapp|hr|crypto|usdt|investment|task)\b/i.test(active)
    ) {
      add('request', 'Unsolicited high-return daily task or job lure');
      add('urgency', 'Quick-money recruitment pretext via messaging apps');
    }

    // DREBIN-inspired Android App & Permission Lure Detection
    const appLure = /\b(?:whatsapp|telegram|sms|message|courier|delivery|bank|kyc|electricity|bill|refund|traffic|challan|pan|aadhaar)\b/i;
    const appAction = /\b(?:install|download|open|run|enable|allow|update)\b/i;
    const appObject = /\b(?:apk|application|app file|attachment|unknown sources|outside (?:the )?(?:play store|app store)|third.party app|sideload)\b/i;
    if (appAction.test(active) && appObject.test(active)) {
      add('install', 'Request to install or run an application outside an official app store');
    }
    if (appLure.test(active) && appAction.test(active) && appObject.test(active)) {
      add('request', 'Service pretext combined with an application-install request');
    }
    detect(
      'install',
      /\b[\w.-]+\.apk\b|\b(?:disable|turn off) (?:google )?(?:play protect|antivirus|security protection)\b|\b(?:install|download)\b[^.!?\n]{0,50}\b(?:anydesk|teamviewer|quicksupport|rustdesk|remote access|unknown app|apk)\b/i
    );
    const permMatch = active.match(/\b(?:accessibility service|device admin|read sms|allow unknown sources|screen shar(?:e|ing))\b/i);
    if (permMatch) {
      add('install', `High-risk Android permission or remote-control request: "${permMatch[0]}"`, permMatch[0]);
    }

    // Layer 3: URL Extraction (handles defanged [.] and hxxp safely)
    const urlRegex =
      /(?:https?:\/\/|hxxps?:\/\/|www\.)[^\s<>"']+|(?:[a-z0-9-]+\[(?:\.)\])+[a-z]{2,}(?:\/[^\s<>"']*)?|\b(?:[a-z0-9-]+\.)+(?:com|org|net|in|co|xyz|top|click|online|site|app|invalid|example|test|dev|io|info|shop|live|work|me|sbi|gov\.in)(?:\/[^\s<>"']*)?/gi;
    const found = deobfuscated.match(urlRegex) || [];
    const rawFound = normalized.match(urlRegex) || [];
    if (mode === 'url' && found.length === 0) {
      if (/^[a-z][a-z0-9+.-]*:/i.test(raw)) {
        throw new Error('Use a web address starting with http:// or https://.');
      }
      found.push(raw);
    }

    const urls = [];
    const notes = [];
    let urlRiskBonus = 0;
    const urlSignals = [];
    const urlSignal = (points, reason, snippet = null) => {
      urlRiskBonus += points;
      urlSignals.push(reason);
      add('url', reason, snippet);
    };

    if (homoglyphs.length > 0 && (mode === 'url' || rawFound.some((u) => detectHomoglyphs(u).length > 0))) {
      urlSignal(65, `IDN homoglyph spoofing: URL uses lookalike Unicode characters (${homoglyphs.join(', ')})`);
    }

    const mentionedBrands = extractMentionedBrands(active);

    for (let candidate of [...new Set(found)].slice(0, 20)) {
      const originalCandidate = candidate;
      const wasDefanged = /\[\.\]|\(\.\)|^hxxp/i.test(candidate);
      candidate = candidate
        .replace(/[),;.!?]+$/, '')
        .replace(/\[\.\]/g, '.')
        .replace(/\(\.\)/g, '.')
        .replace(/^hxxp/i, 'http');

      try {
        const u = new URL(/^https?:\/\//i.test(candidate) ? candidate : `https://${candidate}`);
        if (!['http:', 'https:'].includes(u.protocol) || !u.hostname.includes('.') || /\s/.test(u.hostname)) {
          throw new Error();
        }
        const host = u.hostname.toLowerCase().replace(/\.$/, '');
        const registeredDomain = getRegisteredDomain(host);
        const tld = host.split('.').pop();
        const hostEntropy = shannonEntropy(host.replace(/\./g, ''));
        const pathEntropy = shannonEntropy(u.pathname.replace(/\//g, ''));

        const urlDetail = {
          hostname: host,
          registeredDomain,
          protocol: u.protocol.replace(':', ''),
          path: u.pathname + u.search,
          hostEntropy,
          pathEntropy,
          wasDefanged,
          flags: []
        };

        if (u.username || u.password) {
          urlSignal(65, `Destination hidden after @: ${host}`, originalCandidate);
          urlDetail.flags.push('Userinfo (@) masking');
        }
        if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(host) || host.startsWith('[')) {
          urlSignal(30, `Direct IP address used instead of domain name: ${host}`, host);
          urlDetail.flags.push('Direct IP address');
        }
        if (host.includes('xn--')) {
          urlSignal(30, `Punycode internationalised hostname: ${host}`, host);
          urlDetail.flags.push('Punycode (xn--)');
        }

        // Brand in hostname outside its official domain
        for (const [brandKey, brandObj] of Object.entries(BRANDS)) {
          if (host.includes(brandKey) && !isDomainOfBrand(host, brandKey)) {
            urlSignal(65, `${brandObj.label} appears outside its recognised domain: ${host}`, host);
            urlDetail.flags.push(`Brand spoofing (${brandObj.label})`);
          }
        }

        // Dynamic Brand-Context Consistency Check (Liu et al. 2024)
        for (const brandKey of mentionedBrands) {
          if (!isDomainOfBrand(host, brandKey)) {
            const brandLabel = BRANDS[brandKey].label;
            urlSignal(
              45,
              `Brand-link mismatch: Message mentions ${brandLabel}, but link points to ${registeredDomain}`,
              host
            );
            urlDetail.flags.push(`Mismatch with ${brandLabel}`);
          }
        }

        // Damerau-Levenshtein lookalike check on registered domain label & hyphenated tokens (Ji et al. 2025)
        const rawLabel = registeredDomain.split('.')[0];
        const rawTokens = [...new Set([rawLabel, ...rawLabel.split('-')])].filter((t) => t.length >= 4);
        for (const token of rawTokens) {
          const mainToken = token.replace(/0/g, 'o').replace(/1/g, 'l').replace(/3/g, 'e').replace(/5/g, 's');
          for (const [brandKey, brandObj] of Object.entries(BRANDS)) {
            if (!isDomainOfBrand(host, brandKey)) {
              const dist = levenshtein(mainToken, brandKey);
              const maxDist = brandKey.length >= 7 ? 2 : 1;
              if ((dist > 0 && dist <= maxDist) || (dist === 0 && token !== mainToken)) {
                urlSignal(60, `Lookalike spelling of ${brandObj.label} in domain: ${host}`, host);
                urlDetail.flags.push(`Typosquatting (${brandObj.label})`);
                break;
              }
            }
          }
        }

        // Cloud/Free-Hosting Phishing (e.g. vercel.app, workers.dev, netlify.app, blogspot)
        if (
          FREE_HOST_SUFFIXES.some((s) => host === s || host.endsWith('.' + s)) &&
          /(?:login|signin|verify|kyc|bank|sbi|hdfc|icici|paypal|amazon|upi|claim|prize|reward|support|account|secure)/i.test(
            host + u.pathname
          )
        ) {
          urlSignal(45, `Sensitive login or brand pretext hosted on free hosting platform: ${host}`, host);
          urlDetail.flags.push('Free-host phishing');
        }

        if ((host.match(/\./g) || []).length >= 4) {
          urlSignal(20, `Deeply nested subdomain structure: ${host}`, host);
          urlDetail.flags.push('Deep subdomains');
        }
        if (/%[0-9a-f]{2}/i.test(candidate.split('/').slice(0, 3).join('/'))) {
          add('url', 'Encoded characters in the address host or user information');
          urlDetail.flags.push('Encoded host');
        }
        if (SHORTENERS.has(host)) {
          notes.push('Shortened link: the final destination is unresolved. PhishGuard never opens or follows redirects.');
          urlDetail.flags.push('URL shortener');
          if (deliveryProblem.test(active) || legalPressure.test(active) || appObject.test(active)) {
            urlSignal(25, 'Shortened destination inside a suspicious request', host);
          } else {
            urlSignal(20, 'Shortened URL destination cannot be verified locally', host);
          }
        }
        if (
          delivery.test(active) &&
          deliveryProblem.test(active) &&
          deliveryAction.test(active) &&
          !['usps', 'indiapost', 'fedex', 'dhl', 'ups', 'bluedart'].some((b) => isDomainOfBrand(host, b))
        ) {
          urlSignal(30, `Unverified destination (${registeredDomain}) attached to delivery problem`, host);
          urlDetail.flags.push('Unverified delivery link');
        }

        // High-entropy random token / DGA-like path or short random domain (PhishStorm 2014)
        if (!isAnyRecognisedDomain(host) && (pathEntropy >= 3.5 || (host.split('.')[0].length <= 6 && /\d/.test(host.split('.')[0]) && pathEntropy >= 3.0))) {
          urlSignal(20, `High-randomness (entropy ${pathEntropy}) link structure typical of generated scam URLs`, host);
          urlDetail.flags.push(`High entropy (${pathEntropy})`);
        }

        if (/\.(?:apk|exe|scr|msi|bat|cmd|ps1|jar|js)(?:$|[?#])/i.test(u.pathname)) {
          urlSignal(65, 'Direct executable or APK download path in URL', u.pathname);
          urlDetail.flags.push('Executable download');
        }

        const recognised = isAnyRecognisedDomain(host);
        if (
          /(?:login|signin|verify|kyc|password|otp|account-update|account-check|secure-login|address-update|redelivery|pay-fee)/i.test(
            u.pathname + u.search
          ) &&
          /(?:update|verify|secure|login|account|kyc|bank|courier|delivery|parcel|claim|reward|cashback|post|support|security)/i.test(
            host
          ) &&
          !recognised
        ) {
          urlSignal(40, 'Unverified service-like domain combined with a sensitive action path', host);
          urlDetail.flags.push('Suspicious action path');
        }

        const sensitiveParams = /(?:^|[?&])(?:otp|password|passwd|pin|cvv|token|access_token|sessionid|api_key)=/i;
        if (sensitiveParams.test(u.search)) {
          urlSignal(55, 'Sensitive credentials or tokens appear in URL parameters');
          urlDetail.flags.push('Sensitive query params');
        }

        if (/(?:^|[?&])(?:redirect|redirect_uri|return|returnurl|next|continue|url|target)=/i.test(u.search)) {
          const params = u.searchParams;
          for (const key of ['redirect', 'redirect_uri', 'return', 'returnurl', 'next', 'continue', 'url', 'target']) {
            const dest = params.get(key);
            if (!dest) continue;
            try {
              const target = new URL(dest, u.href);
              if (['http:', 'https:'].includes(target.protocol) && target.hostname !== host) {
                urlSignal(35, `Link redirects through a parameter to a different host: ${target.hostname}`);
                urlDetail.flags.push(`Open redirect -> ${target.hostname}`);
              }
            } catch {}
          }
        }

        if (HIGH_RISK_TLDS.has(tld) && /(?:login|verify|kyc|account|pay|update|bank|claim)/i.test(u.pathname + u.search + host)) {
          urlSignal(20, `Sensitive action hosted on high-risk TLD (.${tld})`, host);
          urlDetail.flags.push(`High-risk TLD (.${tld})`);
        }
        if (/(?:^|\.)[a-z0-9-]{35,}\./i.test(host)) {
          urlSignal(15, 'Unusually long hostname label');
          urlDetail.flags.push('Long hostname');
        }
        if (/(?:%25){2,}|%2f%2f|%40/i.test(candidate)) {
          urlSignal(20, 'Encoded URL delimiters may obscure the destination');
          urlDetail.flags.push('Obfuscated delimiters');
        }

        const actionPath = /(?:^|[\/._-])(?:login|signin|auth|verify|verification|confirm|identity|account|billing|payment|recovery|registration|fee|claim|status|track|session)(?:$|[\/._-])/i.test(u.pathname);
        const serviceHost = /(?:^|[.-])(?:secure|account|identity|payment|bank|portal|support|billing|delivery|parcel|tracking|career|grant|student|session|verification|confirmation|reconciliation)(?:$|[.-])/i.test(host);
        if (mode === 'url' && !recognised && actionPath && serviceHost && urlRiskBonus < 25) {
          urlSignal(25, 'Unverified service-like hostname and account, payment or tracking action: review independently', host);
          notes.push('This is a pattern-based review flag, not evidence that the domain is malicious. Check the organization through an independently obtained official address.');
        }

        if (mode === 'url' && !recognised && urlRiskBonus === 0) {
          notes.push('No known suspicious pattern detected. Domain reputation and page content have not been verified; Low Risk does not mean safe.');
        }
        if (u.protocol === 'http:') {
          notes.push('This address uses unencrypted HTTP. Even HTTPS alone does not guarantee a site is trustworthy.');
          urlDetail.flags.push('Unencrypted HTTP');
        }

        urls.push(urlDetail);
      } catch {
        if (mode === 'url') {
          throw new Error('That address could not be parsed. Paste a complete web URL.');
        }
        notes.push('A link could not be parsed. Verify its destination independently.');
      }
    }

    if (mode === 'url' && urls.length === 0) {
      throw new Error('Paste a valid web URL.');
    }

    // Layer 4: Template Similarity (PhishSim) & Intention Inference (PhishIntentionLLM)
    const templateMatch = computeTemplateSimilarity(active);
    const rules = GROUPS.map((g) => ({
      ...g,
      matched: !!matches[g.id],
      evidence: matches[g.id] || []
    }));

    const baseScore = rules.reduce((n, r) => n + (r.matched ? r.weight : 0), 0);
    const contextualURL = mode === 'message' && urlSignals.length ? Math.min(35, urlRiskBonus) : 0;
    const score = Math.min(
      100,
      mode === 'url' ? Math.max(baseScore, Math.min(100, urlRiskBonus)) : baseScore + contextualURL
    );
    const level = score >= 60 ? 'High' : score >= 25 ? 'Medium' : 'Low';

    // Infer Primary Threat Category & Attacker Goal for everyday users
    let threatCategory = 'No clear threat pattern';
    let attackerGoal = 'No obvious scam goal detected in this text.';
    let plainAdvice = 'Still double-check unfamiliar senders before sharing personal details.';

    const matchedIds = new Set(rules.filter((r) => r.matched).map((r) => r.id));
    if (matchedIds.has('authority')) {
      threatCategory = 'Digital Arrest / Authority Coercion';
      attackerGoal = 'Scare you with fake police/legal threats to force a secret money transfer.';
      plainAdvice = 'Hang up or ignore immediately. Real police never demand money or "digital arrest" on video calls.';
    } else if (matchedIds.has('install')) {
      threatCategory = 'Malicious App / Remote Access Lure';
      attackerGoal = 'Trick you into installing a harmful APK or remote-control app to take over your phone.';
      plainAdvice = 'Never install apps from messages or disable Google Play Protect.';
    } else if (delivery.test(active) && deliveryProblem.test(active)) {
      threatCategory = 'Delivery / Parcel Smishing';
      attackerGoal = 'Lure you to a fake courier page to steal card details or personal information.';
      plainAdvice = 'Track parcels only on the official courier website or app you open yourself.';
    } else if (matchedIds.has('request') && matchedIds.has('url')) {
      threatCategory = 'Credential / Financial Phishing';
      attackerGoal = 'Steal your password, OTP, or banking details using a lookalike or unverified link.';
      plainAdvice = 'Do not tap the link. Open the official app or type the website address yourself.';
    } else if (matchedIds.has('url')) {
      threatCategory = 'Suspicious / Deceptive Link';
      attackerGoal = 'Direct you to an unverified or lookalike website.';
      plainAdvice = 'Verify the domain carefully before visiting or entering any information.';
    } else if (matchedIds.has('request') || matchedIds.has('urgency')) {
      threatCategory = 'Social Engineering / Pressure';
      attackerGoal = 'Rush you into sharing sensitive info or making a payment without checking.';
      plainAdvice = 'Pause and verify the request through a trusted phone number or official app.';
    }

    return {
      score,
      level,
      rules,
      urls,
      highlights,
      mentionedBrands: mentionedBrands.map((k) => BRANDS[k].label),
      templateMatch: templateMatch.similarity >= 22 ? templateMatch : null,
      intent: {
        category: threatCategory,
        goal: attackerGoal,
        plainAdvice
      },
      notes: [
        ...new Set([
          ...notes,
          ...(mode === 'url' && urlSignals.length
            ? ['URL-only risk scoring applies stronger penalties to deceptive links; this is not a live threat database lookup.']
            : [])
        ])
      ],
      rawLength: raw.length,
      timestamp: new Date().toISOString(),
      mode
    };
  }

  const api = {
    analyze,
    GROUPS,
    samples,
    BRANDS,
    shannonEntropy,
    levenshtein,
    getRegisteredDomain
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.PhishGuard = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
