'use strict';

(function () {
  const $ = (id) => document.getElementById(id);
  let mode = 'message';
  let latest = null;
  const HISTORY_KEY = 'phishguard_recent_v1';

  const colors = {
    Low: '#30d158',
    Medium: '#ffd60a',
    High: '#ff453a'
  };

  const I18N = {
    en: {
      navAnalyze: 'Analyze', navLibrary: 'Safety library', navLab: 'Test lab', navHow: 'How it works',
      privacyPill: 'Private by design',
      eyebrow: 'YOUR EVERYDAY CYBER SAFETY COMPANION',
      heroTitle: 'Pause. Check.<br><span>Stay one step ahead.</span>',
      heroSub: 'A suspicious message? An unfamiliar link?<br>Spot the warning signs before you click, share or pay.',
      tag1: '✧ Explainable results', tag2: '⌁ No sign-up', tag3: '◈ On-device analysis',
      investigateKicker: '01 / INVESTIGATE', investigateTitle: 'What looks suspicious?',
      modeMsg: '≡  Message / text', modeUrl: '↗  Website link',
      pasteLabel: 'Paste the message you want to check', pasteBtn: '⎘ Paste',
      stayOnDevice: '⌁ Your input stays on this device',
      liveCheckLabel: 'Check URL reputation online (optional; sends only the URL to companion server)',
      liveStatus: 'Offline analysis is always available. Online lookup checks Google Safe Browsing / DNS when the companion server is running.',
      analyzeBtn: 'Analyze risk', clearBtn: 'Clear',
      inputHelp: 'Checks message intent, brand consistency, URL entropy, homoglyphs and app lures. Links are never opened.',
      tryExample: 'TRY AN EXAMPLE', exPhish: '↗ Phishing', exArrest: '⚑ Digital arrest', exApp: '▧ App scam', exBenign: '✓ Everyday message',
      understandKicker: '02 / UNDERSTAND', understandTitle: 'Your risk snapshot', resultStateReady: 'Ready to check',
      riskIndexLabel: 'RISK INDEX / 100', riskTitleDefault: 'A little caution. A lot of clarity.',
      riskDescDefault: 'Add a message or link to see its risk indicators and what to do next.',
      summaryDefault: 'Five checks. Clear reasons.<br>No mystery verdicts.', dlTxt: '↓  Report (.txt)',
      disclaimer: 'An indicative score, not a guarantee of safety or a malware scan.',
      learnKicker: 'BUILD YOUR DIGITAL INSTINCTS', learnTitle: 'Know the scam.<br><span>Break the pattern.</span>',
      learnSub: 'Three common threats. A few simple habits<br>that make a real difference.',
      card1Title: 'Phishing & deceptive links', card1Desc: 'A familiar logo or urgent message can hide a request for your password, OTP or money.',
      card2Title: 'Digital arrest scams', card2Desc: 'Someone claims to be an official, frightens you with a case, then demands money or secrecy.',
      card3Title: 'Malicious app lures', card3Desc: 'A “KYC update” or support request asks you to install an APK or give remote access.',
      labKicker: 'REAL REPORTS / TEST LAB', labTitle: 'Reported scams.<br><span>Test the detector.</span>',
      labSub: 'Source-backed examples and clearly labelled reconstructions. Defanged links are never opened.',
      benchKicker: 'LIVE EVIDENCE & VERIFICATION', benchTitle: 'On-device accuracy benchmark',
      benchSub: 'Run 20 real-world scams and tricky benign messages right in your browser to verify Precision, Recall, and False Positive Rate live.',
      benchBtn: '▶ Run 20-case self-test',
      howKicker: 'SIMPLE BY DESIGN', howTitle: 'From doubt to a next step.',
      step1Title: 'Paste', step1Desc: 'Add a suspicious message or URL (English, Hinglish, or Hindi).',
      step2Title: 'Check', step2Desc: 'Five weighted groups plus URL forensics, brand consistency, and n-gram similarity inspect it locally.',
      step3Title: 'Understand', step3Desc: 'See highlighted warning signs, the attacker\'s likely goal, and safer actions.',
      reportTitle: 'Already shared information or sent money?',
      reportSub: 'Contact your bank through an official channel (call 1930 in India) and report the incident promptly.',
      reportBtn: 'Official reporting portal ↗', footerTag: 'Built for awareness. Designed for everyday decisions.', safetyGuidance: 'Safety guidance ↗'
    },
    hi: {
      navAnalyze: 'जांचें', navLibrary: 'सुरक्षा पुस्तकालय', navLab: 'टेस्ट लैब', navHow: 'कैसे काम करता है',
      privacyPill: 'पूरी तरह निजी',
      eyebrow: 'आपका दैनिक साइबर सुरक्षा साथी',
      heroTitle: 'रुकें। जांचें।<br><span>एक कदम आगे रहें।</span>',
      heroSub: 'कोई संदिग्ध संदेश या अनजान लिंक?<br>क्लिक करने, शेयर करने या भुगतान करने से पहले चेतावनी के संकेत पहचानें।',
      tag1: '✧ स्पष्ट परिणाम', tag2: '⌁ बिना साइन-अप', tag3: '◈ डिवाइस पर जांच',
      investigateKicker: '01 / जांच', investigateTitle: 'क्या संदिग्ध लग रहा है?',
      modeMsg: '≡  संदेश / टेक्स्ट', modeUrl: '↗  वेबसाइट लिंक',
      pasteLabel: 'जांचने के लिए संदेश पेस्ट करें', pasteBtn: '⎘ पेस्ट',
      stayOnDevice: '⌁ आपका डेटा आपके डिवाइस पर ही रहता है',
      liveCheckLabel: 'ऑनलाइन URL प्रतिष्ठा जांचें (वैकल्पिक)',
      liveStatus: 'ऑफ़लाइन जांच हमेशा उपलब्ध है।',
      analyzeBtn: 'जोखिम जांचें', clearBtn: 'साफ़ करें',
      inputHelp: 'संदेश के इरादे, ब्रांड मिलान और लिंक संरचना की जांच करता है। लिंक कभी खोले नहीं जाते।',
      tryExample: 'उदाहरण आज़माएँ', exPhish: '↗ फ़िशिंग', exArrest: '⚑ डिजिटल अरेस्ट', exApp: '▧ ऐप घोटाला', exBenign: '✓ सामान्य संदेश',
      understandKicker: '02 / समझें', understandTitle: 'आपका जोखिम सारांश', resultStateReady: 'जांच के लिए तैयार',
      riskIndexLabel: 'जोखिम सूचकांक / 100', riskTitleDefault: 'थोड़ी सावधानी। पूरी स्पष्टता।',
      riskDescDefault: 'संकेत और अगले कदम देखने के लिए संदेश या लिंक जोड़ें।',
      summaryDefault: 'पांच जांच। स्पष्ट कारण।<br>कोई अस्पष्ट निर्णय नहीं।', dlTxt: '↓  रिपोर्ट (.txt)',
      disclaimer: 'यह एक संकेतक स्कोर है, सुरक्षा की गारंटी नहीं।',
      learnKicker: 'डिजिटल समझ बढ़ाएँ', learnTitle: 'घोटाले को पहचानें।<br><span>जाल से बचें।</span>',
      learnSub: 'तीन आम खतरे। कुछ सरल आदतें जो बड़ा फर्क लाती हैं।',
      card1Title: 'फ़िशिंग और नकली लिंक', card1Desc: 'जाना-पहचाना नाम या जल्दबाज़ी भरा संदेश आपके पासवर्ड या ओटीपी के लिए जाल हो सकता है।',
      card2Title: 'डिजिटल अरेस्ट घोटाला', card2Desc: 'कोई अधिकारी बनकर केस का डर दिखाता है और पैसे या गोपनीयता की मांग करता है।',
      card3Title: 'खतरनाक ऐप का लालच', card3Desc: 'KYC अपडेट या सहायता के नाम पर APK इंस्टॉल करने या स्क्रीन शेयर करने को कहा जाता है।',
      labKicker: 'वास्तविक रिपोर्ट / टेस्ट लैब', labTitle: 'रिपोर्ट किए गए घोटाले।<br><span>डिटेक्टर जांचें।</span>',
      labSub: 'सरकारी सलाह और वास्तविक उदाहरणों पर आधारित परीक्षण।',
      benchKicker: 'लाइव प्रमाण और सत्यापन', benchTitle: 'डिवाइस पर सटीकता बेंचमार्क',
      benchSub: 'ब्राउज़र में 20 वास्तविक घोटालों और सामान्य संदेशों पर सटीकता जांचें।',
      benchBtn: '▶ 20-केस सेल्फ़-टेस्ट चलाएँ',
      howKicker: 'सरल डिज़ाइन', howTitle: 'संदेह से सही कदम तक।',
      step1Title: 'पेस्ट करें', step1Desc: 'संदिग्ध संदेश या URL दर्ज करें।',
      step2Title: 'जांचें', step2Desc: 'पांच नियम समूह और URL फ़ोरेंसिक स्थानीय रूप से जांचते हैं।',
      step3Title: 'समझें', step3Desc: 'हाइलाइट किए गए संकेत और सुरक्षित अगले कदम देखें।',
      reportTitle: 'क्या आपने पहले ही जानकारी या पैसे भेज दिए हैं?',
      reportSub: 'तुरंत अपने बैंक से संपर्क करें (भारत में 1930 पर कॉल करें) और शिकायत दर्ज करें।',
      reportBtn: 'आधिकारिक रिपोर्टिंग पोर्टल ↗', footerTag: 'जागरूकता के लिए निर्मित।', safetyGuidance: 'सुरक्षा मार्गदर्शन ↗'
    },
    kn: {
      navAnalyze: 'ಪರಿಶೀಲಿಸಿ', navLibrary: 'ಸುರಕ್ಷತಾ ಮಾಹಿತಿ', navLab: 'ಟೆಸ್ಟ್ ಲ್ಯಾಬ್', navHow: 'ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ',
      privacyPill: 'ಖಾಸಗಿ ವಿನ್ಯಾಸ',
      eyebrow: 'ನಿಮ್ಮ ದೈನಂದಿನ ಸೈಬರ್ ಸುರಕ್ಷತಾ ಸಂಗಾತಿ',
      heroTitle: 'ನಿಲ್ಲಿಸಿ. ಪರಿಶೀಲಿಸಿ.<br><span>ಒಂದು ಹೆಜ್ಜೆ ಮುಂದಿರಿ.</span>',
      heroSub: 'ಸಂಶಯಾಸ್ಪದ ಸಂದೇಶವೇ? ಅಪರಿಚಿತ ಲಿಂಕ್ ಇದೆಯೇ?<br>ಕ್ಲಿಕ್ ಮಾಡುವ, ಹಂಚಿಕೊಳ್ಳುವ ಅಥವಾ ಹಣ ಕಳುಹಿಸುವ ಮೊದಲು ಎಚ್ಚರಿಕೆ ಚಿಹ್ನೆಗಳನ್ನು ಗುರುತಿಸಿ.',
      tag1: '✧ ಸ್ಪಷ್ಟ ಫಲಿತಾಂಶಗಳು', tag2: '⌁ ಸೈನ್-ಅಪ್ ಇಲ್ಲ', tag3: '◈ ಸಾಧನದಲ್ಲೇ ವಿಶ್ಲೇಷಣೆ',
      investigateKicker: '01 / ತನಿಖೆ', investigateTitle: 'ಏನು ಸಂಶಯಾಸ್ಪದವಾಗಿದೆ?',
      modeMsg: '≡  ಸಂದೇಶ / ಪಠ್ಯ', modeUrl: '↗  ವೆಬ್‌ಸೈಟ್ ಲಿಂಕ್',
      pasteLabel: 'ಪರಿಶೀಲಿಸಬೇಕಾದ ಸಂದೇಶವನ್ನು ಅಂಟಿಸಿ', pasteBtn: '⎘ ಅಂಟಿಸಿ',
      stayOnDevice: '⌁ ನಿಮ್ಮ ಮಾಹಿತಿ ನಿಮ್ಮ ಸಾಧನದಲ್ಲೇ ಉಳಿಯುತ್ತದೆ',
      liveCheckLabel: 'ಆನ್‌ಲೈನ್ URL ಖ್ಯಾತಿ ಪರಿಶೀಲಿಸಿ (ಐಚ್ಛಿಕ)',
      liveStatus: 'ಆಫ್‌ಲೈನ್ ವಿಶ್ಲೇಷಣೆ ಯಾವಾಗಲೂ ಲಭ್ಯವಿದೆ.',
      analyzeBtn: 'ಅಪಾಯ ಪರಿಶೀಲಿಸಿ', clearBtn: 'ಅಳಿಸಿ',
      inputHelp: 'ಸಂದೇಶದ ಉದ್ದೇಶ, ಬ್ರ್ಯಾಂಡ್ ಹೊಂದಾಣಿಕೆ ಮತ್ತು ಲಿಂಕ್ ರಚನೆಯನ್ನು ಪರಿಶೀಲಿಸುತ್ತದೆ. ಲಿಂಕ್‌ಗಳನ್ನು ಎಂದಿಗೂ ತೆರೆಯುವುದಿಲ್ಲ.',
      tryExample: 'ಉದಾಹರಣೆ ಪ್ರಯತ್ನಿಸಿ', exPhish: '↗ ಫಿಶಿಂಗ್', exArrest: '⚑ ಡಿಜಿಟಲ್ ಅರೆಸ್ಟ್', exApp: '▧ ಆ್ಯಪ್ ವಂಚನೆ', exBenign: '✓ ಸಾಮಾನ್ಯ ಸಂದೇಶ',
      understandKicker: '02 / ಅರ್ಥಮಾಡಿಕೊಳ್ಳಿ', understandTitle: 'ನಿಮ್ಮ ಅಪಾಯದ ಸಾರಾಂಶ', resultStateReady: 'ಪರಿಶೀಲನೆಗೆ ಸಿದ್ಧ',
      riskIndexLabel: 'ಅಪಾಯ ಸೂಚ್ಯಂಕ / 100', riskTitleDefault: 'ಸ್ವಲ್ಪ ಎಚ್ಚರಿಕೆ. ಸಂಪೂರ್ಣ ಸ್ಪಷ್ಟತೆ.',
      riskDescDefault: 'ಅಪಾಯದ ಸೂಚನೆಗಳು ಮತ್ತು ಮುಂದಿನ ಕ್ರಮಗಳನ್ನು ನೋಡಲು ಸಂದೇಶ ಅಥವಾ ಲಿಂಕ್ ಸೇರಿಸಿ.',
      summaryDefault: 'ಐದು ಪರಿಶೀಲನೆಗಳು. ಸ್ಪಷ್ಟ ಕಾರಣಗಳು.<br>ಯಾವುದೇ ಗೊಂದಲವಿಲ್ಲ.', dlTxt: '↓  ವರದಿ (.txt)',
      disclaimer: 'ಇದು ಸೂಚಕ ಸ್ಕೋರ್ ಮಾತ್ರ, ಸುರಕ್ಷತೆಯ ಖಾತರಿಯಲ್ಲ.',
      learnKicker: 'ಡಿಜಿಟಲ್ ಅರಿವು ಬೆಳೆಸಿಕೊಳ್ಳಿ', learnTitle: 'ವಂಚನೆಯನ್ನು ಗುರುತಿಸಿ.<br><span>ಜಾಲದಿಂದ ತಪ್ಪಿಸಿಕೊಳ್ಳಿ.</span>',
      learnSub: 'ಮೂರು ಸಾಮಾನ್ಯ ಬೆದರಿಕೆಗಳು ಮತ್ತು ಸುರಕ್ಷಿತ ಅಭ್ಯಾಸಗಳು.',
      card1Title: 'ಫಿಶಿಂಗ್ ಮತ್ತು ನಕಲಿ ಲಿಂಕ್‌ಗಳು', card1Desc: 'ಪರಿಚಿತ ಹೆಸರು ಅಥವಾ ತುರ್ತು ಸಂದೇಶವು ನಿಮ್ಮ ಪಾಸ್‌ವರ್ಡ್ ಅಥವಾ OTP ಕದಿಯುವ ಜಾಲವಾಗಿರಬಹುದು.',
      card2Title: 'ಡಿಜಿಟಲ್ ಅರೆಸ್ಟ್ ವಂಚನೆ', card2Desc: 'ಅಧಿಕಾರಿಗಳಂತೆ ನಟಿಸಿ ಕೇಸ್ ಭಯ ಹುಟ್ಟಿಸಿ ಹಣ ಅಥವಾ ಗೌಪ್ಯತೆ ಕೇಳುವ ವಂಚನೆ.',
      card3Title: 'ಅಪಾಯಕಾರಿ ಆ್ಯಪ್ ಆಮಿಷ', card3Desc: 'KYC ಅಪ್‌ಡೇಟ್ ಹೆಸರಿನಲ್ಲಿ APK ಇನ್‌ಸ್ಟಾಲ್ ಮಾಡಲು ಅಥವಾ ರಿಮೋಟ್ ಆ್ಯಕ್ಸೆಸ್ ಕೇಳುತ್ತಾರೆ.',
      labKicker: 'ನೈಜ ವರದಿಗಳು / ಟೆಸ್ಟ್ ಲ್ಯಾಬ್', labTitle: 'ವರದಿಯಾದ ವಂಚನೆಗಳು.<br><span>ಡಿಟೆಕ್ಟರ್ ಪರೀಕ್ಷಿಸಿ.</span>',
      labSub: 'ಅಧಿಕೃತ ಸಲಹೆಗಳು ಮತ್ತು ನೈಜ ಉದಾಹರಣೆಗಳ ಪರೀಕ್ಷೆ.',
      benchKicker: 'ನೇರ ಪುರಾವೆ ಮತ್ತು ಪರಿಶೀಲನೆ', benchTitle: 'ಸಾಧನದಲ್ಲೇ ನಿಖರತೆ ಮಾಪನ',
      benchSub: 'ನಿಮ್ಮ ಬ್ರೌಸರ್‌ನಲ್ಲೇ 20 ನೈಜ ವಂಚನೆಗಳು ಮತ್ತು ಸಾಮಾನ್ಯ ಸಂದೇಶಗಳನ್ನು ಪರೀಕ್ಷಿಸಿ.',
      benchBtn: '▶ 20-ಕೇಸ್ ಸ್ವಯಂ-ಪರೀಕ್ಷೆ ನಡೆಸಿ',
      howKicker: 'ಸರಳ ವಿನ್ಯಾಸ', howTitle: 'ಸಂಶಯದಿಂದ ಸುರಕ್ಷಿತ ಹೆಜ್ಜೆಗೆ.',
      step1Title: 'ಅಂಟಿಸಿ', step1Desc: 'ಸಂಶಯಾಸ್ಪದ ಸಂದೇಶ ಅಥವಾ URL ಹಾಕಿ.',
      step2Title: 'ಪರಿಶೀಲಿಸಿ', step2Desc: 'ಐದು ನಿಯಮ ಗುಂಪುಗಳು ಮತ್ತು URL ಫೋರೆನ್ಸಿಕ್ಸ್ ಸ್ಥಳೀಯವಾಗಿ ಪರಿಶೀಲಿಸುತ್ತವೆ.',
      step3Title: 'ಅರ್ಥಮಾಡಿಕೊಳ್ಳಿ', step3Desc: 'ಹೈಲೈಟ್ ಮಾಡಿದ ಎಚ್ಚರಿಕೆಗಳು ಮತ್ತು ಸುರಕ್ಷಿತ ಕ್ರಮಗಳನ್ನು ನೋಡಿ.',
      reportTitle: 'ಈಗಾಗಲೇ ಮಾಹಿತಿ ಅಥವಾ ಹಣ ಕಳುಹಿಸಿದ್ದೀರಾ?',
      reportSub: 'ತಕ್ಷಣ ನಿಮ್ಮ ಬ್ಯಾಂಕ್ ಅನ್ನು ಸಂಪರ್ಕಿಸಿ (ಭಾರತದಲ್ಲಿ 1930 ಗೆ ಕರೆ ಮಾಡಿ) ಮತ್ತು ದೂರು ದಾಖಲಿಸಿ.',
      reportBtn: 'ಅಧಿಕೃತ ದೂರು ಪೋರ್ಟಲ್ ↗', footerTag: 'ಜಾಗೃತಿಗಾಗಿ ನಿರ್ಮಿಸಲಾಗಿದೆ.', safetyGuidance: 'ಸುರಕ್ಷತಾ ಮಾರ್ಗದರ್ಶಿ ↗'
    },
    ta: {
      navAnalyze: 'சரிபார்', navLibrary: 'பாதுகாப்பு நூலகம்', navLab: 'சோதனை ஆய்வகம்', navHow: 'எப்படி செயல்படுகிறது',
      privacyPill: 'தனியுரிமை வடிவமைப்பு',
      eyebrow: 'உங்கள் தினசரி சைபர் பாதுகாப்பு துணை',
      heroTitle: 'நிறுத்துங்கள். சரிபாருங்கள்.<br><span>ஒரு படி முன்னே இருங்கள்.</span>',
      heroSub: 'சந்தேகத்திற்கிடமான செய்தி அல்லது புதிய இணைப்பா?<br>கிளிக் செய்வதற்கு முன் எச்சரிக்கை அறிகுறிகளைக் கண்டறியுங்கள்.',
      tag1: '✧ தெளிவான முடிவுகள்', tag2: '⌁ பதிவு தேவையில்லை', tag3: '◈ சாதனத்திலேயே ஆய்வு',
      investigateKicker: '01 / ஆய்வு', investigateTitle: 'எது சந்தேகமாக உள்ளது?',
      modeMsg: '≡  செய்தி / உரை', modeUrl: '↗  இணைய இணைப்பு',
      pasteLabel: 'சரிபார்க்க வேண்டிய செய்தியை ஒட்டவும்', pasteBtn: '⎘ ஒட்டு',
      stayOnDevice: '⌁ உங்கள் தகவல் உங்கள் சாதனத்திலேயே இருக்கும்',
      liveCheckLabel: 'ஆன்லைன் URL மதிப்பீடு (விருப்பம்)',
      liveStatus: 'ஆஃப்லைன் ஆய்வு எப்போதும் கிடைக்கும்.',
      analyzeBtn: 'ஆபத்தை சரிபார்', clearBtn: 'அழி',
      inputHelp: 'செய்தி நோக்கம், பிராண்ட் பொருத்தம் மற்றும் இணைப்பு அமைப்பை ஆய்வு செய்கிறது.',
      tryExample: 'உதாரணத்தை முயற்சிக்கவும்', exPhish: '↗ ஃபிஷிங்', exArrest: '⚑ டிஜிட்டல் கைது', exApp: '▧ ஆப் மோசடி', exBenign: '✓ சாதாரண செய்தி',
      understandKicker: '02 / புரிந்துகொள்ளுங்கள்', understandTitle: 'உங்கள் ஆபத்து சுருக்கம்', resultStateReady: 'சரிபார்க்கத் தயார்',
      riskIndexLabel: 'ஆபத்து குறியீடு / 100', riskTitleDefault: 'சிறிய எச்சரிக்கை. முழுத் தெளிவு.',
      riskDescDefault: 'அறிகுறிகளைக் காண செய்தி அல்லது இணைப்பை உள்ளிடவும்.',
      summaryDefault: 'ஐந்து சோதனைகள். தெளிவான காரணங்கள்.', dlTxt: '↓  அறிக்கை (.txt)',
      disclaimer: 'இது வழிகாட்டி மதிப்பெண் மட்டுமே, பாதுகாப்பு உத்தரவாதம் அல்ல.',
      learnKicker: 'டிஜிட்டல் விழிப்புணர்வு', learnTitle: 'மோசடியை அடையாளம் காணுங்கள்.<br><span>பாதுகாப்பாக இருங்கள்.</span>',
      learnSub: 'மூன்று பொதுவான அச்சுறுத்தல்கள் மற்றும் எளிய பாதுகாப்பு பழக்கங்கள்.',
      card1Title: 'ஃபிஷிங் & போலி இணைப்புகள்', card1Desc: 'அவசர செய்தி உங்கள் கடவுச்சொல் அல்லது OTP-ஐ திருடும் வலையாக இருக்கலாம்.',
      card2Title: 'டிஜிட்டல் கைது மோசடி', card2Desc: 'அதிகாரி போல நடித்து மிரட்டி பணம் கேட்கும் மோசடி.',
      card3Title: 'ஆபத்தான ஆப் தூண்டில்', card3Desc: 'KYC புதுப்பிப்பு என்ற பெயரில் APK நிறுவச் சொல்வார்கள்.',
      labKicker: 'உண்மை அறிக்கைகள்', labTitle: 'பதிவான மோசடிகள்.<br><span>சோதிக்கவும்.</span>',
      labSub: 'உண்மையான மோசடி உதாரணங்களைச் சோதித்துப் பாருங்கள்.',
      benchKicker: 'நேரடி சரிபார்ப்பு', benchTitle: 'சாதனத் துல்லிய அளவீடு',
      benchSub: '20 சோதனைகளில் துல்லியத்தை நேரடியாகச் சரிபார்க்கவும்.',
      benchBtn: '▶ 20-வழக்கு சோதனை',
      howKicker: 'எளிய வடிவமைப்பு', howTitle: 'சந்தேகத்திலிருந்து பாதுகாப்பான நடவடிக்கைக்கு.',
      step1Title: 'ஒட்டவும்', step1Desc: 'சந்தேக செய்தி அல்லது URL-ஐ உள்ளிடவும்.',
      step2Title: 'சரிபார்க்கவும்', step2Desc: 'ஐந்து விதிகள் உள்ளூரில் ஆய்வு செய்கின்றன.',
      step3Title: 'புரிந்துகொள்ளுங்கள்', step3Desc: 'அறிகுறிகள் மற்றும் அடுத்த கட்டத்தைக் காண்க.',
      reportTitle: 'ஏற்கனவே தகவல் அல்லது பணம் அனுப்பிவிட்டீர்களா?',
      reportSub: 'உடனே வங்கியைத் தொடர்பு கொள்ளுங்கள் (இந்தியாவில் 1930) மற்றும் புகார் அளிக்கவும்.',
      reportBtn: 'அதிகாரப்பூர்வ புகார் தளம் ↗', footerTag: 'விழிப்புணர்வுக்காக உருவாக்கப்பட்டது.', safetyGuidance: 'பாதுகாப்பு வழிகாட்டி ↗'
    },
    te: {
      navAnalyze: 'తనిఖీ', navLibrary: 'భద్రతా లైబ్రరీ', navLab: 'టెస్ట్ ల్యాబ్', navHow: 'ఎలా పనిచేస్తుంది',
      privacyPill: 'గోప్యమైన డిజైన్',
      eyebrow: 'మీ రోజువారీ సైబర్ భద్రతా సహాయకుడు',
      heroTitle: 'ఆగండి. తనిఖీ చేయండి.<br><span>ఒక అడుగు ముందుండండి.</span>',
      heroSub: 'అనుమానాస్పద సందేశం లేదా తెలియని లింక్ ఉందా?<br>క్లిక్ చేసే ముందు హెచ్చరిక సంకేతాలను గుర్తించండి.',
      tag1: '✧ స్పష్టమైన ఫలితాలు', tag2: '⌁ సైన్-అప్ లేదు', tag3: '◈ పరికరంలోనే విశ్లేషణ',
      investigateKicker: '01 / విచారణ', investigateTitle: 'ఏది అనుమానాస్పదంగా ఉంది?',
      modeMsg: '≡  సందేశం / టెక్స్ట్', modeUrl: '↗  వెబ్‌సైట్ లింక్',
      pasteLabel: 'తనిఖీ చేయవలసిన సందేశాన్ని అతికించండి', pasteBtn: '⎘ అతికించు',
      stayOnDevice: '⌁ మీ సమాచారం మీ పరికరంలోనే ఉంటుంది',
      liveCheckLabel: 'ఆన్‌లైన్ URL తనిఖీ (ఐచ్ఛికం)',
      liveStatus: 'ఆఫ్‌లైన్ విశ్లేషణ ఎల్లప్పుడూ అందుబాటులో ఉంటుంది.',
      analyzeBtn: 'ప్రమాదాన్ని తనిఖీ చేయండి', clearBtn: 'క్లియర్',
      inputHelp: 'సందేశ ఉద్దేశ్యం, బ్రాండ్ సరిపోలిక మరియు లింక్ నిర్మాణాన్ని తనిఖీ చేస్తుంది.',
      tryExample: 'ఉదాహరణ ప్రయత్నించండి', exPhish: '↗ ఫిషింగ్', exArrest: '⚑ డిజిటల్ అరెస్ట్', exApp: '▧ యాప్ మోసం', exBenign: '✓ సాధారణ సందేశం',
      understandKicker: '02 / అర్థం చేసుకోండి', understandTitle: 'మీ ప్రమాద సారాంశం', resultStateReady: 'తనిఖీకి సిద్ధం',
      riskIndexLabel: 'ప్రమాద సూచిక / 100', riskTitleDefault: 'కొంచెం జాగ్రత్త. పూర్తి స్పష్టత.',
      riskDescDefault: 'సూచనలు మరియు తదుపరి చర్యలను చూడటానికి సందేశం లేదా లింక్ జోడించండి.',
      summaryDefault: 'ఐదు తనిఖీలు. స్పష్టమైన కారణాలు.', dlTxt: '↓  నివేదిక (.txt)',
      disclaimer: 'ఇది సూచిక స్కోరు మాత్రమే, భద్రతకు హామీ కాదు.',
      learnKicker: 'డిజిటల్ అవగాహన', learnTitle: 'మోసాన్ని గుర్తించండి.<br><span>జాగ్రత్తగా ఉండండి.</span>',
      learnSub: 'మూడు సాధారణ ముప్పులు మరియు సురక్షిత అలవాట్లు.',
      card1Title: 'ఫిషింగ్ & నకిలీ లింక్‌లు', card1Desc: 'తెలిసిన పేరు లేదా అత్యవసర సందేశం మీ పాస్‌వర్డ్ లేదా OTP దొంగిలించే ఉచ్చు కావచ్చు.',
      card2Title: 'డిజిటల్ అరెస్ట్ మోసం', card2Desc: 'అధికారిగా నటించి కేసు భయంతో డబ్బు డిమాండ్ చేస్తారు.',
      card3Title: 'ప్రమాదకర యాప్ ఆశ', card3Desc: 'KYC అప్‌డేట్ పేరుతో APK ఇన్‌స్టాల్ చేయమని అడుగుతారు.',
      labKicker: 'నివేదిత మోసాలు / ల్యాబ్', labTitle: 'నమోదైన మోసాలు.<br><span>పరీక్షించండి.</span>',
      labSub: 'అధికారిక సూచనలు మరియు నిజమైన ఉదాహరణలతో పరీక్ష.',
      benchKicker: 'ప్రత్యక్ష ధృవీకరణ', benchTitle: 'ఖచ్చితత్వ బెంచ్‌మార్క్',
      benchSub: 'బ్రౌజర్‌లో 20 కేసులతో ఖచ్చితత్వాన్ని తనిఖీ చేయండి.',
      benchBtn: '▶ 20-కేసుల స్వీయ-పరీక్ష',
      howKicker: 'సరళమైన డిజైన్', howTitle: 'సందేహం నుండి సురక్షిత చర్యకు.',
      step1Title: 'అతికించండి', step1Desc: 'అనుమానాస్పద సందేశం లేదా URL నమోదు చేయండి.',
      step2Title: 'తనిఖీ చేయండి', step2Desc: 'ఐదు నియమాలు స్థానికంగా తనిఖీ చేస్తాయి.',
      step3Title: 'అర్థం చేసుకోండి', step3Desc: 'హైలైట్ చేసిన సంకేతాలు మరియు సురక్షిత చర్యలను చూడండి.',
      reportTitle: 'ఇప్పటికే సమాచారం లేదా డబ్బు పంపారా?',
      reportSub: 'వెంటనే మీ బ్యాంక్‌ను సంప్రదించండి (భారతదేశంలో 1930 కు కాల్ చేయండి) మరియు ఫిర్యాదు చేయండి.',
      reportBtn: 'అధికారిక పోర్టల్ ↗', footerTag: 'అవగాహన కోసం రూపొందించబడింది.', safetyGuidance: 'భద్రతా మార్గదర్శి ↗'
    }
  };

  const langSelect = $('lang-select');
  if (langSelect) {
    langSelect.addEventListener('change', () => {
      const lang = langSelect.value;
      document.documentElement.lang = lang;
      const dict = I18N[lang] || I18N.en;
      document.querySelectorAll('[data-i18n]').forEach((el) => {
        const key = el.dataset.i18n;
        if (!dict[key]) return;
        if (key === 'heroTitle' || key === 'heroSub' || key === 'summaryDefault' || key === 'learnTitle' || key === 'learnSub' || key === 'labTitle') {
          el.innerHTML = dict[key];
        } else {
          el.textContent = dict[key];
        }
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
      const panelRect = $('result-panel').getBoundingClientRect();
      if (panelRect.top >= window.innerHeight * 0.72) {
        $('result-panel').scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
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

  // Lightweight zero-dependency WebGL GLSL fluid background glow (with CSS fallback)
  let targetX = 0.65, targetY = 0.65;
  let curX = targetX, curY = targetY;
  let velX = 0, velY = 0;

  window.addEventListener('pointermove', (e) => {
    targetX = e.clientX / Math.max(1, window.innerWidth);
    targetY = 1.0 - e.clientY / Math.max(1, window.innerHeight);
  }, { passive: true });

  let startedWebGL = false;
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    try {
      const canvas = document.createElement('canvas');
      canvas.className = 'bg-canvas';
      const gl = canvas.getContext('webgl', { alpha: true, antialias: false, powerPreference: 'low-power' });
      if (gl) {
        document.body.prepend(canvas);
        const compile = (type, src) => {
          const s = gl.createShader(type);
          gl.shaderSource(s, src);
          gl.compileShader(s);
          return s;
        };
        const prog = gl.createProgram();
        gl.attachShader(prog, compile(gl.VERTEX_SHADER, 'attribute vec2 a_pos;void main(){gl_Position=vec4(a_pos,0.0,1.0);}'));
        gl.attachShader(
          prog,
          compile(
            gl.FRAGMENT_SHADER,
            `precision mediump float;
             uniform float u_time;
             uniform vec2 u_res;
             uniform vec2 u_mouse;
             uniform vec2 u_vel;
             void main() {
               vec2 uv = gl_FragCoord.xy / u_res;
               float aspect = u_res.x / max(1.0, u_res.y);
               vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);
               vec2 m = vec2((u_mouse.x - 0.5) * aspect, u_mouse.y - 0.5);
               vec2 delta = p - m;
               float dist = length(delta);

               // Domain-warped fluid ribbons that bend & ripple around the cursor (no bright spotlight)
               float pull = exp(-dist * 2.2);
               vec2 flow = p - delta * pull * 0.28 - u_vel * pull * 1.4;
               float w1 = sin(flow.x * 3.1 + u_time * 0.45 + cos(flow.y * 2.4 - u_time * 0.35));
               float w2 = cos(flow.y * 3.4 - u_time * 0.38 + sin(flow.x * 2.8 + u_time * 0.3));
               float fluid = smoothstep(-0.2, 0.9, (w1 + w2) * 0.5);

               vec3 emerald = vec3(0.14, 0.72, 0.52);
               vec3 sky = vec3(0.12, 0.48, 0.88);
               vec3 col = mix(sky, emerald, fluid) * (0.14 + pull * 0.14);
               float alpha = clamp(fluid * 0.16 + pull * 0.08, 0.0, 0.24);
               gl_FragColor = vec4(col, alpha);
             }`
          )
        );
        gl.linkProgram(prog);
        gl.useProgram(prog);

        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        const loc = gl.getAttribLocation(prog, 'a_pos');
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

        const uTime = gl.getUniformLocation(prog, 'u_time');
        const uRes = gl.getUniformLocation(prog, 'u_res');
        const uMouse = gl.getUniformLocation(prog, 'u_mouse');
        const uVel = gl.getUniformLocation(prog, 'u_vel');

        const resize = () => {
          const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
          canvas.width = Math.floor(window.innerWidth * dpr);
          canvas.height = Math.floor(window.innerHeight * dpr);
          gl.viewport(0, 0, canvas.width, canvas.height);
        };
        resize();
        window.addEventListener('resize', resize);

        const startTime = performance.now();
        function renderWebGL(now) {
          const prevX = curX, prevY = curY;
          curX += (targetX - curX) * 0.1;
          curY += (targetY - curY) * 0.1;
          velX = velX * 0.84 + (curX - prevX) * 0.7;
          velY = velY * 0.84 + (curY - prevY) * 0.7;

          gl.uniform1f(uTime, (now - startTime) * 0.001);
          gl.uniform2f(uRes, canvas.width, canvas.height);
          gl.uniform2f(uMouse, curX, curY);
          gl.uniform2f(uVel, velX, velY);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
          requestAnimationFrame(renderWebGL);
        }
        requestAnimationFrame(renderWebGL);
        startedWebGL = true;
      }
    } catch {
      startedWebGL = false;
    }
  }

  if (!startedWebGL) {
    const glow = document.createElement('div');
    glow.className = 'cursor-glow';
    const blobA = document.createElement('div');
    blobA.className = 'glow-blob glow-blob-a';
    const blobB = document.createElement('div');
    blobB.className = 'glow-blob glow-blob-b';
    glow.append(blobB, blobA);
    document.body.prepend(glow);

    let ax = window.innerWidth * 0.65, ay = window.innerHeight * 0.35;
    function animateFallback(t) {
      const tx = targetX * window.innerWidth;
      const ty = (1 - targetY) * window.innerHeight;
      ax += (tx - ax) * 0.1;
      ay += (ty - ay) * 0.1;
      const breathe = 1 + Math.sin(t * 0.002) * 0.08;
      blobA.style.transform = `translate3d(${(ax - 170).toFixed(1)}px, ${(ay - 120).toFixed(1)}px, 0) scale(${breathe.toFixed(3)})`;
      blobB.style.transform = `translate3d(${(ax - 220).toFixed(1)}px, ${(ay - 150).toFixed(1)}px, 0) scale(${(1.05).toFixed(3)})`;
      requestAnimationFrame(animateFallback);
    }
    requestAnimationFrame(animateFallback);
  }

  // Subtle scroll-reveal transitions
  const revealTargets = document.querySelectorAll('.learn, .how, .report-strip, .learn-card');
  revealTargets.forEach((el, idx) => {
    el.classList.add('reveal-on-scroll');
    if (el.classList.contains('learn-card')) {
      el.style.transitionDelay = `${(idx % 3) * 60}ms`;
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
      { threshold: 0.1 }
    );
    revealTargets.forEach((el) => io.observe(el));
  } else {
    revealTargets.forEach((el) => el.classList.add('in-view'));
  }
})();
