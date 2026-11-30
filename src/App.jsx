import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, animate, motion, useInView, useReducedMotion, useScroll, useSpring } from "framer-motion";
import confetti from "canvas-confetti";
import {
  ACC_SPLIT, CHECKS, ENERGY, FIELDS, GREEN_SPLIT, INSIGHTS, LABEL, M, PRESETS, QUAD, WASTE,
  accessBand, green, greenUpgrades, levers, nice, prob, quad,
} from "./model.js";

const spring = { type: "spring", stiffness: 140, damping: 18 };

/* ---------- small building blocks ---------- */

function useCountUp(value, { decimals = 0, duration = 0.8 } = {}) {
  const [shown, setShown] = useState(value);
  const prev = useRef(value);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce) { setShown(value); prev.current = value; return; }
    const c = animate(prev.current, value, {
      duration, ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setShown(v),
    });
    prev.current = value;
    return () => c.stop();
  }, [value, duration, reduce]);
  return decimals ? shown.toFixed(decimals) : Math.round(shown);
}

function CountUp({ value, decimals, suffix = "", prefix = "" }) {
  const v = useCountUp(value, { decimals });
  return <>{prefix}{decimals ? v : Number(v).toLocaleString("en-US")}{suffix}</>;
}

function InViewCount({ value, decimals, suffix }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  return <span ref={ref}><CountUp value={inView ? value : 0} decimals={decimals} suffix={suffix} /></span>;
}

function Gauge({ value, max, color, label, sub, suffix = "" }) {
  const frac = Math.max(0, Math.min(1, value / max));
  return (
    <div className="gauge">
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <circle cx="60" cy="60" r="50" className="gauge-track" />
        <motion.circle
          cx="60" cy="60" r="50" fill="none" stroke={color} strokeWidth="11" strokeLinecap="round"
          transform="rotate(-90 60 60)"
          initial={{ pathLength: 0 }} animate={{ pathLength: Math.max(frac, 0.005) }} transition={spring}
          style={{ filter: `drop-shadow(0 0 8px ${color}88)` }}
        />
      </svg>
      <div className="gauge-mid">
        <b style={{ color }}><CountUp value={value} suffix={suffix} /></b>
        <span>{label}</span>
      </div>
      <p className="gauge-sub">{sub}</p>
    </div>
  );
}

function Switch({ checked, onChange, label, pts }) {
  return (
    <button type="button" role="switch" aria-checked={checked} className={"switch" + (checked ? " on" : "")} onClick={() => onChange(!checked)}>
      <span className="switch-label">{label}</span>
      <span className="pts">+{pts}</span>
      <span className="track"><motion.span className="knob" layout transition={{ type: "spring", stiffness: 600, damping: 32 }} /></span>
    </button>
  );
}

function Chips({ name, options, value, onChange }) {
  return (
    <div className="chips" role="radiogroup" aria-label={name}>
      {options.map(([id, label, pts]) => {
        const on = value === id;
        return (
          <button key={id} type="button" role="radio" aria-checked={on} className={"chip" + (on ? " on" : "")} onClick={() => onChange(id)}>
            {on && <motion.span layoutId={"chip-" + name} className="chip-bg" transition={{ type: "spring", stiffness: 500, damping: 36 }} />}
            <span className="chip-text">{label}</span>
            <span className="chip-pts">{pts}</span>
          </button>
        );
      })}
    </div>
  );
}

function Slider({ id, label, value, min, max, onChange }) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div className="field">
      <label htmlFor={id}>{label} <b className="slider-val">{value}</b></label>
      <input id={id} type="range" min={min} max={max} value={value} onChange={(e) => onChange(+e.target.value)}
        style={{ "--pct": pct + "%" }} />
    </div>
  );
}

/* ---------- matrix ---------- */

const xPct = (a) => (a <= ACC_SPLIT ? (a / ACC_SPLIT) * 50 : 50 + ((a - ACC_SPLIT) / (1 - ACC_SPLIT)) * 50);

