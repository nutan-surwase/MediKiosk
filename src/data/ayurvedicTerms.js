/**
 * Patient-friendly English meanings for the core Ayurvedic terms used in MediSeva.
 * Keep Sanskrit/Hindi terminology visible while making the clinical concept clear.
 */
export const AYURVEDIC_TERMS = {
  Ayush: 'Traditional Indian systems of health and medicine',
  Ayurveda: 'Traditional Indian system of medicine',
  Dashavidha: '10-fold clinical assessment',
  'Dashavidha Pariksha': '10-fold clinical assessment',
  Ashtavidha: '8-fold clinical examination',
  'Ashtavidha Pariksha': '8-fold clinical examination',
  Trividha: '3-fold clinical examination',
  'Trividha Pariksha': '3-fold clinical examination',
  Prakriti: 'Natural body constitution / baseline body type',
  Vikriti: 'Current imbalance or disease state',
  Sara: 'Tissue quality / tissue vitality',
  Samhanana: 'Body compactness / physical build',
  Pramana: 'Body measurements / anthropometry',
  Satmya: 'Adaptability / habituation to diet and lifestyle',
  Satva: 'Mental strength / psychological resilience',
  'Sattva': 'Mental strength / psychological resilience',
  'Ahara Shakti': 'Digestive and dietary capacity',
  Ahara: 'Food / diet',
  Vihara: 'Lifestyle / daily activities',
  'Vihara / Vyayama': 'Lifestyle / activity and exercise endurance',
  Vyayama: 'Exercise / physical endurance',
  Vaya: 'Age / stage of life',
  Nadi: 'Pulse examination',
  Mutra: 'Urine',
  Mala: 'Stool / bowel function',
  Jihva: 'Tongue examination',
  Shabda: 'Voice / speech',
  Sparsha: 'Touch / skin examination',
  Drik: 'Eyes / vision',
  Akriti: 'Body build / physical appearance',
  Darshana: 'Visual inspection',
  Sparshana: 'Palpation / examination by touch',
  Prashna: 'Questioning / patient history',
  Nidana: 'Cause / causative factor',
  'Nidana Sevanā': 'Reported causes or contributing factors',
  Samprapti: 'Disease development / pathogenesis',
  'Nidana & Samprapti': 'Causes and disease development',
  Dosha: 'Functional regulatory principles of the body',
  Vata: 'Movement and nervous-system related functions',
  Pitta: 'Digestion, metabolism and transformation',
  Kapha: 'Structure, stability and lubrication',
  Agni: 'Digestive / metabolic power',
  Ama: 'Incompletely digested material / metabolic residue',
  Koshtha: 'Bowel nature / gastrointestinal pattern',
  Srotas: 'Body channels or pathways',
  Srotodushti: 'Channel/pathway dysfunction',
  Dushya: 'Tissues affected by disease',
  'Udbhava Sthana': 'Site where a disease process originates',
  'Vyakti Sthana': 'Site where disease becomes manifest',
  Pathya: 'Recommended / wholesome diet and lifestyle',
  Apathya: 'To avoid / unwholesome diet and lifestyle',
  Aushadha: 'Medicine / medicinal substance',
  Anupana: 'Vehicle taken with a medicine',
  Sevanakala: 'Timing of medicine administration',
  Panchakarma: 'Five major therapeutic cleansing procedures',
  Rasayana: 'Rejuvenation / restorative therapy',
  Snehana: 'Oleation therapy',
  Swedana: 'Therapeutic sweating / fomentation',
  Basti: 'Medicated enema therapy',
};

export function termMeaning(term) {
  return AYURVEDIC_TERMS[term] || '';
}

export function bilingualTerm(term) {
  const meaning = termMeaning(term);
  return meaning ? `${term} — ${meaning}` : term;
}
