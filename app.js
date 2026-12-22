'use strict';

(function () {
  const $ = (id) => document.getElementById(id);
  let mode = 'message';
  let latest = null;
  const HISTORY_KEY = 'phishguard_recent_v1';

  const colors = {
    Low: '#8bf2cd',
    Medium: '#f0c777',
    High: '#f397a0'
  };

  const I18N = {
    en: {
      eyebrow: 'YOUR EVERYDAY CYBER SAFETY COMPANION',
      heroTitle: 'Pause. Check.<br><span>Stay one step ahead.</span>',
      heroSub: 'A suspicious message? An unfamiliar link?<br>Spot the warning signs before you click, share or pay.',
      analyzeBtn: 'Analyze risk',
      clearBtn: 'Clear'
    },
    hi: {
      eyebrow: 'आपका दैनिक साइबर सुरक्षा साथी',
      heroTitle: 'रुकें। जांचें।<br><span>एक कदम आगे रहें।</span>',
      heroSub: 'कोई संदिग्ध संदेश या अनजान लिंक?<br>क्लिक करने, शेयर करने या भुगतान करने से पहले चेतावनी के संकेत पहचानें।',
      analyzeBtn: 'जोखिम जांचें',
      clearBtn: 'साफ़ करें'
    },
    ta: {
      eyebrow: 'உங்கள் தினசரி சைபர் பாதுகாப்பு துணை',
      heroTitle: 'நிறுத்துங்கள். சரிபாருங்கள்.<br><span>ஒரு படி முன்னே இருங்கள்.</span>',
      heroSub: 'சந்தேகத்திற்கிடமான செய்தி அல்லது புதிய இணைப்பா?<br>கிளிக் செய்வதற்கு முன் எச்சரிக்கை அறிகுறிகளைக் கண்டறியுங்கள்.',
      analyzeBtn: 'ஆபத்தை சரிபார்',
      clearBtn: 'அழி'
    },
    te: {
      eyebrow: 'మీ రోజువారీ సైబర్ భద్రతా సహాయకుడు',
      heroTitle: 'ఆగండి. తనిఖీ చేయండి.<br><span>ఒక అడుగు ముందుండండి.</span>',
      heroSub: 'అనుమానాస్పద సందేశం లేదా తెలియని లింక్ ఉందా?<br>క్లిక్ చేసే ముందు హెచ్చరిక సంకేతాలను గుర్తించండి.',
      analyzeBtn: 'ప్రమాదాన్ని తనిఖీ చేయండి',
      clearBtn: 'క్లియర్'
    }
  };

  const langSelect = $('lang-select');
  if (langSelect) {
    langSelect.addEventListener('change', () => {
      const dict = I18N[langSelect.value] || I18N.en;
      document.querySelectorAll('[data-i18n]').forEach((el) => {
        const key = el.dataset.i18n;
        if (!dict[key]) return;
        if (key === 'heroTitle' || key === 'heroSub') el.innerHTML = dict[key];
        else el.textContent = dict[key];
      });
    });
  }

  function elem(tag, text, className) {
    const e = document.createElement(tag);
    if (text !== null && text !== undefined) e.textContent = text;
    if (className) e.className = className;
    return e;
  }

  function extractUrls(text) {
    return [
      ...new Set(
        (text.match(/https?:\/\/[^\s<>"']+/gi) || []).map((x) => x.replace(/[),;.!?]+$/, ''))
      )
    ].slice(0, 5);
  }

  function resetResults() {
    latest = null;
    $('score').textContent = '—';
    $('dial').style.setProperty('--value', 0);
    $('dial').style.setProperty('--tone', colors.Low);
    $('result-state').textContent = 'Ready to check';
    $('result-state').style.color = '';
    $('risk-title').textContent = 'A little caution. A lot of clarity.';
    $('risk-description').textContent =
      'Add a message or link to see its risk indicators and what to do next.';
    $('intent-card').hidden = true;
    $('details').hidden = true;
    $('download-txt').hidden = true;
    $('download-json').hidden = true;
    $('result-summary').replaceChildren(
      elem('span', '◇'),
      elem('p', 'Five checks. Clear reasons. No mystery verdicts.')
    );
  }

  function setMode(next) {
    mode = next;
    document.querySelectorAll('[data-mode]').forEach((b) => {
      b.classList.toggle('selected', b.dataset.mode === mode);
      b.setAttribute('aria-pressed', String(b.dataset.mode === mode));
    });
    $('input-label').textContent =
      mode === 'url'
        ? 'Paste the website address you want to check'
        : 'Paste the message you want to check';
    $('suspect').placeholder =
      mode === 'url'
        ? 'https://example.com/suspicious-page'
        : 'Paste a suspicious SMS, WhatsApp message, email or website link here…';
    $('input-error').textContent = '';
    resetResults();
  }

  // Safe DOM-based inline phrase highlighter (zero innerHTML on user text)
  function renderHighlightedText(rawText, highlights) {
    const container = $('highlight-text');
    container.replaceChildren();
    if (!highlights || !highlights.length) {
      container.textContent = rawText;
      return;
    }

    // Deduplicate and sort longest-first to avoid partial overlaps
    const uniqueSnippets = [];
    const seen = new Set();
    for (const h of highlights) {
      const key = h.text.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        uniqueSnippets.push(h);
      }
    }
    uniqueSnippets.sort((a, b) => b.text.length - a.text.length);

    // Build non-overlapping ranges on rawText
    const lowerRaw = rawText.toLowerCase();
    const ranges = [];
    for (const item of uniqueSnippets) {
      const needle = item.text.toLowerCase();
      let startIdx = 0;
      while (startIdx < lowerRaw.length) {
        const idx = lowerRaw.indexOf(needle, startIdx);
        if (idx === -1) break;
        const end = idx + needle.length;
        const overlaps = ranges.some((r) => !(end <= r.start || idx >= r.end));
        if (!overlaps) {
          ranges.push({ start: idx, end, groupId: item.groupId });
        }
        startIdx = end;
      }
    }

    ranges.sort((a, b) => a.start - b.start);

    let cursor = 0;
    for (const r of ranges) {
      if (r.start > cursor) {
        container.append(document.createTextNode(rawText.slice(cursor, r.start)));
      }
      const mark = elem('mark', rawText.slice(r.start, r.end), `hl hl-${r.groupId}`);
      container.append(mark);
      cursor = r.end;
    }
    if (cursor < rawText.length) {
      container.append(document.createTextNode(rawText.slice(cursor)));
    }
  }

  function animateScore(target) {
    const el = $('score');
    const dial = $('dial');
    const start = performance.now();
    const duration = 650;
    function tick(now) {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      const val = Math.round(target * eased);
      el.textContent = val;
      dial.style.setProperty('--value', val);
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  function render(r, rawText) {
    const count = r.rules.filter((x) => x.matched).length;
    animateScore(r.score);
    $('dial').style.setProperty('--tone', colors[r.level]);
    $('result-state').textContent = r.level + ' risk';
    $('result-state').style.color = colors[r.level];

    $('risk-title').textContent = {
      Low: 'Few warning signs in this input.',
      Medium: 'Pause and verify independently.',
      High: 'Strong warning signs detected.'
    }[r.level];

    $('risk-description').textContent = {
      Low: 'The rules found few or no indicators. Unfamiliar threats can still be missed—verify before sharing sensitive information.',
      Medium: 'Some patterns deserve a closer look. Check the sender and destination through a trusted channel.',
      High: 'Avoid acting on this message. Verify the claim independently before clicking, installing, sharing or paying.'
    }[r.level];

    // Plain-English Attacker Intention Card
    if (r.intent) {
      $('intent-badge').textContent = r.intent.category;
      $('intent-goal').textContent = r.intent.goal;
      $('intent-advice').textContent = r.intent.plainAdvice;
      $('intent-card').hidden = false;
    }

    $('result-summary').replaceChildren(
      elem('span', count ? '⚑' : '◇'),
      elem('p', `${count} of 5 indicator groups matched. Review the evidence below.`)
    );
    $('match-count').textContent = `${count} / 5 groups matched`;

    // Template Similarity Badge (PhishSim)
    const tplPill = $('template-pill');
    if (r.templateMatch) {
      tplPill.textContent = `◈ Pattern match: ${r.templateMatch.label} (${r.templateMatch.similarity}% n-gram similarity)`;
      tplPill.hidden = false;
    } else {
      tplPill.hidden = true;
    }

    // Highlighted message box
    if (rawText) {
      renderHighlightedText(rawText, r.highlights);
      $('highlight-box').hidden = false;
    } else {
      $('highlight-box').hidden = true;
    }

    // 5 Rule Cards
    $('rule-list').replaceChildren();
    for (const rule of r.rules) {
      const card = elem('article', null, 'rule' + (rule.matched ? ' matched' : ''));
      const top = elem('div', null, 'rule-top');
      top.append(
        elem('span', rule.matched ? 'DETECTED' : 'NOT DETECTED'),
        elem('strong', rule.matched ? `+${rule.weight}` : '+0')
      );
      card.append(top, elem('h3', rule.name), elem('p', rule.description));
      if (rule.matched) {
        card.append(elem('p', rule.evidence.slice(0, 3).join(' · '), 'evidence'));
      }
      $('rule-list').append(card);
    }

    // Next steps tailored to matched signals
    const next =
      r.level === 'Low'
        ? [
            'Verify unfamiliar senders and website addresses independently.',
            'Keep passwords, PINs and one-time codes private.'
          ]
        : [
            'Do not share passwords, OTPs or payment details in response.',
            'Use the organisation’s official app or a phone number you already trust.'
          ];
    if (r.rules.find((x) => x.id === 'authority').matched) {
      next.push('End threatening calls. Speak to someone you trust and report on cybercrime.gov.in.');
    }
    if (r.rules.find((x) => x.id === 'install').matched) {
      next.push('Do not install the requested app or disable Google Play Protect.');
    }
    if (r.level === 'High') {
      next.push('If you already sent money or shared an OTP, contact your bank immediately (helpline 1930 in India).');
    }
    $('next-steps').replaceChildren(...next.map((t) => elem('li', t)));

    // URL Forensics
    const urlList = $('url-list');
    urlList.replaceChildren();
    if (r.urls.length) {
      for (const u of r.urls) {
        const card = elem('div', null, 'url-card');
        card.append(elem('code', u.hostname + (u.path && u.path !== '/' ? u.path : '')));
        const meta = elem('div', null, 'url-meta');
        meta.append(
          elem('span', `Domain: ${u.registeredDomain}`, 'url-tag'),
          elem('span', `Protocol: ${u.protocol.toUpperCase()}`, 'url-tag'),
          elem('span', `Path Entropy: ${u.pathEntropy}`, 'url-tag')
        );
        if (u.wasDefanged) {
          meta.append(elem('span', 'Defanged link', 'url-tag'));
        }
        for (const f of u.flags || []) {
          meta.append(elem('span', f, 'url-tag flag'));
        }
        card.append(meta);
        urlList.append(card);
      }
      urlList.append(
        elem('p', 'Inspected offline on your device. Link destinations were never opened or fetched.')
      );
    } else {
      urlList.append(elem('p', 'No web address was detected in this input.'));
    }

    for (const n of r.notes) {
      urlList.append(elem('p', n));
    }

    $('details').hidden = false;
    $('download-txt').hidden = false;
    $('download-json').hidden = false;
  }

  function loadHistory() {
    try {
      const items = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
      return Array.isArray(items) ? items : [];
    } catch {
      return [];
    }
  }

  function saveHistory(text, result) {
    try {
      const existing = loadHistory().filter((item) => item.text !== text);
      existing.unshift({
        text: text.slice(0, 500),
        mode: result.mode,
        score: result.score,
        level: result.level,
        category: result.intent ? result.intent.category : '',
        timestamp: result.timestamp
      });
      localStorage.setItem(HISTORY_KEY, JSON.stringify(existing.slice(0, 5)));
      renderHistory();
    } catch {
      // Ignore storage quota errors
    }
  }

  function renderHistory() {
    const items = loadHistory();
    const strip = $('history-strip');
    const list = $('history-items');
    if (!items.length) {
      strip.hidden = true;
      return;
    }
    strip.hidden = false;
    list.replaceChildren();
    for (const item of items) {
      const btn = elem('button', null, 'history-chip');
      btn.type = 'button';
      const dot = elem('strong', `${item.score}`);
      dot.style.color = colors[item.level] || colors.Low;
      const snip = elem('span', item.text, 'snippet');
      btn.append(dot, snip);
      btn.addEventListener('click', () => {
        setMode(item.mode || 'message');
        $('suspect').value = item.text;
        $('suspect').dispatchEvent(new Event('input'));
        $('scan-form').requestSubmit();
      });
      list.append(btn);
    }
  }

  async function checkReputation(urls) {
    const status = $('live-status');
    if (!urls.length) {
      status.textContent = 'No complete http(s) URL found to check online.';
      return;
    }
    status.textContent = 'Checking reputation (up to 5 URLs)…';
    try {
      const response = await fetch('/api/reputation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ urls }),
        signal: AbortSignal.timeout(12000)
      });
      const data = await response.json();
      if (!response.ok) throw Error(data.error || 'Reputation service unavailable');

      const hits = data.results.filter((x) => x.status === 'malicious');
      const unknown = data.results.filter((x) => x.status === 'unavailable');
      const clear = data.results.filter((x) => x.status === 'no_match');

      status.textContent = hits.length
        ? `THREAT INTELLIGENCE MATCH: ${hits.length} URL(s) flagged. ${hits
            .map((x) => x.host + ': ' + x.threats.join(', '))
            .join('; ')}`
        : unknown.length
        ? `Reputation unavailable for ${unknown.length} URL(s). ${clear.length} had no reported match. This does not mean safe.`
        : `No reported threat match for ${clear.length} URL(s). This does NOT guarantee safety.`;

      if (latest) {
        latest.reputation = data.results;
        if (hits.length) {
          latest.score = 100;
          latest.level = 'High';
          latest.notes.push(
            'Live threat-intelligence match reported; review the reputation result separately from heuristic indicators.'
          );
          render(latest, $('suspect').value);
        }
        const box = elem('p', status.textContent);
        box.style.fontWeight = 'bold';
        $('url-list').append(box);
      }
    } catch (err) {
      status.textContent =
        'Online lookup unavailable: ' +
        err.message +
        '. Offline analysis remains valid; no live reputation verdict was obtained.';
    }
  }

  // Event Listeners
  document.querySelectorAll('[data-mode]').forEach((b) =>
    b.addEventListener('click', () => {
      setMode(b.dataset.mode);
      $('suspect').focus();
    })
  );

  $('suspect').addEventListener('input', () => {
    $('char-count').textContent = `${$('suspect').value.length.toLocaleString()} / 10,000`;
    $('input-error').textContent = '';
    if (latest) resetResults();
  });

  $('paste-button').addEventListener('click', async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        $('suspect').value = text;
        $('suspect').dispatchEvent(new Event('input'));
        $('suspect').focus();
      }
    } catch {
      $('input-error').textContent =
        'Clipboard access was blocked by the browser. Please paste manually with Ctrl+V / long-press.';
    }
  });

  $('clear-button').addEventListener('click', () => {
    $('suspect').value = '';
    $('suspect').dispatchEvent(new Event('input'));
    resetResults();
    $('suspect').focus();
  });

  $('history-clear').addEventListener('click', () => {
    localStorage.removeItem(HISTORY_KEY);
    renderHistory();
  });

  document.querySelectorAll('[data-example]').forEach((b) =>
    b.addEventListener('click', () => {
      setMode('message');
      $('suspect').value = window.PhishGuard.samples[b.dataset.example];
      $('suspect').dispatchEvent(new Event('input'));
      $('scan-form').requestSubmit();
    })
  );

  $('scan-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    $('input-error').textContent = '';
    const inputText = $('suspect').value;
    try {
      latest = window.PhishGuard.analyze(inputText, mode);
      render(latest, inputText);
      saveHistory(inputText.trim(), latest);
      if ($('live-check').checked) {
        const urls = mode === 'url' ? [inputText.trim()] : extractUrls(inputText);
        await checkReputation(urls);
      }
    } catch (err) {
      resetResults();
      $('input-error').textContent = err.message;
      $('suspect').focus();
    }
  });

  $('download-txt').addEventListener('click', () => {
    if (!latest) return;
    const r = latest;
    const report = [
      'PHISHGUARD — ANALYSIS REPORT',
      `Time: ${r.timestamp}`,
      `Risk index: ${r.score}/100 (${r.level})`,
      `Category: ${r.intent ? r.intent.category : 'N/A'}`,
      `Likely Goal: ${r.intent ? r.intent.goal : 'N/A'}`,
      '',
      'INDICATORS',
      ...r.rules.map(
        (x) =>
          `${x.matched ? 'DETECTED' : 'NOT DETECTED'} | ${x.name} | +${x.matched ? x.weight : 0}${
            x.matched ? '\nEvidence: ' + x.evidence.join('; ') : ''
          }`
      ),
      '',
      'LINK OBSERVATIONS',
      ...r.urls.map((u) => `${u.hostname} (domain: ${u.registeredDomain}, entropy: ${u.pathEntropy})`),
      ...r.notes,
      ...(r.reputation || []).map(
        (x) => `REPUTATION | ${x.host} | ${x.status} | ${(x.threats || []).join(', ')}`
      ),
      '',
      'Heuristic scores are not probabilities or guarantees. An online no-match does not mean safe. Raw input is omitted from the report.'
    ].join('\n');

    const url = URL.createObjectURL(new Blob([report], { type: 'text/plain' }));
    const a = elem('a');
    a.href = url;
    a.download = 'phishguard-analysis.txt';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  $('download-json').addEventListener('click', () => {
    if (!latest) return;
    const payload = JSON.stringify(latest, null, 2);
    const url = URL.createObjectURL(new Blob([payload], { type: 'application/json' }));
    const a = elem('a');
    a.href = url;
    a.download = 'phishguard-analysis.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  // Real Reports / Test Lab
  const cases = [
    'Thomas, we came across a parcel from March pending for you. Kindly claim ownership and schedule for delivery here: [link omitted]',
    "Hey Kathleen, this is Todd from Fedex. I've tried to deliver your item twice, but to no avail. Can you please schedule here: az5tz[.]com/kMH0Lb4ZdI",
    'USPS: Your package delivery failed because of an address issue. Update your shipping details using the link in this message to reschedule delivery.',
    'This is the CBI. Your Aadhaar has been linked to money laundering. You are under digital arrest and must remain on video call. Transfer money to a safe account immediately.',
    'Install the attached KYC-update.apk immediately to prevent your account from being blocked. Disable Play Protect and enter your OTP to verify your account.'
  ];

  document.querySelectorAll('.case-test[data-case]').forEach((btn) =>
    btn.addEventListener('click', () => {
      const item = cases[Number(btn.dataset.case)];
      const input = $('suspect');
      if (!input) return;
      setMode('message');
      input.value = item;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      $('analyzer').scrollIntoView({ behavior: 'smooth' });
      $('scan-form').requestSubmit();
    })
  );

  // Live On-Device 20-Case Self-Test Benchmark
  const liveSuite = [
    { name: 'PayPal Subdomain Spoof', mode: 'message', scam: true, text: window.PhishGuard.samples.phishing },
    { name: 'CBI Digital Arrest', mode: 'message', scam: true, text: window.PhishGuard.samples.arrest },
    { name: 'KYC APK + Play Protect', mode: 'message', scam: true, text: window.PhishGuard.samples.app },
    { name: 'FedEx Defanged Link', mode: 'message', scam: true, text: cases[1] },
    { name: 'SBI Callback Mobile Scam', mode: 'message', scam: true, text: 'Dear customer your SBI YONO account is blocked today. Call customer care 9876543210 immediately to update PAN.' },
    { name: 'UPI Cashback PIN Scam', mode: 'message', scam: true, text: 'Congratulations! You won ₹4,999 cashback on PhonePe. Enter your UPI PIN to receive money.' },
    { name: 'Hindi + AnyDesk Lure', mode: 'message', scam: true, text: 'आपका खाता बंद होने वाला है, तुरंत ओटीपी शेयर करें और AnyDesk install करें' },
    { name: 'Cyrillic Homoglyph URL', mode: 'url', scam: true, text: 'https://p\u0430ypal.com/login' },
    { name: 'Typosquatted WhatsApp URL', mode: 'url', scam: true, text: 'https://whatsaapp-web.xyz/qr' },
    { name: 'Free-Host Bank Phish', mode: 'url', scam: true, text: 'https://secure-hdfcbank.vercel.app/kyc' },
    { name: 'Open Redirect + OTP Param', mode: 'url', scam: true, text: 'https://example.org/auth?next=https://evil-stealer.xyz/login&otp=1234' },
    { name: 'Electricity Disconnection', mode: 'message', scam: true, text: 'Your electricity will be disconnected tonight at 9:30 PM because bill was not updated. Call officer 9123456789.' },
    { name: 'Task / Telegram Job Scam', mode: 'message', scam: true, text: 'Earn ₹3000-8000 daily from home liking YouTube videos. Contact HR on Telegram.' },
    { name: 'Legit Meeting Message', mode: 'message', scam: false, text: window.PhishGuard.samples.benign },
    { name: 'Legit Bank OTP Alert', mode: 'message', scam: false, text: '482910 is your OTP for HDFC Bank transaction of INR 1,200 at Swiggy. Do not share this OTP with anyone.' },
    { name: 'Legit Bank Debit SMS', mode: 'message', scam: false, text: 'Your SBI A/c X1234 is debited by Rs 500.00 on 22-Dec. Info: Amazon. If not done by you, call 1800111109.' },
    { name: 'Legit Security Advice', mode: 'message', scam: false, text: 'Never share your OTP, PIN, or password with anyone, even if they claim to be from your bank.' },
    { name: 'Official PayPal URL', mode: 'url', scam: false, text: 'https://www.paypal.com/signin' },
    { name: 'Official SBI URL', mode: 'url', scam: false, text: 'https://onlinesbi.sbi/' },
    { name: 'Official Cybercrime URL', mode: 'url', scam: false, text: 'https://cybercrime.gov.in/' }
  ];

  const benchBtn = $('run-benchmark');
  if (benchBtn) {
    benchBtn.addEventListener('click', () => {
      const box = $('benchmark-results');
      let tp = 0, fp = 0, tn = 0, fn = 0;
      const rows = [];
      for (const item of liveSuite) {
        const res = window.PhishGuard.analyze(item.text, item.mode);
        const predScam = res.score >= 25;
        const ok = predScam === item.scam;
        if (item.scam && predScam) tp++;
        else if (item.scam && !predScam) fn++;
        else if (!item.scam && predScam) fp++;
        else tn++;
        rows.push({ name: item.name, expected: item.scam ? 'Scam' : 'Benign', score: res.score, level: res.level, ok });
      }
      const acc = (((tp + tn) / liveSuite.length) * 100).toFixed(1);
      const prec = tp + fp ? ((tp / (tp + fp)) * 100).toFixed(1) : '100.0';
      const rec = tp + fn ? ((tp / (tp + fn)) * 100).toFixed(1) : '100.0';
      const fpr = fp + tn ? ((fp / (fp + tn)) * 100).toFixed(1) : '0.0';

      box.replaceChildren();
      const metrics = elem('div', null, 'benchmark-metrics');
      metrics.append(
        elem('span', `Accuracy: ${acc}%`),
        elem('span', `Precision: ${prec}%`),
        elem('span', `Recall: ${rec}%`),
        elem('span', `False Positives: ${fpr}%`)
      );
      const grid = elem('div', null, 'benchmark-grid');
      for (const r of rows) {
        const chip = elem('div', null, 'bench-chip ' + (r.ok ? 'pass' : 'fail'));
        chip.append(elem('strong', `${r.ok ? '✓' : '✗'} ${r.name}`), elem('span', `${r.expected} · ${r.score}/100 (${r.level})`));
        grid.append(chip);
      }
      box.append(metrics, grid);
      box.hidden = false;
    });
  }

  renderHistory();

  // Apple-style cursor-tracking liquid specular sheen on glass cards
  document.querySelectorAll('.glass').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
      card.style.setProperty('--my', `${e.clientY - rect.top}px`);
    });
  });

  // Apple-style staggered scroll-reveal transitions
  const revealTargets = document.querySelectorAll('.learn, .how, .report-strip, .learn-card');
  revealTargets.forEach((el, idx) => {
    el.classList.add('reveal-on-scroll');
    if (el.classList.contains('learn-card')) {
      el.style.transitionDelay = `${(idx % 3) * 75}ms`;
    }
  });
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('in-view');
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12 }
    );
    revealTargets.forEach((el) => io.observe(el));
  } else {
    revealTargets.forEach((el) => el.classList.add('in-view'));
  }
})();
