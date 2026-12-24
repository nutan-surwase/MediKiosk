// Medikiosk language dictionary
export const LANGS = [
  { code: "en", label: "English", native: "English" },
  { code: "hi", label: "Hindi", native: "हिंदी" },
  { code: "mr", label: "Marathi", native: "मराठी" },
  { code: "ta", label: "Tamil", native: "தமிழ்" },
  { code: "te", label: "Telugu", native: "తెలుగు" },
  { code: "kn", label: "Kannada", native: "ಕನ್ನಡ" },
  { code: "bn", label: "Bengali", native: "বাংলা" },
  { code: "gu", label: "Gujarati", native: "ગુજરાતી" },
];

export const dict = {
  // ---- Brand / global ----
  brandName: { hi: "Medikiosk", mr: "Medikiosk", en: "Medikiosk" },
  brandTag: {
    hi: "महाराष्ट्र सार्वजनिक स्वास्थ्य विभाग हेतु प्रस्तावित प्रणाली",
    mr: "महाराष्ट्र सार्वजनिक आरोग्य विभागासाठी प्रस्तावित प्रणाली",
    en: "A patient-first digital health access service",
  },
  skipToDemo: { hi: "सीधे शुरू करें", mr: "थेट सुरू करा", en: "Skip ahead" },

  // ---- Nav ----
  navHow: { hi: "कैसे काम करता है", mr: "कसे कार्य करते", en: "How it works" },
  navPortals: { hi: "पोर्टल", mr: "पोर्टल्स", en: "Portals" },
  navAyush: { hi: "आयुष मूल्यांकन", mr: "आयुष मूल्यांकन", en: "Ayush Assessment" },
  navArch: { hi: "तंत्र-रचना", mr: "रचना", en: "Architecture" },
  navPrivacy: { hi: "गोपनीयता", mr: "गोपनीयता", en: "Privacy" },
  navDemo: { hi: "शुरू करें", mr: "सुरू करा", en: "Get started" },

  // ---- Hero ----
  heroEyebrow: {
    hi: "SIH 2026 · रुग्ण केस-टेकिंग सॉफ़्टवेयर",
    mr: "SIH 2026 · रुग्ण केस-टेकिंग सॉफ्टवेअर",
    en: "SIH 2026 · Patient Case-Taking Software",
  },
  heroTitle: {
    hi: "डॉक्टर तक पहुँचने से पहले, मरीज़ की पूरी कहानी तैयार",
    mr: "डॉक्टरांपर्यंत पोहोचण्याआधी, रुग्णाची संपूर्ण कहाणी तयार",
    en: "Before the doctor, the patient's full story — already written",
  },
  heroSub: {
    hi: "भीड़ भरे OPD में मरीज़ अपनी भाषा में बोलकर या टच करके इतिहास बताता है। Medikiosk उसे संरचित करता है और डॉक्टर को तैयार सार देता है।",
    mr: "गर्दीच्या OPD मध्ये रुग्ण स्वतःच्या भाषेत बोलून किंवा टच करून इतिहास सांगतो. Medikiosk तो व्यवस्थित करून डॉक्टरांना तयार सारांश देते.",
    en: "In a crowded OPD, the patient speaks or taps their history in their own language. Medikiosk structures it and hands the doctor a ready summary.",
  },
  heroCtaPrimary: { hi: "रोगी के रूप में डेमो देखें", mr: "रुग्ण म्हणून डेमो पहा", en: "Try as patient" },
  heroCtaSecondary: { hi: "पूरा प्रवाह देखें", mr: "संपूर्ण प्रवाह पहा", en: "See full workflow" },
  heroStat1n: { hi: "—", mr: "—", en: "—" },
  heroStat1l: { hi: "समय-बचत मापी नहीं गई", mr: "वेळ-बचत मोजलेली नाही", en: "time saved not measured" },
  heroStat2n: { hi: "८", mr: "८", en: "8" },
  heroStat2l: { hi: "समर्थित भाषाएँ", mr: "समर्थित भाषा", en: "supported languages" },
  heroStat3n: { hi: "✓", mr: "✓", en: "✓" },
  heroStat3l: { hi: "मानव सत्यापन आवश्यक", mr: "मानवी पडताळणी आवश्यक", en: "human verification required" },
  heroNote: {
    hi: "AI निदान नहीं करता — केवल जानकारी एकत्र, संरचित व सारांशित करता है। अंतिम निर्णय सदैव चिकित्सक का।",
    mr: "AI निदान करत नाही — फक्त माहिती गोळा, संरचित व सारांशित करते. अंतिम निर्णय नेहमी डॉक्टरांचा.",
    en: "The AI does not diagnose — it only collects, structures, and summarises. The clinician always decides.",
  },

  // ---- Portals section ----
  portalsEyebrow: { hi: "तीन जुड़े हुए पोर्टल", mr: "तीन जोडलेले पोर्टल्स", en: "Three connected portals" },
  portalsTitle: {
    hi: "एक मरीज़, एक धागा — रजिस्ट्रेशन से परामर्श तक",
    mr: "एक रुग्ण, एक धागा — नोंदणीपासून सल्लामसलतीपर्यंत",
    en: "One patient, one thread — from registration to consultation",
  },
  portalKioskT: { hi: "रोगी कियोस्क", mr: "रुग्ण कियोस्क", en: "Patient Kiosk" },
  portalKioskD: {
    hi: "आवाज़/टच से इतिहास, दस्तावेज़ अपलोड, आयुष मूल्यांकन",
    mr: "आवाज/टच ने इतिहास, कागदपत्र अपलोड, आयुष मूल्यांकन",
    en: "Share your concern in your chosen language and prepare for your visit",
  },
  portalTriageT: { hi: "अस्पताल व्यवस्थापक", mr: "रुग्णालय प्रशासक", en: "Hospital Administrator" },
  portalTriageD: {
    hi: "प्राथमिकता कतार, विभाग स्वीकृति, विशेषज्ञ नियुक्ति",
    mr: "प्राधान्य रांग, विभाग मंजुरी, तज्ज्ञ नेमणूक",
    en: "Review incoming cases, prioritise and assign the right department",
  },
  portalDoctorT: { hi: "चिकित्सक डैशबोर्ड", mr: "डॉक्टर डॅशबोर्ड", en: "Doctor Dashboard" },
  portalDoctorD: {
    hi: "संरचित केस, स्रोत-अनुरेखण, संपादन व पुष्टि",
    mr: "संरचित केस, स्रोत-ट्रेसिंग, संपादन व पुष्टी",
    en: "Review the patient summary, clarify details and confirm care",
  },
  openPortal: { hi: "खोलें", mr: "उघडा", en: "Open" },

  // ---- Kiosk flow ----
  kioskStepLang: { hi: "भाषा चुनें", mr: "भाषा निवडा", en: "Choose language" },
  kioskStepConsult: { hi: "परामर्श प्रकार", mr: "सल्ला प्रकार", en: "Consultation type" },
  kioskStepId: { hi: "पहचान", mr: "ओळख", en: "Identity" },
  kioskStepIntake: { hi: "केस-टेकिंग", mr: "केस-टेकिंग", en: "Case taking" },
  kioskStepDocs: { hi: "दस्तावेज़", mr: "कागदपत्रे", en: "Documents" },
  kioskStepReview: { hi: "पुष्टि", mr: "पुष्टी", en: "Confirm" },
  kioskStepDone: { hi: "पूर्ण", mr: "पूर्ण", en: "Done" },

  chooseLangPrompt: {
    hi: "आगे बढ़ने के लिए भाषा चुनें",
    mr: "पुढे जाण्यासाठी भाषा निवडा",
    en: "Choose a language to continue",
  },
  consultPrompt: { hi: "किस प्रकार का परामर्श चाहिए?", mr: "कोणत्या प्रकारचा सल्ला हवा आहे?", en: "What kind of consultation do you need?" },
  consultGeneral: { hi: "सामान्य OPD", mr: "सामान्य OPD", en: "General OPD" },
  consultGeneralD: { hi: "बुखार, दर्द, सामान्य जाँच आदि", mr: "ताप, वेदना, सामान्य तपासणी इ.", en: "Fever, pain, general checkup, etc." },
  consultAyush: { hi: "आयुष / आयुर्वेद OPD", mr: "आयुष / आयुर्वेद OPD", en: "Ayush / Ayurveda OPD" },
  consultAyushD: {
    hi: "प्रकृति-विकृति आधारित समग्र मूल्यांकन",
    mr: "प्रकृती-विकृती आधारित सर्वांगीण मूल्यांकन",
    en: "Prakriti–Vikriti based holistic assessment",
  },

  idPrompt: { hi: "अपनी पहचान बताएँ", mr: "तुमची ओळख सांगा", en: "Tell us who you are" },
  idAbha: { hi: "ABHA आईडी से आगे बढ़ें", mr: "ABHA आयडीने पुढे जा", en: "Continue with ABHA ID" },
  idHelp: { hi: "ABHA नहीं है? सहायता चाहिए", mr: "ABHA नाही? मदत हवी आहे", en: "No ABHA? I need help" },
  idNew: { hi: "नया पंजीकरण करें", mr: "नवीन नोंदणी करा", en: "Register as new" },
  patientNameLbl: { hi: "मरीज़ का नाम", mr: "रुग्णाचे नाव", en: "Patient name" },
  patientAgeLbl: { hi: "आयु", mr: "वय", en: "Age" },
  continueBtn: { hi: "आगे बढ़ें", mr: "पुढे जा", en: "Continue" },
  backBtn: { hi: "पीछे", mr: "मागे", en: "Back" },

  speakOrType: { hi: "बोलें या विकल्प चुनें", mr: "बोला किंवा पर्याय निवडा", en: "Speak or choose an option" },
  micTap: { hi: "बोलने के लिए टैप करें", mr: "बोलण्यासाठी टॅप करा", en: "Tap to speak" },
  listening: { hi: "सुन रहा है…", mr: "ऐकत आहे…", en: "Listening…" },
  understood: { hi: "समझ गया:", mr: "समजले:", en: "Understood:" },

  q_chief: { hi: "आज आपको क्या तकलीफ़ है?", mr: "आज तुम्हाला काय त्रास आहे?", en: "What's troubling you today?" },
  q_duration: { hi: "यह तकलीफ़ कब से है?", mr: "हा त्रास कधीपासून आहे?", en: "Since when have you had this?" },
  q_breath: { hi: "क्या साँस लेने में तकलीफ़ है?", mr: "श्वास घेण्यास त्रास होतो का?", en: "Any difficulty breathing?" },
  q_sweat: { hi: "क्या पसीना आ रहा है?", mr: "घाम येत आहे का?", en: "Any sweating?" },
  q_history: { hi: "कोई पुरानी बीमारी है? (जैसे रक्तचाप, मधुमेह)", mr: "जुना आजार आहे का? (उदा. रक्तदाब, मधुमेह)", en: "Any past condition? (e.g. BP, diabetes)" },
  q_allergy: { hi: "किसी दवा से एलर्जी है?", mr: "कोणत्या औषधाची ॲलर्जी आहे का?", en: "Any known drug allergy?" },

  opt_chest: { hi: "छाती में दर्द", mr: "छातीत दुखणे", en: "Chest pain" },
  opt_head: { hi: "सिर दर्द", mr: "डोकेदुखी", en: "Headache" },
  opt_stomach: { hi: "पेट दर्द", mr: "पोटदुखी", en: "Stomach pain" },
  opt_fever: { hi: "बुखार", mr: "ताप", en: "Fever" },
  opt_skin: { hi: "त्वचा सम्बन्धी", mr: "त्वचेसंबंधी", en: "Skin issue" },
  opt_joint: { hi: "जोड़ों का दर्द", mr: "सांधेदुखी", en: "Joint pain" },

  opt_today: { hi: "आज से", mr: "आजपासून", en: "Since today" },
  opt_2to3: { hi: "२–३ दिन से", mr: "२–३ दिवसांपासून", en: "2–3 days" },
  opt_week: { hi: "१ सप्ताह से", mr: "१ आठवड्यापासून", en: "1 week" },
  opt_morew: { hi: "१ सप्ताह से अधिक", mr: "१ आठवड्यापेक्षा जास्त", en: "More than a week" },

  yes: { hi: "हाँ", mr: "होय", en: "Yes" },
  no: { hi: "नहीं", mr: "नाही", en: "No" },
  noneOpt: { hi: "कोई नहीं", mr: "काहीही नाही", en: "None" },

  htn: { hi: "उच्च रक्तचाप", mr: "उच्च रक्तदाब", en: "Hypertension" },
  diabetes: { hi: "मधुमेह", mr: "मधुमेह", en: "Diabetes" },
  asthma: { hi: "दमा", mr: "दमा", en: "Asthma" },

  allergy_penicillin: { hi: "पेनिसिलिन", mr: "पेनिसिलिन", en: "Penicillin" },
  allergy_dust: { hi: "धूल/पराग", mr: "धूळ/परागकण", en: "Dust/pollen" },

  docsPrompt: { hi: "पुराने पर्चे या रिपोर्ट अपलोड करें (वैकल्पिक)", mr: "जुनी प्रिस्क्रिप्शन किंवा रिपोर्ट अपलोड करा (ऐच्छिक)", en: "Upload old prescriptions or reports (optional)" },
  docsHint: { hi: "फ़ोटो खींचें या फ़ाइल चुनें — हम इसे पढ़कर सार में जोड़ देंगे", mr: "फोटो काढा किंवा फाईल निवडा — आम्ही ते वाचून सारांशात जोडू", en: "Take a photo or pick a file — we'll read it into the summary" },
  demoUpload: { hi: "पर्चा अपलोड करें", mr: "प्रिस्क्रिप्शन अपलोड करा", en: "Upload prescription" },
  processed: { hi: "संसाधित", mr: "प्रक्रिया झाली", en: "Processed" },
  skipDocs: { hi: "दस्तावेज़ छोड़ें", mr: "कागदपत्रे वगळा", en: "Skip documents" },

  reviewPrompt: { hi: "अपनी जानकारी जाँच लें", mr: "तुमची माहिती तपासा", en: "Review your information" },
  confirmSubmit: { hi: "पुष्टि करें और जमा करें", mr: "पुष्टी करा आणि सबमिट करा", en: "Confirm & submit" },

  submittedTitle: { hi: "आपका केस जमा हो गया है", mr: "तुमचा केस सबमिट झाला आहे", en: "Your case has been submitted" },
  submittedBody: {
    hi: "अस्पताल स्टाफ इसकी समीक्षा कर रहा है। कृपया प्रतीक्षा क्षेत्र में बैठें, आपका नाम पुकारा जाएगा।",
    mr: "रुग्णालय कर्मचारी याचे पुनरावलोकन करत आहेत. कृपया प्रतीक्षा क्षेत्रात बसा, तुमचे नाव पुकारले जाईल.",
    en: "Hospital staff is reviewing your case. Please wait in the waiting area — your name will be called.",
  },
  priorityLbl: { hi: "प्राथमिकता", mr: "प्राधान्य", en: "Priority" },
  tokenLbl: { hi: "टोकन क्रमांक", mr: "टोकन क्रमांक", en: "Token number" },
  restartDemo: { hi: "होम पर वापस जाएँ", mr: "होमवर परत जा", en: "Return home" },

  high: { hi: "अति आवश्यक", mr: "अति आवश्यक", en: "HIGH" },
  medium: { hi: "मध्यम", mr: "मध्यम", en: "MEDIUM" },
  low: { hi: "सामान्य", mr: "सामान्य", en: "NORMAL" },

  // ---- Triage portal ----
  triageTitle: { hi: "अस्पताल त्रिआज डैशबोर्ड", mr: "रुग्णालय त्रिआज डॅशबोर्ड", en: "Hospital Triage Dashboard" },
  newCases: { hi: "नए केस", mr: "नवीन केसेस", en: "New cases" },
  pending: { hi: "प्रतीक्षारत", mr: "प्रलंबित", en: "Pending" },
  highPriority: { hi: "अति आवश्यक", mr: "अति आवश्यक", en: "High priority" },
  patientQueue: { hi: "रोगी कतार", mr: "रुग्ण रांग", en: "Patient queue" },
  reviewBtn: { hi: "समीक्षा करें", mr: "पुनरावलोकन करा", en: "Review" },
  chiefComplaint: { hi: "मुख्य शिकायत", mr: "मुख्य तक्रार", en: "Chief complaint" },
  associatedSym: { hi: "संबद्ध लक्षण", mr: "संबंधित लक्षणे", en: "Associated symptoms" },
  pastHistory: { hi: "पूर्व इतिहास", mr: "पूर्व इतिहास", en: "Past history" },
  allergiesLbl: { hi: "एलर्जी", mr: "ॲलर्जी", en: "Allergies" },
  aiSuggestion: { hi: "AI सुझाव", mr: "AI सूचना", en: "AI suggestion" },
  department: { hi: "विभाग", mr: "विभाग", en: "Department" },
  reasonLbl: { hi: "कारण", mr: "कारण", en: "Reason" },
  confidenceLbl: { hi: "विश्वास स्तर", mr: "विश्वास पातळी", en: "Confidence" },
  hospitalDecision: { hi: "अस्पताल निर्णय", mr: "रुग्णालय निर्णय", en: "Hospital decision" },
  approveBtn: { hi: "केस स्वीकृत करें", mr: "केस मंजूर करा", en: "Approve case" },
  assignSpecialist: { hi: "विशेषज्ञ नियुक्त करें", mr: "तज्ज्ञ नेमून द्या", en: "Assign specialist" },
  availableDoctors: { hi: "उपलब्ध चिकित्सक", mr: "उपलब्ध डॉक्टर", en: "Available doctors" },
  available: { hi: "उपलब्ध", mr: "उपलब्ध", en: "Available" },
  busy: { hi: "व्यस्त", mr: "व्यस्त", en: "Busy" },
  waitingPatients: { hi: "प्रतीक्षारत रोगी", mr: "प्रतीक्षेत असलेले रुग्ण", en: "patients waiting" },
  assignBtn: { hi: "नियुक्त करें", mr: "नेमून द्या", en: "Assign" },
  caseAssigned: { hi: "केस नियुक्त किया गया", mr: "केस नेमून दिला", en: "Case assigned" },

  // ---- Doctor portal ----
  doctorTitle: { hi: "चिकित्सक डैशबोर्ड", mr: "डॉक्टर डॅशबोर्ड", en: "Doctor Dashboard" },
  todaysQueue: { hi: "आज की कतार", mr: "आजची रांग", en: "Today's queue" },
  viewCase: { hi: "केस देखें", mr: "केस पहा", en: "View case" },
  historySection: { hi: "इतिहास", mr: "इतिहास", en: "History" },
  severityLbl: { hi: "तीव्रता", mr: "तीव्रता", en: "Severity" },
  medicalDocs: { hi: "चिकित्सा दस्तावेज़", mr: "वैद्यकीय कागदपत्रे", en: "Medical documents" },
  aiSummary: { hi: "AI सार", mr: "AI सारांश", en: "AI summary" },
  viewSources: { hi: "स्रोत देखें", mr: "स्रोत पहा", en: "View sources" },
  editBtn: { hi: "संपादित करें", mr: "संपादित करा", en: "Edit" },
  confirmBtn: { hi: "पुष्टि करें", mr: "पुष्टी करा", en: "Confirm" },
  caseVerified: { hi: "केस सत्यापित", mr: "केस सत्यापित", en: "Case verified" },
  readyForConsult: { hi: "चिकित्सक परामर्श हेतु तैयार है।", mr: "डॉक्टर सल्लामसलतीसाठी तयार आहे.", en: "Ready for consultation." },
  sourceOf: { hi: "स्रोत:", mr: "स्रोत:", en: "Source:" },

  // ---- Ayush ----
  ayushEyebrow: { hi: "आयुष मंत्रालय संरेखित मॉड्यूल", mr: "आयुष मंत्रालय संरेखित मॉड्यूल", en: "Ministry of Ayush–aligned module" },
  ayushTitle: { hi: "दशविध परीक्षा — आयुर्वेदिक केस-शीट", mr: "दशविध परीक्षा — आयुर्वेदिक केस-शीट", en: "Dashavidha Pariksha — Ayurvedic Case-Sheet" },
  ayushSub: {
    hi: "सामान्य इतिहास के साथ-साथ आयुर्वेदिक मूल्यांकन — प्रकृति व विकृति से लेकर दशविध परीक्षा तक — संरचित रूप में एकत्र किया जाता है, और अंतिम सत्यापन सदा आयुर्वेदिक चिकित्सक करता है।",
    mr: "सामान्य इतिहासासोबत आयुर्वेदिक मूल्यांकन — प्रकृती व विकृतीपासून दशविध परीक्षेपर्यंत — संरचित स्वरूपात गोळा केले जाते, आणि अंतिम सत्यापन नेहमी आयुर्वेदिक वैद्य करतात.",
    en: "Alongside general history, an Ayurvedic assessment — from Prakriti and Vikriti through the full Dashavidha Pariksha — is collected in structured form, always verified by the Ayurvedic physician.",
  },

  // ---- Architecture ----
  archEyebrow: { hi: "तंत्र-रचना", mr: "रचना", en: "Architecture" },
  archTitle: { hi: "नियम-आधारित पहले, AI जहाँ ज़रूरी वहाँ", mr: "नियम-आधारित आधी, AI जिथे आवश्यक तिथे", en: "Rule-based first, AI where it earns its place" },
  archSub: {
    hi: "अधिकांश प्रवाह निश्चयात्मक (deterministic) है — विश्वसनीय, तेज़, और हर बार एक जैसा। AI का उपयोग केवल वहाँ होता है जहाँ भाषा की जटिलता वास्तव में समझ की माँग करती है: मुक्त-वाक् सार-लेखन और दस्तावेज़ पठन में।",
    mr: "बहुतांश प्रवाह निश्चयात्मक (deterministic) आहे — विश्वासार्ह, जलद, आणि दरवेळी सारखा. AI चा वापर फक्त तिथेच होतो जिथे भाषेची गुंतागुंत खरोखर समजून घेणे आवश्यक असते: मुक्त-वाक् सारांश-लेखन आणि कागदपत्र वाचनात.",
    en: "Most of the flow is deterministic — reliable, fast, and consistent every time. AI is used only where language complexity genuinely demands understanding: free-speech summarisation and document reading.",
  },

  // ---- Privacy ----
  privacyEyebrow: { hi: "गोपनीयता व सहमति", mr: "गोपनीयता व संमती", en: "Privacy & consent" },
  privacyTitle: { hi: "DPDP अधिनियम व ABDM सहमति ढाँचे के अनुरूप", mr: "प्रात्यक्षिक संमती प्रवाह", en: "Prototype consent flow" },

  // ---- Footer ----
  footerNote: {
    hi: "यह एक स्मार्ट इंडिया हैकाथॉन 2026 प्रदर्शन प्रोटोटाइप है — SIH26047 हेतु। वास्तविक अस्पताल परिनियोजन हेतु नैदानिक सत्यापन, सुरक्षा अंकेक्षण व ABDM/HIS एकीकरण आवश्यक है।",
    mr: "हा स्मार्ट इंडिया हॅकाथॉन 2026 प्रात्यक्षिक प्रोटोटाइप आहे — SIH26047 साठी. प्रत्यक्ष रुग्णालय अंमलबजावणीसाठी नैदानिक सत्यापन, सुरक्षा तपासणी व ABDM/HIS एकत्रीकरण आवश्यक आहे.",
    en: "This is a Smart India Hackathon 2026 demonstration prototype for SIH26047. Real hospital deployment would require clinical validation, security audit, and ABDM/HIS integration.",
  },
};

