# GreenAccess

**Team KarinKapo · 10Alytics Global Hackathon 2026 · Finance Track**

**Live demo: https://greenaccess.vercel.app**

GreenAccess helps fintech lenders find people left out of formal finance and steer credit toward sustainable businesses.

- A machine learning model (AUC 0.86, trained on 23,524 adults in Kenya, Rwanda, Tanzania and Uganda) predicts each person's **access likelihood**: how likely they are to use formal financial services.
- A transparent **green score** (0 to 100) rates their business's energy, waste, water and resource use.
- Together the two scores place each person in one of **four groups**, each with a recommended product.

| Group | Access | Green | Recommended product |
|---|---|---|---|
| Green-ready | High | High | Green loan at a lower rate, linked to keeping sustainable practices |
| Hidden green champion | Low | High | Priority onboarding: mobile-money account plus a small green microloan |
| Transition candidate | High | Low | Credit with a rate cut for switching to solar, recycling or efficient equipment |
| Build foundations | Low | Low | Mobile savings account plus short training on money and resource use |

"High access" means a predicted likelihood of 30% or more (about twice the 14% average). "High green" means a score of 50 or more.

## The app

A React + Vite website with Framer Motion animation. The model runs in the browser, so it works on a phone, needs no server, and no applicant data leaves the device.

- Live access likelihood and green score gauges, a 2x2 segment map and a recommended product
- **Make it greener**: one-tap practice upgrades showing the points each adds
- **Biggest access levers**: which single change (phone, education, job) the model links most to banking
- Explanations of what raises or lowers each person's score

Try the **Trader, Kigali** example, then switch his energy to solar and waste to "recycles most": his green score jumps from 25 to 70 and he moves to green-ready.

Run it locally:

```bash
npm install
npm run dev      # development server
npm run build    # production build in dist/
```

The model coefficients and scoring rules are in `src/model.js`.

## The model

Data: [Financial Inclusion in Africa](https://github.com/Law101/Financial_inclusion_in_africa) survey (Zindi / Kaggle), 23,524 adults, 2016 to 2018. Target: `bank_account` (14.1% have one).

Inputs: country, location, phone access, gender, age, household size, role in household, marital status, education, main income.

| Model (hold-out test, 4,705 people) | AUC | Accuracy | Precision | Recall |
|---|---|---|---|---|
| Always guess "no account" | 0.50 | 85.9% | – | – |
| Logistic regression (used in app) | 0.864 | 88.9% | 70.7% | 36.1% |
| Gradient boosting | 0.876 | 89.0% | 69.7% | 38.5% |

Logistic regression is used because it is nearly as accurate and can explain every prediction, which lenders and regulators need.

To retrain:

```bash
pip install pandas scikit-learn numpy
python model/train_model.py path/to/Train.csv out/
```

This writes `model.json` (the coefficients the app uses, also saved in `model/model.json`) and `results.json` (metrics and insights).

## Limits

- The survey covers four East African countries from 2016 to 2018. The same pipeline can be retrained on World Bank Global Findex 2025.
- The green score is a points system, not a trained model, because no public dataset labels small businesses as green. It can be replaced with a trained model once lenders collect outcome data.
- The model uses gender because the gap is real in the data. Lenders should audit for fairness and may drop it from credit decisions.
- The access score is a screening tool, not a credit decision.
