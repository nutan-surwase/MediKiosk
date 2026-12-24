import { useDemo } from "../../context/DemoContext.jsx";

const HOW_STEPS = [
  { n: "1", hi: "भाषा व परामर्श चुनें", en: "Choose language & consultation type" },
  { n: "2", hi: "बोलकर / टच करके इतिहास दर्ज करें", en: "Give history by voice or touch" },
  { n: "3", hi: "पुराने दस्तावेज़ अपलोड करें", en: "Upload old documents" },
  { n: "4", hi: "अस्पताल त्रिआज व विभाग निर्धारण", en: "Hospital triage & department routing" },
  { n: "5", hi: "चिकित्सक द्वारा समीक्षा व पुष्टि", en: "Doctor reviews & confirms" },
];

const ARCH_ITEMS = [
  { hi: "नियम-इंजन", en: "Rule engine", d: "प्राथमिकता, लाल-संकेत व विभाग-सुझाव — निश्चयात्मक तर्क" },
  { hi: "एकल AI कॉल", en: "Single AI call", d: "संपूर्ण उत्तरों से एक बार में संरचित सार" },
  { hi: "दस्तावेज़ पठन", en: "Document reading", d: "OCR + विश्वास-स्तर के साथ फ़ील्ड-निष्कर्षण" },
  { hi: "FHIR-तैयार परत", en: "FHIR-ready layer", d: "ABDM/HIS एकीकरण हेतु सिम्युलेटेड इंटरफ़ेस" },
];

const PRIVACY_ITEMS = [
  "स्पष्ट सहमति — हर चरण में रोगी की अनुमति दर्ज",
  "कच्ची ऑडियो रिकॉर्डिंग सुरक्षित नहीं रखी जाती",
  "सत्र समाप्ति पर अस्थायी डेटा स्वतः हटाया जाता है",
  "कियोस्क निष्क्रियता पर स्वतः लॉगआउट",
  "पहुँच केवल अधिकृत चिकित्सा स्टाफ तक सीमित",
];

export function HowItWorks() {
  const { tr } = useDemo();
  return (
    <section id="how" className="section-tight how-section">
      <div className="container">
        <div className="eyebrow-line">{tr("navHow")}</div>
        <h2 className="section-title">प्रवाह — पंजीकरण से परामर्श तक</h2>
        <div className="how-steps">
          {HOW_STEPS.map((s) => (
            <div key={s.n} className="how-step">
              <span className="how-num">{s.n}</span>
              <div>
                <strong>{s.hi}</strong>
                <p className="muted">{s.en}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function ArchitectureSection() {
  const { tr } = useDemo();
  return (
    <section id="architecture" className="section arch-section">
      <div className="container">
        <div className="eyebrow-line">{tr("archEyebrow")}</div>
        <h2 className="section-title">{tr("archTitle")}</h2>
        <p className="section-lede muted">{tr("archSub")}</p>
        <div className="arch-grid">
          {ARCH_ITEMS.map((a) => (
            <div key={a.en} className="panel arch-card">
              <strong>{a.hi}</strong>
              <span className="muted arch-card-en">{a.en}</span>
              <p className="muted">{a.d}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function PrivacySection() {
  const { tr } = useDemo();
  return (
    <section id="privacy" className="section-tight privacy-section">
      <div className="container">
        <div className="eyebrow-line">{tr("privacyEyebrow")}</div>
        <h2 className="section-title">{tr("privacyTitle")}</h2>
        <div className="privacy-list">
          {PRIVACY_ITEMS.map((p) => (
            <div key={p} className="privacy-item">
              <span className="privacy-check">✓</span>
              <span>{p}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function SiteFooter() {
  const { tr } = useDemo();
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-top">
          <div className="brand-mark">
            <span className="brand-glyph" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                <rect width="24" height="24" rx="6" fill="#F6F3EC" />
                <path d="M12 6v12M6 12h12" stroke="#0F3B35" strokeWidth="2.2" strokeLinecap="round" />
              </svg>
            </span>
            <span className="brand-hi" style={{ color: "#F6F3EC" }}>{tr("brandName")}</span>
          </div>
          <span className="footer-ps">SIH26047 · Patient Case-Taking Software</span>
        </div>
        <hr className="rule" style={{ borderColor: "#2A4B44", margin: "20px 0" }} />
        <p className="footer-note">{tr("footerNote")}</p>
      </div>
    </footer>
  );
}