export function t(key, lang) {
  const entry = dict[key];
  if (!entry) return key;
  return entry[lang] ?? entry.hi ?? key;
}

// These translations are deliberately used only inside the patient kiosk.
// Staff dashboards and the Medikiosk brand remain unchanged when a patient
// chooses another language.
const patientOverrides = {
  ta: { chooseLangPrompt: "தொடர மொழியைத் தேர்ந்தெடுக்கவும்", consultPrompt: "உங்களுக்கு எந்த ஆலோசனை தேவை?", idPrompt: "உங்கள் விவரங்களை உள்ளிடவும்", patientNameLbl: "நோயாளியின் பெயர்", patientAgeLbl: "வயது", continueBtn: "தொடரவும்", backBtn: "பின்", speakOrType: "பேசவும் அல்லது ஒரு விருப்பத்தைத் தேர்ந்தெடுக்கவும்", reviewPrompt: "உங்கள் தகவலைச் சரிபார்க்கவும்", submittedTitle: "உங்கள் பதிவு சமர்ப்பிக்கப்பட்டது", submittedBody: "மருத்துவமனை ஊழியர்கள் உங்கள் பதிவை ஆய்வு செய்கிறார்கள். காத்திருக்கும் இடத்தில் அமரவும்.", restartDemo: "முகப்புக்குத் திரும்பவும்" },
  te: { chooseLangPrompt: "కొనసాగడానికి భాషను ఎంచుకోండి", consultPrompt: "మీకు ఏ రకమైన సంప్రదింపులు కావాలి?", idPrompt: "మీ వివరాలను నమోదు చేయండి", patientNameLbl: "రోగి పేరు", patientAgeLbl: "వయస్సు", continueBtn: "కొనసాగించు", backBtn: "వెనుకకు", speakOrType: "మాట్లాడండి లేదా ఒక ఎంపికను ఎంచుకోండి", reviewPrompt: "మీ సమాచారాన్ని తనిఖీ చేయండి", submittedTitle: "మీ కేసు సమర్పించబడింది", submittedBody: "ఆసుపత్రి సిబ్బంది మీ కేసును సమీక్షిస్తున్నారు. దయచేసి వేచి ఉండే ప్రదేశంలో కూర్చోండి.", restartDemo: "హోమ్‌కు తిరిగి వెళ్ళండి" },
  kn: { chooseLangPrompt: "ಮುಂದುವರಿಯಲು ಭಾಷೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ", consultPrompt: "ನಿಮಗೆ ಯಾವ ರೀತಿಯ ಸಮಾಲೋಚನೆ ಬೇಕು?", idPrompt: "ನಿಮ್ಮ ವಿವರಗಳನ್ನು ನಮೂದಿಸಿ", patientNameLbl: "ರೋಗಿಯ ಹೆಸರು", patientAgeLbl: "ವಯಸ್ಸು", continueBtn: "ಮುಂದುವರಿಸಿ", backBtn: "ಹಿಂದೆ", speakOrType: "ಮಾತನಾಡಿ ಅಥವಾ ಆಯ್ಕೆಯನ್ನು ಆರಿಸಿ", reviewPrompt: "ನಿಮ್ಮ ಮಾಹಿತಿಯನ್ನು ಪರಿಶೀಲಿಸಿ", submittedTitle: "ನಿಮ್ಮ ಪ್ರಕರಣವನ್ನು ಸಲ್ಲಿಸಲಾಗಿದೆ", submittedBody: "ಆಸ್ಪತ್ರೆಯ ಸಿಬ್ಬಂದಿ ನಿಮ್ಮ ಪ್ರಕರಣವನ್ನು ಪರಿಶೀಲಿಸುತ್ತಿದ್ದಾರೆ. ದಯವಿಟ್ಟು ನಿರೀಕ್ಷಣಾ ಸ್ಥಳದಲ್ಲಿ ಕುಳಿತುಕೊಳ್ಳಿ.", restartDemo: "ಮುಖಪುಟಕ್ಕೆ ಹಿಂತಿರುಗಿ" },
  bn: { chooseLangPrompt: "চালিয়ে যেতে ভাষা বেছে নিন", consultPrompt: "আপনার কী ধরনের পরামর্শ প্রয়োজন?", idPrompt: "আপনার তথ্য দিন", patientNameLbl: "রোগীর নাম", patientAgeLbl: "বয়স", continueBtn: "চালিয়ে যান", backBtn: "পিছনে", speakOrType: "বলুন অথবা একটি বিকল্প বেছে নিন", reviewPrompt: "আপনার তথ্য যাচাই করুন", submittedTitle: "আপনার কেস জমা হয়েছে", submittedBody: "হাসপাতালের কর্মীরা আপনার কেস পর্যালোচনা করছেন। অনুগ্রহ করে অপেক্ষার স্থানে বসুন।", restartDemo: "হোমে ফিরুন" },
  gu: { chooseLangPrompt: "આગળ વધવા માટે ભાષા પસંદ કરો", consultPrompt: "તમારે કયા પ્રકારની સલાહ જોઈએ છે?", idPrompt: "તમારી માહિતી દાખલ કરો", patientNameLbl: "દર્દીનું નામ", patientAgeLbl: "ઉંમર", continueBtn: "આગળ વધો", backBtn: "પાછળ", speakOrType: "બોલો અથવા વિકલ્પ પસંદ કરો", reviewPrompt: "તમારી માહિતી તપાસો", submittedTitle: "તમારો કેસ સબમિટ થયો છે", submittedBody: "હોસ્પિટલ સ્ટાફ તમારા કેસની સમીક્ષા કરી રહ્યો છે. કૃપા કરીને પ્રતીક્ષા વિસ્તારમાં બેસો.", restartDemo: "હોમ પર પાછા જાઓ" },
};

export function patientT(key, lang) {
  return patientOverrides[lang]?.[key] ?? t(key, lang === "en" ? "en" : lang === "hi" || lang === "mr" ? lang : "en");
}
