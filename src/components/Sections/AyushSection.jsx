import { useDemo } from "../../context/DemoContext.jsx";

const PARIKSHA = [
  { hi: "नाडी", en: "Nadi (Pulse)", d: "वात-पित्त-कफ की गति व लय का आकलन" },
  { hi: "मूत्र", en: "Mutra (Urine)", d: "रंग, मात्रा व स्वभाव का अवलोकन" },
  { hi: "मल", en: "Mala (Stool)", d: "पाचन-अग्नि की स्थिति का संकेतक" },
  { hi: "जिह्वा", en: "Jihva (Tongue)", d: "आम व दोष-संचय का प्रत्यक्ष प्रमाण" },
  { hi: "शब्द", en: "Shabda (Voice)", d: "स्वर की गुणवत्ता व स्पष्टता" },
  { hi: "स्पर्श", en: "Sparsha (Touch)", d: "त्वचा का ताप, आर्द्रता व बनावट" },
  { hi: "दृक्", en: "Drik (Eyes)", d: "नेत्रों की चमक व दोष-लक्षण" },
  { hi: "आकृति", en: "Akriti (Form)", d: "शारीरिक बनावट व प्रकृति-संकेत" },
];

const DASHAVIDHA = [
  "Prakriti", "Vikriti", "Sara", "Samhanana", "Pramana",
  "Satmya", "Satva", "Ahara Shakti", "Vaya", "Avara/Madhyama/Pravara",
];

export default function AyushSection() {
  const { tr, setActivePortal } = useDemo();

  return (
    <section id="ayush" className="section ayush-section">
      <div className="container">
        <div className="ayush-head">
          <div className="eyebrow-line" style={{ color: "var(--amber)" }}>🌿 {tr("ayushEyebrow")}</div>
          <h2 className="ayush-title">{tr("ayushTitle")}</h2>
          <p className="ayush-sub">{tr("ayushSub")}</p>
        </div>

        <div className="ayush-grid">
          <div className="panel ayush-pariksha-panel">
            <h3 className="ayush-panel-title">अष्ट-स्थान परीक्षा — Ashta Sthana Pariksha</h3>
            <div className="pariksha-list">
              {PARIKSHA.map((p) => (
                <div key={p.en} className="pariksha-item">
                  <span className="pariksha-hi">{p.hi}</span>
                  <div>
                    <strong>{p.en}</strong>
                    <p className="muted">{p.d}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="panel ayush-dashavidha-panel">
            <h3 className="ayush-panel-title">दशविध परीक्षा — Dashavidha Pariksha</h3>
            <div className="dashavidha-tags">
              {DASHAVIDHA.map((d, i) => (
                <span key={d} className="dashavidha-tag">
                  <span className="dashavidha-num">{i + 1}</span> {d}
                </span>
              ))}
            </div>
            <div className="dashavidha-note">
              <span className="pill pill-mid">⚠ physician verification required</span>
              <p className="muted">
                प्रत्येक पैरामीटर संरचित प्रश्नावली से एकत्र किया जाता है; अंतिम मूल्यांकन आयुर्वेदिक चिकित्सक द्वारा सत्यापित।
              </p>
            </div>
          </div>
        </div>

        <div className="row ayush-cta">
          <button className="btn btn-outline" onClick={() => setActivePortal("kiosk")}>
            आयुष OPD डेमो आज़माएँ / Try Ayush OPD demo →
          </button>
        </div>
      </div>
    </section>
  );
}