function Matrix({ a, s, q }) {
  const x = 4 + xPct(a) * 0.92, y = 4 + (100 - Math.min(100, Math.max(0, s))) * 0.92;
  const cells = [["hc", "tl"], ["gr", "tr"], ["bf", "bl"], ["tr", "br"]];
  return (
    <div className="matrix-wrap">
      <div className="matrix" role="img" aria-label={`Access ${Math.round(a * 100)} percent, green score ${s}: ${QUAD[q].t}`}>
        {cells.map(([k, pos]) => (
          <motion.div key={k} className={"cell " + pos}
            animate={{ backgroundColor: QUAD[k].c + (q === k ? "30" : "0d"), borderColor: QUAD[k].c + (q === k ? "aa" : "22") }}
            transition={{ duration: 0.4 }}>
            <span style={{ color: q === k ? QUAD[k].c : undefined }}>{QUAD[k].short}</span>
          </motion.div>
        ))}
        <motion.div className="dot" initial={false} animate={{ left: x + "%", top: y + "%" }} transition={{ type: "spring", stiffness: 90, damping: 14 }}>
          <span className="ping" style={{ borderColor: QUAD[q].c }} />
          <span className="core" style={{ background: QUAD[q].c, boxShadow: `0 0 24px ${QUAD[q].c}` }} />
        </motion.div>
      </div>
      <div className="axis"><span>0%</span><span>30% access</span><span>100%</span></div>
      <div className="axis-title">Access likelihood → · Green score ↑ (line at 50)</div>
    </div>
  );
}

/* ---------- hero background ---------- */

function Aurora() {
  return (
    <div className="aurora" aria-hidden="true">
      <span className="blob b1" /><span className="blob b2" /><span className="blob b3" />
      <div className="grid-lines" />
    </div>
  );
}

const reveal = {
  hidden: { opacity: 0, y: 28 },
  show: (i = 0) => ({ opacity: 1, y: 0, transition: { delay: i * 0.08, duration: 0.7, ease: [0.16, 1, 0.3, 1] } }),
};

function Section({ id, children, className = "" }) {
  return (
    <motion.section id={id} className={"band " + className} initial="hidden" whileInView="show" viewport={{ once: true, margin: "-80px" }} variants={reveal}>
      <div className="wrap">{children}</div>
    </motion.section>
  );
}

/* ---------- app ---------- */

