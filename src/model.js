// Model and scoring rules. Coefficients come from model/train_model.py (logistic regression).
export const M = {"intercept": -0.7168, "categorical": {"country": {"Kenya": 0.5677, "Rwanda": 0.2205, "Tanzania": -0.6093, "Uganda": -0.83}, "location_type": {"Rural": -0.4701, "Urban": -0.181}, "cellphone_access": {"No": -1.2163, "Yes": 0.5653}, "gender_of_respondent": {"Female": -0.529, "Male": -0.122}, "relationship_with_head": {"Child": -0.3569, "Head of Household": 0.4194, "Other non-relatives": -0.3414, "Other relative": -0.267, "Parent": -0.3774, "Spouse": 0.2723}, "marital_status": {"Divorced/Seperated": -0.2147, "Dont know": 0.0022, "Married/Living together": -0.0478, "Single/Never Married": -0.2291, "Widowed": -0.1617}, "education_level": {"No formal education": -1.8571, "Other/Dont know/RTA": 0.1838, "Primary education": -1.0778, "Secondary education": -0.1105, "Tertiary education": 1.2692, "Vocational/Specialised training": 0.9414}, "job_type": {"Dont Know/Refuse to answer": -0.1526, "Farming and Fishing": -0.6708, "Formally employed Government": 1.1584, "Formally employed Private": 0.9725, "Government Dependent": 0.6856, "Informally employed": -0.9285, "No Income": -1.0195, "Other Income": 0.1936, "Remittance Dependent": -0.7668, "Self employed": -0.123}}, "numeric": {"age_of_respondent": {"mean": 38.8052, "scale": 16.5202, "coef": 0.2537}, "household_size": {"mean": 3.7975, "scale": 2.2276, "coef": 0.0007}}, "ref": {"country": -0.0173, "location_type": -0.3572, "cellphone_access": 0.1056, "gender_of_respondent": -0.3621, "relationship_with_head": 0.2426, "marital_status": -0.1371, "education_level": -0.8675, "job_type": -0.4413}};

export const FIELDS = [
  ["country", "Country"], ["location_type", "Location"], ["cellphone_access", "Has a mobile phone"],
  ["gender_of_respondent", "Gender"], ["age_of_respondent", "Age"], ["household_size", "Household size"],
  ["relationship_with_head", "Role in household"], ["marital_status", "Marital status"],
  ["education_level", "Education"], ["job_type", "Main income"],
];

const NICE = {
  "Dont know": "Don't know", "Divorced/Seperated": "Divorced or separated",
  "Married/Living together": "Married or living together", "Single/Never Married": "Single",
  "Other/Dont know/RTA": "Other or not stated", "Vocational/Specialised training": "Vocational training",
  "Dont Know/Refuse to answer": "Not stated", "Formally employed Government": "Government job",
  "Formally employed Private": "Private-sector job", "Government Dependent": "Government support",
  "Remittance Dependent": "Money from family", "Farming and Fishing": "Farming or fishing",
};
export const nice = (v) => NICE[v] || v;

export const LABEL = {
  country: "Country", location_type: "Location", cellphone_access: "Phone",
  gender_of_respondent: "Gender", relationship_with_head: "Household role",
  marital_status: "Marital status", education_level: "Education", job_type: "Income",
  age_of_respondent: "Age", household_size: "Household size",
};

export const ENERGY = [
  ["solar", "Solar or other renewable", 25], ["mix", "Grid plus solar backup", 20],
  ["grid", "Grid electricity", 12], ["wood", "Firewood or charcoal", 3],
  ["gen", "Diesel or petrol generator", 0],
];
export const WASTE = [
  ["most", "Recycles or reuses most waste", 20], ["some", "Recycles some waste", 10],
  ["none", "No recycling", 0],
];
export const CHECKS = [
  ["water", "Uses water-saving methods", 15],
  ["equip", "Uses energy-efficient equipment or lighting", 15],
  ["local", "Sources materials locally or sustainably", 10],
  ["digital", "Keeps digital records and takes mobile payments", 15],
];

export const PRESETS = [
  { name: "Farmer", place: "Rural Uganda", initials: "FU",
    p: { country: "Uganda", location_type: "Rural", cellphone_access: "Yes", gender_of_respondent: "Female", age_of_respondent: 41, household_size: 6, relationship_with_head: "Spouse", marital_status: "Married/Living together", education_level: "Primary education", job_type: "Farming and Fishing" },
    g: { energy: "solar", waste: "most", water: true, equip: false, local: true, digital: true } },
  { name: "Civil servant", place: "Nairobi", initials: "CN",
    p: { country: "Kenya", location_type: "Urban", cellphone_access: "Yes", gender_of_respondent: "Female", age_of_respondent: 34, household_size: 4, relationship_with_head: "Head of Household", marital_status: "Married/Living together", education_level: "Tertiary education", job_type: "Formally employed Government" },
    g: { energy: "mix", waste: "some", water: true, equip: true, local: false, digital: true } },
  { name: "Trader", place: "Kigali", initials: "TK",
    p: { country: "Rwanda", location_type: "Urban", cellphone_access: "Yes", gender_of_respondent: "Male", age_of_respondent: 29, household_size: 3, relationship_with_head: "Head of Household", marital_status: "Single/Never Married", education_level: "Secondary education", job_type: "Self employed" },
    g: { energy: "gen", waste: "none", water: false, equip: false, local: true, digital: true } },
  { name: "Graduate", place: "Dar es Salaam", initials: "GD",
    p: { country: "Tanzania", location_type: "Urban", cellphone_access: "Yes", gender_of_respondent: "Male", age_of_respondent: 26, household_size: 2, relationship_with_head: "Child", marital_status: "Single/Never Married", education_level: "Tertiary education", job_type: "Formally employed Private" },
    g: { energy: "grid", waste: "some", water: false, equip: true, local: false, digital: true } },
];