export default function App() {
  const [preset, setPreset] = useState(0);
  const [p, setP] = useState(PRESETS[0].p);
  const [g, setG] = useState(PRESETS[0].g);
  const [copied, setCopied] = useState("");
  const reduce = useReducedMotion();
  const resultRef = useRef(null);

  const r = useMemo(() => prob(p), [p]);
  const s = green(g);
  const q = quad(r.p, s);
  const pct = Math.round(r.p * 100);
  const lv = useMemo(() => levers(p), [p]);
  const ups = greenUpgrades(g);
  const need = Math.max(0, GREEN_SPLIT - s);

  // Celebrate when an applicant becomes green-ready
  const prevQ = useRef(q);
  useEffect(() => {
    if (q === "gr" && prevQ.current !== "gr" && !reduce) {
      const el = resultRef.current?.getBoundingClientRect();
      const origin = el ? { x: (el.left + el.width / 2) / window.innerWidth, y: Math.min(0.8, (el.top + 160) / window.innerHeight) } : { y: 0.6 };
      confetti({ particleCount: 120, spread: 80, startVelocity: 38, origin, colors: ["#2fc489", "#ff2d78", "#ffffff", "#f5a524"], disableForReducedMotion: true });
    }
    prevQ.current = q;
  }, [q, reduce]);

  const loadPreset = (i) => { setPreset(i); setP(PRESETS[i].p); setG(PRESETS[i].g); };
  const setPerson = (k, v) => { setPreset(null); setP((o) => ({ ...o, [k]: v })); };
  const setGreen = (patch) => { setPreset(null); setG((o) => ({ ...o, ...patch })); };

  const parts = r.parts.filter((x) => Math.abs(x.d) >= 0.05).sort((a, b) => Math.abs(b.d) - Math.abs(a.d)).slice(0, 5);
  const maxd = Math.max(1, ...parts.map((x) => Math.abs(x.d)));

  const copy = async () => {
    const t = `GreenAccess result: access likelihood ${pct}%, green score ${s}/100. Segment: ${QUAD[q].t}. ${QUAD[q].p} (${nice(p.country)}, ${nice(p.education_level)}, ${nice(p.job_type)})`;
    try { await navigator.clipboard.writeText(t); setCopied("Copied"); } catch { setCopied("Copy not allowed here"); }
    setTimeout(() => setCopied(""), 2500);
  };

  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 200, damping: 30 });

  return (
    <MotionConfig reducedMotion="user">
      <motion.div className="progress" style={{ scaleX: progress }} />

      <header className="hero">
        <Aurora />
        <nav className="nav wrap" aria-label="Main">
          <a className="brand" href="#top"><img src="./favicon.svg" alt="" width="26" height="26" />GreenAccess</a>
          <div className="nav-links">
            <a href="#scorer" className="wide">Scorer</a><a href="#insights">Insights</a><a href="#method">Method</a>
            <a href="https://github.com/pendragonman/greenaccess" className="gh">Code</a>
          </div>
        </nav>
        <div className="wrap hero-body" id="top">
          <motion.span className="kicker" initial="hidden" animate="show" variants={reveal}>Finance Track · Team KarinKapo</motion.span>
          <h1>
            {["Find", "the", "unbanked."].map((w, i) => (
              <motion.span key={w} className="word" initial="hidden" animate="show" variants={reveal} custom={i + 1}>{w}&nbsp;</motion.span>
            ))}
            <br />
            {["Reward", "the"].map((w, i) => (
              <motion.span key={w} className="word" initial="hidden" animate="show" variants={reveal} custom={i + 4}>{w}&nbsp;</motion.span>
            ))}
            <motion.span className="word shine" initial="hidden" animate="show" variants={reveal} custom={6}>green.</motion.span>
          </h1>
          <motion.p className="lead" initial="hidden" animate="show" variants={reveal} custom={7}>
            GreenAccess predicts how likely a person is to use formal finance, scores how sustainable their business is, and recommends the right product. Pick an applicant to start.
          </motion.p>
          <motion.div className="stats" initial="hidden" animate="show" variants={reveal} custom={8}>
            <div><b><CountUp value={23524} /></b><span>adults in the training survey</span></div>
            <div><b><CountUp value={0.864} decimals={3} /></b><span>AUC on held-out people</span></div>
            <div><b><CountUp value={4} /></b><span>East African countries</span></div>
            <div><b><CountUp value={0} /></b><span>bytes of applicant data sent anywhere</span></div>
          </motion.div>
          <div className="presets">
            {PRESETS.map((x, i) => (
              <motion.button key={x.name} type="button" className={"preset" + (preset === i ? " on" : "")} aria-pressed={preset === i}
                onClick={() => { loadPreset(i); const el = window.innerWidth < 960 ? resultRef.current : document.getElementById("scorer"); el?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" }); }}
                initial="hidden" animate="show" variants={reveal} custom={9 + i}
                whileHover={{ y: -4 }} whileTap={{ scale: 0.96 }}>
                <span className="avatar">{x.initials}</span>
                <span className="pt"><b>{x.name}</b><small>{x.place}</small></span>
              </motion.button>
            ))}
          </div>
        </div>
      </header>

      <main className="band scorer" id="scorer">
        <div className="wrap grid">
          <div className="inputs">
            <motion.section className="panel" initial="hidden" whileInView="show" viewport={{ once: true }} variants={reveal} aria-labelledby="h-person">
              <div className="panel-head"><span className="step">1</span><div><h2 id="h-person">Applicant</h2><p className="sub">Ten answers feed the machine learning model.</p></div></div>
              <div className="fields">
                {FIELDS.map(([k, l]) => M.numeric[k] ? (
                  <Slider key={k} id={"f-" + k} label={l} value={p[k]} min={k === "age_of_respondent" ? 16 : 1} max={k === "age_of_respondent" ? 100 : 21} onChange={(v) => setPerson(k, v)} />
                ) : (
                  <div className="field" key={k}>
                    <label htmlFor={"f-" + k}>{l}</label>
                    <select id={"f-" + k} value={p[k]} onChange={(e) => setPerson(k, e.target.value)}>
                      {Object.keys(M.categorical[k]).map((v) => <option key={v} value={v}>{nice(v)}</option>)}
                    </select>
                  </div>
                ))}
              </div>
            </motion.section>

            <motion.section className="panel" initial="hidden" whileInView="show" viewport={{ once: true }} variants={reveal} aria-labelledby="h-green">
              <div className="panel-head"><span className="step g">2</span><div><h2 id="h-green">Business practices</h2><p className="sub">These make up the green score, 0 to 100.</p></div></div>
              <h3 className="mini">Main energy source</h3>
              <Chips name="energy" options={ENERGY} value={g.energy} onChange={(v) => setGreen({ energy: v })} />
              <h3 className="mini">Waste handling</h3>
              <Chips name="waste" options={WASTE} value={g.waste} onChange={(v) => setGreen({ waste: v })} />
              <h3 className="mini">Other practices</h3>
              <div className="switches">
                {CHECKS.map(([id, label, pts]) => <Switch key={id} label={label} pts={pts} checked={!!g[id]} onChange={(v) => setGreen({ [id]: v })} />)}
              </div>
            </motion.section>
          </div>

          <aside className="panel result" ref={resultRef} aria-labelledby="h-res">
            <div className="glow" style={{ background: QUAD[q].c }} />
            <div className="panel-head"><span className="step r">3</span><div><h2 id="h-res">Result</h2><p className="sub">Updates live as you change anything.</p></div></div>
            <div className="gauges" aria-live="polite">
              <Gauge value={pct} max={100} suffix="%" color="#ff2d78" label="Access" sub={`${accessBand(r.p)} · average 14%`} />
              <Gauge value={s} max={100} color="#2fc489" label="Green" sub={s >= GREEN_SPLIT ? "green" : `${need} pts to green`} />
            </div>

            <Matrix a={r.p} s={s} q={q} />

            <AnimatePresence mode="wait">
              <motion.div key={q} className="segment" style={{ "--c": QUAD[q].c }}
                initial={{ opacity: 0, x: 30, filter: "blur(6px)" }} animate={{ opacity: 1, x: 0, filter: "blur(0px)" }} exit={{ opacity: 0, x: -30, filter: "blur(6px)" }}
                transition={{ duration: 0.35 }}>
                <span className="tag">Recommended: {QUAD[q].product}</span>
                <h3>{QUAD[q].t}</h3>
                <p>{QUAD[q].p}</p>
              </motion.div>
            </AnimatePresence>

            {ups.length > 0 && (
              <div className="block">
                <h3>{s >= GREEN_SPLIT ? "Push the green score higher" : "Make it greener"} <small>tap to apply</small></h3>
                <div className="ups">
                  <AnimatePresence initial={false}>
                    {ups.slice(0, 4).map((u) => (
                      <motion.button key={u.id} type="button" className="up" layout
                        initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.6 }}
                        whileHover={{ y: -2 }} whileTap={{ scale: 0.93 }} onClick={() => setGreen(u.apply)}>
                        <span>{u.label}</span><b>+{u.pts}</b>
                      </motion.button>
                    ))}
                  </AnimatePresence>
                </div>
              </div>
            )}

            {lv.length > 0 && (
              <div className="block">
                <h3>Biggest access levers <small>what the model links to banking</small></h3>
                {lv.map((x) => (
                  <motion.button type="button" key={x.k} className="lever" layout onClick={() => setPerson(x.k, x.v)} whileTap={{ scale: 0.97 }}>
                    <span>{x.label}</span>
                    <span className="lever-n">{pct}% <i>→</i> <b>{Math.round(x.np * 100)}%</b></span>
                  </motion.button>
                ))}
              </div>
            )}

            <div className="block">
              <h3>What moves this person's access score</h3>
              {parts.length ? parts.map((x) => {
                const w = (Math.abs(x.d) / maxd) * 50, up = x.d > 0;
                return (
                  <motion.div className="why" key={x.k} layout>
                    <span>{LABEL[x.k]}: {nice(String(x.v))}</span>
                    <span className="bar"><motion.i animate={{ left: (up ? 50 : 50 - w) + "%", width: w + "%" }} transition={spring} style={{ background: up ? "#2fc489" : "#ff2d78" }} /><em /></span>
                    <span className={"v " + (up ? "upv" : "dn")}>{up ? "raises" : "lowers"}</span>
                  </motion.div>
                );
              }) : <p className="sub">This profile is close to the average respondent.</p>}
            </div>

            <div className="copy-row">
              <motion.button type="button" className="copy" onClick={copy} whileTap={{ scale: 0.95 }}>Copy result</motion.button>
              <AnimatePresence>{copied && <motion.span className="copied" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>{copied}</motion.span>}</AnimatePresence>
            </div>
          </aside>
        </div>
      </main>

      <Section id="insights" className="sec">
        <h2>Education, formal jobs and a phone decide who gets banked</h2>
        <p className="lead2">Share of 23,524 survey respondents in Kenya, Rwanda, Tanzania and Uganda (2016 to 2018) who have a formal bank account. On average 14% do.</p>
        <div className="ins">
          {INSIGHTS.map(([h, d], gi) => (
            <motion.div className="panel" key={h} variants={reveal} custom={gi}>
              <h3>{h}</h3>
              {Object.entries(d).map(([k, v], i) => (
                <div className="irow" key={k}>
                  <span>{k}</span>
                  <span className="bar"><motion.i initial={{ width: 0 }} whileInView={{ width: v * 100 + "%" }} viewport={{ once: true }} transition={{ delay: 0.1 + i * 0.07, duration: 0.9, ease: [0.16, 1, 0.3, 1] }} /></span>
                  <span className="v"><InViewCount value={Math.round(v * 100)} suffix="%" /></span>
                </div>
              ))}
            </motion.div>
          ))}
        </div>
      </Section>

      <Section id="method" className="sec">
        <h2>How the scores are made</h2>
        <div className="two">
          <div className="panel">
            <h3>Access model</h3>
            <p className="sub">Logistic regression trained on the Financial Inclusion in Africa survey. It runs in this page, so no data leaves the device. Tested on 4,705 respondents held back from training.</p>
            <div className="scroll"><table>
              <thead><tr><th>Model</th><th className="n">AUC</th><th className="n">Accuracy</th><th className="n">Precision</th></tr></thead>
              <tbody>
                <tr><td>Always guess "no account"</td><td className="n">0.50</td><td className="n">85.9%</td><td className="n">–</td></tr>
                <tr className="hl"><td>Logistic regression (used here)</td><td className="n">0.864</td><td className="n">88.9%</td><td className="n">70.7%</td></tr>
                <tr><td>Gradient boosting</td><td className="n">0.876</td><td className="n">89.0%</td><td className="n">69.7%</td></tr>
              </tbody></table></div>
            <p className="sub">Gradient boosting scores slightly higher, but logistic regression is nearly as accurate and can explain each prediction, which a lender needs.</p>
          </div>
          <div className="panel">
            <h3>Green score</h3>
            <p className="sub">A transparent points system, because no public dataset yet labels small businesses by environmental performance. As lenders collect outcomes, it can be replaced with a trained model.</p>
            <div className="scroll"><table>
              <thead><tr><th>Practice</th><th className="n">Max points</th></tr></thead>
              <tbody>
                <tr><td>Energy source (solar best, generator worst)</td><td className="n">25</td></tr>
                <tr><td>Waste handling</td><td className="n">20</td></tr>
                {CHECKS.map(([id, l, pts]) => <tr key={id}><td>{l}</td><td className="n">{pts}</td></tr>)}
                <tr className="hl"><td>Total</td><td className="n">100</td></tr>
              </tbody></table></div>
          </div>
        </div>
        <div className="quads">
          {Object.entries(QUAD).map(([k, x], i) => (
            <motion.div key={k} className="quad" style={{ "--c": x.c }} variants={reveal} custom={i} whileHover={{ y: -6 }}>
              <span className="qdot" />
              <h3>{x.t}</h3>
              <p>{x.p}</p>
            </motion.div>
          ))}
        </div>
        <div className="panel limits">
          <h3>Limits</h3>
          <ul>
            <li>The survey covers four East African countries from 2016 to 2018. Access has grown since then, so scores are conservative.</li>
            <li>The model uses gender because the gap is real in the data (19% of men vs 11% of women). A lender should audit for fairness and may drop it from credit decisions.</li>
            <li>The access score shows likelihood of using formal finance, not creditworthiness. It is a screening tool, not a loan decision. "Access levers" show what the model associates with banking, not guaranteed effects.</li>
          </ul>
        </div>
      </Section>

      <footer className="band foot">
        <div className="wrap">
          Team KarinKapo · 10Alytics Global Hackathon 2026 · Finance Track. Data: Financial Inclusion in Africa survey (Zindi / Kaggle). · <a href="https://github.com/pendragonman/greenaccess">Source code and model</a>
        </div>
      </footer>

      <motion.button type="button" className="dock" onClick={() => resultRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" })}
        initial={{ y: 80 }} animate={{ y: 0 }} transition={{ delay: 1, ...spring }} aria-label="Jump to result">
        <span>Access <b style={{ color: "#ff2d78" }}><CountUp value={pct} suffix="%" /></b></span>
        <span>Green <b style={{ color: "#2fc489" }}><CountUp value={s} /></b></span>
        <span className="dock-q" style={{ color: QUAD[q].c }}>{QUAD[q].short}</span>
      </motion.button>
    </MotionConfig>
  );
}