export const QUAD = {
  gr: { t: "Green-ready", short: "Green-ready", product: "Green loan", p: "Likely to bank and already runs a sustainable business. Offer a green loan at a lower rate, linked to keeping these practices.", c: "#2fc489" },
  hc: { t: "Hidden green champion", short: "Hidden champion", product: "Onboard + green microloan", p: "Runs a sustainable business but is unlikely to be reached by banks. Prioritise onboarding: a mobile-money account plus a small green microloan scored on these practices.", c: "#ff2d78" },
  tr: { t: "Transition candidate", short: "Transition", product: "Transition credit", p: "Likely to bank but practices are not yet green. Offer credit with a rate cut for switching to solar, recycling or efficient equipment.", c: "#f5a524" },
  bf: { t: "Build foundations", short: "Build foundations", product: "Mobile savings + training", p: "Unlikely to bank and practices are not yet green. Start with a mobile savings account and short training on money and resource use.", c: "#8b9bc7" },
};
export const ACC_SPLIT = 0.3, GREEN_SPLIT = 50;

export function prob(p) {
  let z = M.intercept; const parts = [];
  for (const c in M.categorical) {
    const w = M.categorical[c][p[c]] ?? 0; z += w;
    parts.push({ k: c, v: p[c], d: w - M.ref[c] });
  }
  for (const c in M.numeric) {
    const n = M.numeric[c]; const d = n.coef * (+p[c] - n.mean) / n.scale; z += d;
    parts.push({ k: c, v: p[c], d });
  }
  return { p: 1 / (1 + Math.exp(-z)), parts };
}

export function green(g) {
  let s = (ENERGY.find((e) => e[0] === g.energy) || [0, 0, 0])[2] + (WASTE.find((e) => e[0] === g.waste) || [0, 0, 0])[2];
  for (const c of CHECKS) if (g[c[0]]) s += c[2];
  return s;
}

export const quad = (a, s) => a >= ACC_SPLIT ? (s >= GREEN_SPLIT ? "gr" : "tr") : (s >= GREEN_SPLIT ? "hc" : "bf");
export const accessBand = (a) => a >= 0.4 ? "high" : a >= 0.15 ? "medium" : "low";

// Things a person or lender can realistically change, used for the "biggest levers" view.
const LEVERS = {
  cellphone_access: (v) => `Get a mobile phone`,
  education_level: (v) => `Finish ${nice(v).toLowerCase()}`,
  job_type: (v) => `Move to: ${nice(v).toLowerCase()}`,
};
const LEVER_OPTIONS = {
  cellphone_access: ["Yes"],
  education_level: ["Secondary education", "Vocational/Specialised training", "Tertiary education"],
  job_type: ["Formally employed Private", "Self employed"],
};
export function levers(p) {
  const base = prob(p).p, out = [];
  for (const k in LEVER_OPTIONS) {
    let best = null;
    for (const v of LEVER_OPTIONS[k]) {
      if (v === p[k]) continue;
      const np = prob({ ...p, [k]: v }).p;
      if (np > base + 0.01 && (!best || np > best.np)) best = { k, v, np, label: LEVERS[k](v) };
    }
    if (best) out.push(best);
  }
  return out.sort((a, b) => b.np - a.np).slice(0, 3);
}

// Cheapest set of green upgrades, biggest points first.
export function greenUpgrades(g) {
  const ups = [];
  const e = ENERGY.find((x) => x[0] === g.energy), best = ENERGY[0];
  if (e && e[0] !== best[0]) ups.push({ id: "energy", label: "Switch to solar", pts: best[2] - e[2], apply: { energy: "solar" } });
  const w = WASTE.find((x) => x[0] === g.waste);
  if (w && w[0] !== "most") ups.push({ id: "waste", label: "Recycle most waste", pts: 20 - w[2], apply: { waste: "most" } });
  for (const [id, label, pts] of CHECKS) if (!g[id]) ups.push({ id, label, pts, apply: { [id]: true } });
  return ups.sort((a, b) => b.pts - a.pts);
}

export const INSIGHTS = [
  ["Country", { "Kenya": 0.2507, "Rwanda": 0.1148, "Tanzania": 0.0917, "Uganda": 0.0861 }],
  ["Education", { "Vocational training": 0.5704, "Tertiary": 0.5108, "Secondary": 0.2328, "Primary": 0.0855, "None": 0.039 }],
  ["Main income", { "Government job": 0.7752, "Private-sector job": 0.5412, "Self-employed": 0.1317, "Farming or fishing": 0.1167, "Informal work": 0.0795, "No income": 0.0207 }],
  ["Phone, gender and location", { "Has a phone": 0.1838, "No phone": 0.0171, "Men": 0.1897, "Women": 0.1068, "Urban": 0.1787, "Rural": 0.1165 }],
];
