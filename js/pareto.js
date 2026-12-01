/* ============================================================
   SECTION DU PORTFOLIO — Explorateur du front de Pareto (portefeuille E&P)
   Mémoire « Optimisation du portefeuille de projets d'exploration-
   production » (Lazli & Boudraa, USTHB / SONATRACH).

   Modèle de Markowitz (MIQP bi-objectif) :
     max Z1 = Σ E(VAN_i)·x_i        min Z2 = Σ_i Σ_j x_i·x_j·σ_ij
     s.c. Σx_i = 1 · Z1 ≥ p_min · Σ P_it·x_i ≥ Pmin_t (t = 1..10)
          x_i ≤ I_i / I_max · ε·y_i ≤ x_i ≤ δ·y_i · Σ y_i = K

   Calcul en temps réel : pour une suite de pondérations μ, on résout
   min x'Σx − μ·E(VAN)'x sur la sélection courante (gradient projeté
   accéléré, projection exacte sur le simplexe borné), puis on améliore
   la sélection de projets par échanges (recherche locale). Le front
   ainsi obtenu est lisse ; dans le mémoire il est calculé par
   ε-contrainte avec CPLEX.

   Données : 22 projets ILLUSTRATIFS calibrés sur les résultats publiés
   du mémoire (front de 3 000 à ~4 350 M$, variance 0 → ~135 ; projets
   16, 17 et 22 à ~31 % dans le compromis). Données réelles confidentielles.
   ============================================================ */
(() => {
  const $ = (s) => document.querySelector(s);
  const root = document.getElementById('pareto');
  if (!root) return;

  /* ---------------- Textes ---------------- */
  const T = {
    fr: {
      proto: 'Prototype · hors site',
      eyebrow: 'Aide à la décision · Recherche opérationnelle',
      title: 'Explorateur du front de Pareto : <span class="accent-text">portefeuille de projets E&amp;P</span>.',
      sub: 'Issu de mon mémoire de fin d’études chez SONATRACH : sélectionner les projets d’exploration-production à financer, en réponse aux appels d’offres ALNAFT, pour maximiser le rendement espéré E(VAN) tout en minimisant le risque. Ajustez le budget d’investissement et les contraintes : le front de Pareto se recalcule en temps réel.',
      badge: 'Données illustratives calibrées sur les résultats du mémoire · données SONATRACH confidentielles',
      method: [
        ['Évaluation des projets', 'VAN et E(VAN) par simulation de Monte Carlo'],
        ['Modèle de Markowitz', 'MIQP bi-objectif : max E(VAN), min variance'],
        ['Méthode exacte ε-contrainte', 'Front de Pareto complet (Python + CPLEX), comparé au glouton + recherche tabou'],
        ['Aide à la décision', 'Seuil de risque : meilleur E(VAN) acceptable']
      ],
      params: 'Télécommande du modèle',
      iLab: 'Budget d’investissement $I_{\\max}$', iHint: 'Contrainte $x_i \\le I_i / I_{\\max}$ : plus le budget est grand, plus la part maximale de chaque projet diminue, ce qui force la diversification.',
      kLab: 'Projets sélectionnés $K$', dLab: 'Part max. par projet $\\delta$', pLab: 'VAN minimale $p_{\\min}$', prodLab: 'Cible de production',
      rLab: 'Seuil de risque (variance max.)', rHint: 'Le portefeuille retenu est celui au meilleur E(VAN) sous ce seuil. Vous pouvez aussi cliquer un point de la courbe.',
      reset: 'Réinitialiser les paramètres',
      chartTitle: 'Front de Pareto : rendement vs risque', live: 'Calcul en direct',
      axX: 'Risque (variance du portefeuille)', axY: 'Rendement espéré E(VAN), M$', thr: 'seuil',
      lgCloud: 'Portefeuilles réalisables (dominés)', lgFront: 'Front de Pareto (solutions efficientes)', lgSel: 'Portefeuille retenu', lgThr: 'Seuil de risque',
      stN: 'portefeuilles Pareto-optimaux', stMax: 'E(VAN) max. atteignable, M$', stMin: 'variance minimale', stMs: 'temps de recalcul',
      infeasible: 'Aucun portefeuille réalisable : assouplissez les contraintes (K, δ, budget, p_min ou production).',
      tip: (r, v, k) => `E(VAN) ${r} M$ · variance ${v} · ${k} projets`,
      selTitle: 'Portefeuille retenu', selTag: (r) => `variance ≤ ${r}`,
      kpiRet: 'E(VAN), M$', kpiRisk: 'Variance', kpiSd: 'Écart-type', kpiK: 'Projets', proj: 'Projet',
      alloc: 'Allocation du capital', prod: 'Production vs cible (10 ans)', checks: 'Contraintes du modèle',
      ck: ['$\\sum_i x_i = 1$ : tout le capital est investi', 'Cardinalité : $\\sum_i y_i = K$', '$\\varepsilon \\le x_i \\le \\delta$', '$x_i \\le I_i / I_{\\max}$ (budget)', '$E(\\mathrm{VAN}) \\ge p_{\\min}$', '$\\sum_i P_{it} x_i \\ge P^{\\min}_t$ chaque année'],
      callout: (r, v) => [`E(VAN) ${r} M$`, `variance ${v}`],
      limitsTitle: 'Limites et pistes d’amélioration',
      limitsIntro: 'Ce que je changerais pour passer d’un modèle académique à un outil d’aide à la décision déployable :',
      limits: [
        '<b>Mesure du risque</b> : remplacer la variance par la CVaR ou la semi-variance, plus adaptées au risque asymétrique de l’E&amp;P (puits secs, succès géologique).',
        '<b>Dimension temporelle</b> : modèle multi-période (phasage du CAPEX, budgets annuels) et options réelles (exploration → appraisal → développement).',
        '<b>Incertitudes</b> : simuler aussi les risques géologique, technique et fiscal, pas seulement le prix du brut, pour une matrice de covariance plus robuste.',
        '<b>Contraintes</b> : budget explicite $\\sum_i x_i I_i \\le B$, possibilité de ne pas tout investir, $\\sum_i y_i \\le K$ et contraintes ESG (intensité carbone).',
        '<b>Validation</b> : backtest sur des décisions passées et comparaison systématique au solveur exact sur de grandes instances.',
        '<b>Industrialisation</b> : application web déployable sur site, import des modèles économiques, gestion de scénarios et assistant IA qui explique les résultats.'
      ],
      modelTitle: 'Le modèle mathématique et la méthode',
      model: `<div class="f tex" data-k="model"></div>
        <div><p><b>Programme quadratique mixte (MIQP), NP-difficile</b> : $2n$ variables et $3n + 13$ contraintes.</p>
        <p class="cap">Rendement espéré de chaque projet, par simulation de Monte Carlo sur le prix du brut :</p>
        <div class="f tex" data-k="van"></div>
        <p>Dans le mémoire, le front est obtenu par la <b>méthode exacte ε-contrainte avec Python + CPLEX (docplex)</b>. Il est comparé à une <b>recherche tabou</b> initialisée par un algorithme glouton : plus rapide, mais avec un front plus irrégulier (figure 6.8).</p>
        <p>Ici, le front est recalculé <b>en direct dans votre navigateur</b> : optimisation quadratique sur chaque sélection de projets, puis recherche locale sur la sélection.</p>
        <p>Les 22 projets sont <b>illustratifs</b>, calibrés pour reproduire les résultats publiés du mémoire : front de 3 000 à ~4 350 M$, et projets 16, 17 et 22 à environ 31 % chacun dans le compromis.</p></div>`
    },
    en: {
      proto: 'Prototype · not on the site',
      eyebrow: 'Decision support · Operations research',
      title: 'Pareto front explorer: <span class="accent-text">E&amp;P project portfolio</span>.',
      sub: 'From my master’s thesis at SONATRACH: selecting which exploration-production projects to fund, in response to ALNAFT tenders, to maximize expected NPV E(NPV) while minimizing risk. Adjust the investment budget and the constraints: the Pareto front is recomputed in real time.',
      badge: 'Illustrative data calibrated on the thesis results · SONATRACH data is confidential',
      method: [
        ['Project evaluation', 'NPV and E(NPV) via Monte Carlo simulation'],
        ['Markowitz model', 'Bi-objective MIQP: max E(NPV), min variance'],
        ['Exact ε-constraint method', 'Complete Pareto front (Python + CPLEX), compared with greedy + tabu search'],
        ['Decision support', 'Risk threshold: best acceptable E(NPV)']
      ],
      params: 'Model remote control',
      iLab: 'Investment budget $I_{\\max}$', iHint: 'Constraint $x_i \\le I_i / I_{\\max}$: the larger the budget, the smaller each project’s maximum share, which forces diversification.',
      kLab: 'Selected projects $K$', dLab: 'Max share per project $\\delta$', pLab: 'Minimum NPV $p_{\\min}$', prodLab: 'Production target',
      rLab: 'Risk threshold (max variance)', rHint: 'The selected portfolio has the best E(NPV) under this threshold. You can also click a point on the curve.',
      reset: 'Reset parameters',
      chartTitle: 'Pareto front: return vs risk', live: 'Live computation',
      axX: 'Risk (portfolio variance)', axY: 'Expected return E(NPV), $M', thr: 'threshold',
      lgCloud: 'Feasible portfolios (dominated)', lgFront: 'Pareto front (efficient solutions)', lgSel: 'Selected portfolio', lgThr: 'Risk threshold',
      stN: 'Pareto-optimal portfolios', stMax: 'max. reachable E(NPV), $M', stMin: 'minimum variance', stMs: 'recompute time',
      infeasible: 'No feasible portfolio: relax the constraints (K, δ, budget, p_min or production).',
      tip: (r, v, k) => `E(NPV) $${r}M · variance ${v} · ${k} projects`,
      selTitle: 'Selected portfolio', selTag: (r) => `variance ≤ ${r}`,
      kpiRet: 'E(NPV), $M', kpiRisk: 'Variance', kpiSd: 'Std. dev.', kpiK: 'Projects', proj: 'Project',
      alloc: 'Capital allocation', prod: 'Production vs target (10 years)', checks: 'Model constraints',
      ck: ['$\\sum_i x_i = 1$: all capital is invested', 'Cardinality: $\\sum_i y_i = K$', '$\\varepsilon \\le x_i \\le \\delta$', '$x_i \\le I_i / I_{\\max}$ (budget)', '$E(\\mathrm{NPV}) \\ge p_{\\min}$', '$\\sum_i P_{it} x_i \\ge P^{\\min}_t$ every year'],
      callout: (r, v) => [`E(NPV) $${r}M`, `variance ${v}`],
      limitsTitle: 'Limitations and possible improvements',
      limitsIntro: 'What I would change to turn an academic model into a deployable decision-support tool:',
      limits: [
        '<b>Risk measure</b>: replace variance with CVaR or semi-variance, better suited to the asymmetric risk of E&amp;P (dry holes, geological success).',
        '<b>Time dimension</b>: multi-period model (CAPEX phasing, annual budgets) and real options (exploration → appraisal → development).',
        '<b>Uncertainty</b>: also simulate geological, technical and fiscal risks, not only the crude price, for a more robust covariance matrix.',
        '<b>Constraints</b>: explicit budget $\\sum_i x_i I_i \\le B$, option not to invest everything, $\\sum_i y_i \\le K$ and ESG constraints (carbon intensity).',
        '<b>Validation</b>: backtesting on past decisions and systematic comparison with the exact solver on large instances.',
        '<b>Industrialization</b>: web application deployable on-premises, import of economic models, scenario management and an AI assistant that explains the results.'
      ],
      modelTitle: 'The mathematical model and the method',
      model: `<div class="f tex" data-k="model"></div>
        <div><p><b>Mixed-integer quadratic program (MIQP), NP-hard</b>: $2n$ variables and $3n + 13$ constraints.</p>
        <p class="cap">Expected return of each project, via Monte Carlo simulation of the crude price:</p>
        <div class="f tex" data-k="van"></div>
        <p>In the thesis, the front is obtained with the <b>exact ε-constraint method using Python + CPLEX (docplex)</b>. It is compared with a <b>tabu search</b> initialized by a greedy algorithm: faster, but with a more irregular front (figure 6.8).</p>
        <p>Here, the front is recomputed <b>live in your browser</b>: quadratic optimization on each project selection, then a local search on the selection.</p>
        <p>The 22 projects are <b>illustrative</b>, calibrated to reproduce the thesis’s published results: front from 3,000 to ~4,350 $M, and projects 16, 17 and 22 at about 31% each in the trade-off.</p></div>`
    }
  };


  /* ---------------- Formules (LaTeX, rendues par KaTeX) ---------------- */
  const modelTex = (VAN, st) => String.raw`(P)\quad\left\{\begin{array}{lll}
    \max & Z_1=\displaystyle\sum_{i=1}^{n}E(\mathrm{${VAN}}_i)\,x_i & \\[12pt]
    \min & Z_2=\displaystyle\sum_{i=1}^{n}\sum_{j=1}^{n}x_i\,x_j\,\sigma_{ij} & \\[14pt]
    \text{${st}} & \displaystyle\sum_{i=1}^{n}x_i=1 & (1)\\[12pt]
     & \displaystyle\sum_{i=1}^{n}E(\mathrm{${VAN}}_i)\,x_i\ \ge\ p_{\min} & (2)\\[12pt]
     & \displaystyle\sum_{i=1}^{n}P_{it}\,x_i\ \ge\ P^{\min}_{t},\quad t=1,\dots,10 & (3)\\[12pt]
     & x_i\ \le\ \dfrac{I_i}{I_{\max}},\quad i=1,\dots,n & (4)\\[12pt]
     & \varepsilon\,y_i\ \le\ x_i\ \le\ \delta\,y_i,\quad i=1,\dots,n & (5)\\[10pt]
     & \displaystyle\sum_{i=1}^{n}y_i=K & (6)\\[10pt]
     & x_i\ge 0,\quad y_i\in\{0,1\} &
  \end{array}\right.`;
  const vanTex = (VAN, price, tax) => String.raw`E(\mathrm{${VAN}}_i)=\sum_{t=1}^{T}\frac{\mathrm{${price}}\cdot P_{it}-\mathrm{Capex}_{it}-\mathrm{Opex}_{it}-\mathrm{${tax}}_{it}}{(1+r)^{t}}`;
  const TEX = {
    fr: { model: modelTex('VAN', 's.c.'), van: vanTex('VAN', 'Prix}_{\\text{simulé}', 'Taxes') },
    en: { model: modelTex('NPV', 's.t.'), van: vanTex('NPV', 'Price}_{\\text{simulated}', 'Taxes') }
  };
  // Remplace chaque $...$ d'un texte par une formule KaTeX en ligne (repli : texte brut)
  const mt = (str) => str.replace(/\$([^$]+)\$/g, (_, m) => {
    if (!window.katex) return m.replace(/\\(le|ge)/g, (x, k) => (k === 'le' ? '≤' : '≥')).replace(/[\\{}]/g, '');
    try { return katex.renderToString(m, { throwOnError: false }); } catch (e) { return m; }
  });
  const renderBlocks = (root) => root.querySelectorAll('[data-k]').forEach((el) => {
    const src = TEX[lang][el.dataset.k];
    if (window.katex) katex.render(src, el, { displayMode: true, throwOnError: false });
    else el.textContent = src;
  });

  /* ---------------- Données illustratives calibrées ---------------- */
  // [n° projet, E(VAN) M$, volatilité, coût d'investissement I_i M$, bassin]
  const RAW = [
    [1, 3080, 1.1, 1500, 0], [2, 3020, 1.0, 1400, 1], [3, 3150, 1.4, 1600, 2], [4, 3100, 1.2, 1450, 3],
    [5, 3200, 1.7, 1700, 0], [6, 3900, 8.0, 2600, 1], [7, 3820, 7.0, 2400, 2], [8, 3250, 2.0, 1800, 3],
    [9, 3750, 6.0, 2200, 0], [10, 3300, 2.4, 1900, 1], [11, 3680, 5.5, 2000, 2], [12, 3600, 5.0, 1900, 3],
    [13, 3550, 4.6, 1850, 0], [14, 3350, 2.8, 2000, 1], [15, 3500, 4.2, 1800, 2], [16, 4380, 16.0, 3600, 3],
    [17, 4340, 15.5, 3400, 0], [18, 3950, 11.0, 2800, 1], [19, 4050, 12.5, 3000, 2], [20, 3450, 6.5, 2100, 3],
    [21, 2980, 3.5, 1600, 0], [22, 4400, 17.0, 3800, 1]
  ];
  const N = RAW.length, YEARS = 10;
  const rng = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const PR = RAW.map(([no, ev, vol, cost, basin]) => ({ no, ev, vol, cost, basin, en: (ev - 3000) / 1000 }));
  (() => { // profils de production (kb/j) : montée, plateau, déclin
    const r = rng(1984);
    PR.forEach((p) => {
      const peak = 30 + 80 * r(), start = 1 + Math.floor(r() * 3), plat = 2 + Math.floor(r() * 3), decl = 0.08 + 0.1 * r();
      p.prod = Array.from({ length: YEARS }, (_, k) => { const t = k + 1; return t < start ? peak * 0.3 * t / start : t < start + plat ? peak : peak * Math.pow(1 - decl, t - start - plat + 1); });
    });
  })();
  const SIG = PR.map((a) => PR.map((b) => (a === b ? a.vol * a.vol : a.vol * b.vol * (0.16 + (a.basin === b.basin ? 0.14 : 0)))));
  const PRODMEAN = Array.from({ length: YEARS }, (_, t) => PR.reduce((s, p) => s + p.prod[t], 0) / N);
  const PN = PR.map((p) => p.prod.map((v, t) => v / PRODMEAN[t])); // production normalisée

  /* ---------------- Paramètres ---------------- */
  const DEF = { Imax: 10000, K: 8, delta: 0.32, eps: 0.01, pmin: 3000, prod: 0.5, R: 40 };
  const prm = { ...DEF };
  const capOf = (i) => Math.min(prm.delta, PR[i].cost / prm.Imax);

  /* Projection exacte sur { Σx = 1, L ≤ x ≤ U } (points de rupture triés) */
  function project(w, L, U) {
    const n = w.length;
    let sU = 0; for (let k = 0; k < n; k++) { if (U[k] < L) return null; sU += U[k]; }
    if (n * L > 1 + 1e-12 || sU < 1 - 1e-12) return null;
    const g = (tau) => { let s = 0; for (let k = 0; k < n; k++) s += Math.min(U[k], Math.max(L, w[k] + tau)); return s; };
    const bp = []; for (let k = 0; k < n; k++) bp.push(L - w[k], U[k] - w[k]);
    bp.sort((a, b) => a - b);
    let a = bp[0], ga = g(a), tau = bp[bp.length - 1];
    for (let k = 1; k < bp.length; k++) {
      const b = bp[k], gb = g(b);
      if (gb >= 1) { tau = gb === ga ? b : a + (1 - ga) * (b - a) / (gb - ga); break; }
      a = b; ga = gb;
    }
    return w.map((v, k) => Math.min(U[k], Math.max(L, v + tau)));
  }

  /* Sous-problème convexe : min x'Σx − μ·en'x + ρ·pénalité(production) sur une sélection S */
  function solveQP(S, x0, mu, iters, rho) {
    const K = S.length, U = S.map(capOf), L = prm.eps, tgt = prm.prod;
    let lip = 0;
    for (let a = 0; a < K; a++) { let s = 0; for (let b = 0; b < K; b++) s += Math.abs(SIG[S[a]][S[b]]); lip = Math.max(lip, s); }
    lip = 2 * lip + (tgt > 0 ? 2 * rho * YEARS * K * 2.5 : 0);
    let x = project(x0, L, U); if (!x) return null;
    let y = x.slice(), t = 1;
    const grad = new Array(K);
    for (let it = 0; it < iters; it++) {
      for (let a = 0; a < K; a++) { let s = 0; const row = SIG[S[a]]; for (let b = 0; b < K; b++) s += row[S[b]] * y[b]; grad[a] = 2 * s - mu * PR[S[a]].en; }
      if (tgt > 0) for (let tt = 0; tt < YEARS; tt++) {
        let p = 0; for (let a = 0; a < K; a++) p += PN[S[a]][tt] * y[a];
        const v = tgt - p; if (v > 0) for (let a = 0; a < K; a++) grad[a] -= 2 * rho * v * PN[S[a]][tt];
      }
      const xn = project(y.map((v, a) => v - grad[a] / lip), L, U);
      const tn = (1 + Math.sqrt(1 + 4 * t * t)) / 2;
      y = xn.map((v, a) => v + ((t - 1) / tn) * (v - x[a]));
      x = xn; t = tn;
    }
    return x;
  }

  function measure(S, x) {
    let ret = 0, risk = 0, prodOK = true;
    for (let a = 0; a < S.length; a++) { ret += PR[S[a]].ev * x[a]; const row = SIG[S[a]]; for (let b = 0; b < S.length; b++) risk += x[a] * x[b] * row[S[b]]; }
    if (prm.prod > 0) for (let t = 0; t < YEARS; t++) { let p = 0; for (let a = 0; a < S.length; a++) p += PN[S[a]][t] * x[a]; if (p < prm.prod - 2e-3) { prodOK = false; break; } }
    return { S, x, ret, risk, prodOK, retOK: ret >= prm.pmin - 1e-6 };
  }
  const objective = (m, mu) => m.risk - mu * (m.ret - 3000) / 1000;

  function evalSubset(S, warm, mu) {
    const w = S.map((i) => (warm.has(i) ? warm.get(i) : prm.eps));
    let x = solveQP(S, w, mu, 30, 4); if (!x) return null;
    let m = measure(S, x);
    if (!m.prodOK && prm.prod > 0) { x = solveQP(S, x, mu, 40, 40); m = measure(S, x); }
    m.F = objective(m, mu) + (m.prodOK ? 0 : 1e6);
    return m;
  }
  const capsOK = (S) => S.reduce((s, i) => s + capOf(i), 0) >= 1 - 1e-9 && S.length * prm.eps <= 1;

  function bestForMu(mu, prev) {
    const rank = PR.map((p, i) => i).sort((a, b) => (mu * PR[b].en - PR[b].vol ** 2) - (mu * PR[a].en - PR[a].vol ** 2));
    let S = prev ? prev.S.slice() : rank.slice(0, prm.K);
    if (S.length !== prm.K) S = rank.slice(0, prm.K);
    // rendre la sélection compatible avec le budget (somme des parts max ≥ 1)
    let guard = 0;
    while (!capsOK(S) && guard++ < N) {
      const out = PR.map((p, i) => i).filter((i) => !S.includes(i)).sort((a, b) => capOf(b) - capOf(a));
      const worst = S.reduce((w, i) => (capOf(i) < capOf(w) ? i : w));
      if (!out.length || capOf(out[0]) <= capOf(worst)) break;
      S[S.indexOf(worst)] = out[0];
    }
    if (!capsOK(S)) return null;
    const warm = new Map(prev ? prev.S.map((i, k) => [i, prev.x[k]]) : []);
    let cur = evalSubset(S, warm, mu); if (!cur) return null;
    for (let pass = 0; pass < 2; pass++) {
      let improved = false;
      const members = cur.S.map((i, k) => [i, cur.x[k]]).sort((a, b) => a[1] - b[1]).slice(0, 4).map((o) => o[0]);
      const cands = rank.filter((i) => !cur.S.includes(i)).slice(0, 6);
      const w2 = new Map(cur.S.map((i, k) => [i, cur.x[k]]));
      outer: for (const a of members) for (const b of cands) {
        const S2 = cur.S.map((i) => (i === a ? b : i));
        if (!capsOK(S2)) continue;
        const m = evalSubset(S2, w2, mu);
        if (m && m.F < cur.F - 1e-7) { cur = m; improved = true; break outer; }
      }
      if (!improved) break;
    }
    return cur;
  }

  const dom = (a, b) => a.ret >= b.ret && a.risk <= b.risk && (a.ret > b.ret || a.risk < b.risk);
  function computeFront() {
    const t0 = performance.now();
    const mus = [0]; for (let k = 0; k < 36; k++) mus.push(0.3 * Math.pow(10000, k / 35));
    const sols = []; let prev = null;
    const solveAt = (mu, p) => { const s = bestForMu(mu, p); if (s) { s.mu = mu; sols.push(s); } return s; };
    for (const mu of mus) { const s = solveAt(mu, prev); if (s) prev = s; }
    // densification là où la courbe a des trous
    for (let round = 0; round < 2; round++) {
      const ok = sols.filter((s) => s.prodOK).sort((a, b) => a.mu - b.mu);
      for (let k = 1; k < ok.length; k++) {
        const a = ok[k - 1], b = ok[k];
        if (Math.abs(b.ret - a.ret) > 45 || Math.abs(b.risk - a.risk) > 5) {
          const m1 = Math.sqrt(Math.max(a.mu, 0.05) * b.mu);
          solveAt(m1, a); solveAt(Math.sqrt(Math.max(a.mu, 0.05) * m1), a); solveAt(Math.sqrt(m1 * b.mu), b);
        }
      }
    }
    let front = [];
    sols.filter((s) => s.prodOK && s.retOK).sort((a, b) => b.ret - a.ret).forEach((s) => {
      if (front.some((f) => dom(f, s) || (Math.abs(f.ret - s.ret) < 2 && Math.abs(f.risk - s.risk) < 0.08))) return;
      front = front.filter((f) => !dom(s, f)); front.push(s);
    });
    front.sort((a, b) => a.risk - b.risk);
    // nuage de portefeuilles réalisables (contexte : solutions dominées)
    const r = rng(77), cloud = [];
    for (let k = 0; k < 420 && cloud.length < 260; k++) {
      const S = PR.map((p, i) => i).sort(() => r() - 0.5).slice(0, prm.K);
      if (!capsOK(S)) continue;
      const x = project(S.map(() => r()), prm.eps, S.map(capOf)); if (!x) continue;
      const m = measure(S, x); if (m.prodOK && m.retOK) cloud.push(m);
    }
    return { front, cloud, ms: performance.now() - t0 };
  }

  /* ---------------- État et rendu ---------------- */
  let lang = 'fr', data = { front: [], cloud: [], ms: 0 }, sel = null, firstDraw = true, scales = null;
  const nf = (v, d = 0) => v.toLocaleString(lang === 'fr' ? 'fr-FR' : 'en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  const W = 720, H = 440, M = { l: 70, r: 20, t: 18, b: 52 };

  function pick() {
    const f = data.front; if (!f.length) return null;
    const under = f.filter((s) => s.risk <= prm.R + 1e-9);
    return under.length ? under.reduce((b, s) => (s.ret > b.ret ? s : b)) : f[0];
  }

  // Courbe lisse monotone (Fritsch–Carlson)
  function smoothPath(P) {
    if (P.length < 2) return '';
    const n = P.length, dx = [], dy = [], m = [], tg = new Array(n);
    for (let i = 0; i < n - 1; i++) { dx.push(P[i + 1][0] - P[i][0]); dy.push(P[i + 1][1] - P[i][1]); m.push(dx[i] ? dy[i] / dx[i] : 0); }
    tg[0] = m[0]; tg[n - 1] = m[n - 2];
    for (let i = 1; i < n - 1; i++) tg[i] = m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2;
    for (let i = 0; i < n - 1; i++) {
      if (m[i] === 0) { tg[i] = tg[i + 1] = 0; continue; }
      const a = tg[i] / m[i], b = tg[i + 1] / m[i], s = a * a + b * b;
      if (s > 9) { const k = 3 / Math.sqrt(s); tg[i] = k * a * m[i]; tg[i + 1] = k * b * m[i]; }
    }
    let d = `M${P[0][0].toFixed(1)},${P[0][1].toFixed(1)}`;
    for (let i = 0; i < n - 1; i++) {
      const h = dx[i] / 3;
      d += ` C${(P[i][0] + h).toFixed(1)},${(P[i][1] + tg[i] * h).toFixed(1)} ${(P[i + 1][0] - h).toFixed(1)},${(P[i + 1][1] - tg[i + 1] * h).toFixed(1)} ${P[i + 1][0].toFixed(1)},${P[i + 1][1].toFixed(1)}`;
    }
    return d;
  }

  function draw() {
    const t = T[lang], svg = $('#px-chart'), f = data.front;
    sel = pick();
    const xMax = 150, y0 = Math.min(2900, prm.pmin - 60), y1 = 4500;
    const sx = (v) => M.l + (Math.min(v, xMax) / xMax) * (W - M.l - M.r);
    const sy = (v) => H - M.b - ((v - y0) / (y1 - y0)) * (H - M.t - M.b);
    scales = { sx, sy };
    let s = `<defs>
      <linearGradient id="lineGrad" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#4C8DFF"/><stop offset=".55" stop-color="#19D3BE"/><stop offset="1" stop-color="#A394FF"/></linearGradient>
      <linearGradient id="areaGrad" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#19D3BE" stop-opacity=".30"/><stop offset="1" stop-color="#19D3BE" stop-opacity="0"/></linearGradient>
      <filter id="glow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    </defs>`;
    // grille + axes
    s += '<g class="grid">';
    let ax = '<g class="ax">';
    for (let v = 0; v <= xMax; v += 25) { s += `<line x1="${sx(v)}" x2="${sx(v)}" y1="${M.t}" y2="${H - M.b}"/>`; ax += `<text x="${sx(v)}" y="${H - M.b + 18}" text-anchor="middle">${nf(v)}</text>`; }
    for (let v = Math.ceil(y0 / 200) * 200; v <= y1; v += 200) { s += `<line x1="${M.l}" x2="${W - M.r}" y1="${sy(v)}" y2="${sy(v)}"/>`; ax += `<text x="${M.l - 8}" y="${sy(v) + 4}" text-anchor="end">${nf(v)}</text>`; }
    s += '</g>' + ax + '</g>';
    s += `<text class="ax-title" x="${(M.l + W - M.r) / 2}" y="${H - 10}" text-anchor="middle">${t.axX}</text>`;
    s += `<text class="ax-title" transform="translate(18 ${(M.t + H - M.b) / 2}) rotate(-90)" text-anchor="middle">${t.axY}</text>`;
    // zone hors tolérance + seuil
    const xr = sx(prm.R);
    s += `<rect class="over" x="${xr}" y="${M.t}" width="${Math.max(0, W - M.r - xr)}" height="${H - M.t - M.b}"/>`;
    s += `<g class="pmin"><line x1="${M.l}" x2="${W - M.r}" y1="${sy(prm.pmin)}" y2="${sy(prm.pmin)}"/><text x="${W - M.r - 4}" y="${sy(prm.pmin) - 6}" text-anchor="end">p_min</text></g>`;
    // nuage
    s += data.cloud.map((c) => `<circle class="cloud" cx="${sx(c.risk).toFixed(1)}" cy="${sy(c.ret).toFixed(1)}" r="2.2"/>`).join('');
    // front
    if (f.length) {
      const P = f.map((p) => [sx(p.risk), sy(p.ret)]);
      const d = smoothPath(P);
      s += `<path class="front-area" d="${d} L${P[P.length - 1][0].toFixed(1)},${H - M.b} L${P[0][0].toFixed(1)},${H - M.b} Z"/>`;
      s += `<path class="front-line${firstDraw ? ' draw' : ''}" d="${d}"/>`;
      s += f.map((p) => `<circle class="front-pt" cx="${sx(p.risk).toFixed(1)}" cy="${sy(p.ret).toFixed(1)}" r="2.6"/>`).join('');
      firstDraw = false;
    }
    s += `<g class="thr"><line x1="${xr}" x2="${xr}" y1="${M.t}" y2="${H - M.b}"/><text x="${xr + 6}" y="${M.t + 12}">${t.thr} ${nf(prm.R, prm.R % 1 ? 1 : 0)}</text></g>`;
    // portefeuille retenu + bulle
    if (sel) {
      const cx = sx(sel.risk), cy = sy(sel.ret), lines = t.callout(nf(sel.ret), nf(sel.risk, 1));
      s += `<circle class="sel-halo" cx="${cx}" cy="${cy}" r="14"/><circle class="sel" cx="${cx}" cy="${cy}" r="6"/>`;
      const bw = 150, bh = 42, right = cx + 18 + bw < W - M.r, bx = right ? cx + 16 : cx - 16 - bw, by = Math.min(Math.max(cy + 10, M.t + 4), H - M.b - bh - 4);
      s += `<g class="callout"><rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="9"/><text class="k" x="${bx + 12}" y="${by + 17}">${lines[0]}</text><text x="${bx + 12}" y="${by + 33}">${lines[1]}</text></g>`;
    }
    svg.innerHTML = s;

    $('#px-status').innerHTML = `<span class="live"><i></i>${t.live}</span>`;
    $('#px-stats').innerHTML = f.length
      ? `<div><b>${f.length}</b><span>${t.stN}</span></div><div><b>${nf(f[f.length - 1].ret)}</b><span>${t.stMax}</span></div><div><b>${nf(f[0].risk, 1)}</b><span>${t.stMin}</span></div><div><b>${nf(data.ms)} ms</b><span>${t.stMs}</span></div>`
      : `<div style="grid-column:1/-1;color:#FF6B6B;font-size:.85rem">${t.infeasible}</div>`;
    renderDetail();
  }

  function renderDetail() {
    const t = T[lang], s = sel, el = $('#px-detail');
    if (!s) { el.innerHTML = `<h3>${t.selTitle}</h3><p class="empty">${t.infeasible}</p>`; return; }
    const items = s.S.map((i, k) => ({ no: PR[i].no, x: s.x[k] })).sort((a, b) => b.x - a.x), mx = items[0].x;
    const alloc = items.map((o) => `<div><span>${t.proj} ${o.no}</span><i style="width:${(o.x / mx) * 100}%"></i><em>${nf(o.x * 100, 1)} %</em></div>`).join('');
    const pp = [], tg = [];
    for (let y = 0; y < YEARS; y++) { pp.push(s.S.reduce((a, i, k) => a + PR[i].prod[y] * s.x[k], 0)); tg.push(prm.prod * PRODMEAN[y]); }
    const pm = Math.max(...pp, ...tg) * 1.1, bw = 22, gap = 6, ph = 90;
    let bars = '';
    pp.forEach((v, y) => { const ok = v >= tg[y] * 0.998, h = (v / pm) * ph, x = 4 + y * (bw + gap); bars += `<rect x="${x}" y="${ph - h}" width="${bw}" height="${h}" rx="3" fill="${ok ? '#19D3BE' : '#FF6B6B'}" opacity=".85"/><text x="${x + bw / 2}" y="${ph + 12}" text-anchor="middle">${y + 1}</text>`; });
    if (prm.prod > 0) bars += `<polyline points="${tg.map((v, y) => `${4 + y * (bw + gap)},${(ph - (v / pm) * ph).toFixed(1)} ${4 + y * (bw + gap) + bw},${(ph - (v / pm) * ph).toFixed(1)}`).join(' ')}" fill="none" stroke="#F2C94C" stroke-width="1.6" stroke-dasharray="3 2"/>`;
    const ok = [Math.abs(s.x.reduce((a, b) => a + b, 0) - 1) < 1e-6, s.S.length === prm.K, s.x.every((v) => v >= prm.eps - 1e-9 && v <= prm.delta + 1e-9), s.S.every((i, k) => s.x[k] <= PR[i].cost / prm.Imax + 1e-9), s.retOK, s.prodOK || prm.prod === 0];
    el.innerHTML = `<h3>${t.selTitle}<small>${t.selTag(nf(prm.R, prm.R % 1 ? 1 : 0))}</small></h3>
      <div class="kpis"><div class="kpi"><b>${nf(s.ret)}</b><span>${t.kpiRet}</span></div><div class="kpi"><b>${nf(s.risk, 1)}</b><span>${t.kpiRisk}</span></div><div class="kpi"><b>${nf(Math.sqrt(s.risk), 2)}</b><span>${t.kpiSd}</span></div><div class="kpi"><b>${s.S.length}</b><span>${t.kpiK}</span></div></div>
      <div class="sub-t">${t.alloc}</div><div class="alloc">${alloc}</div>
      <div class="sub-t">${t.prod}</div><div class="prod"><svg viewBox="0 0 ${4 + YEARS * (bw + gap)} ${ph + 16}">${bars}</svg></div>
      <div class="sub-t">${t.checks}</div><ul class="checks">${t.ck.map((c, k) => `<li class="${ok[k] ? 'ok' : 'ko'}">${mt(c)}</li>`).join('')}</ul>`;
  }

  function labels() {
    const cur = lang === 'fr' ? ' M$' : ' $M';
    $('#px-vI').textContent = nf(prm.Imax) + cur; $('#px-vK').textContent = prm.K; $('#px-vD').textContent = nf(prm.delta * 100) + ' %';
    $('#px-vP').textContent = nf(prm.pmin) + cur; $('#px-vProd').textContent = prm.prod ? nf(prm.prod * 100) + ' %' : '—'; $('#px-vR').textContent = nf(prm.R, prm.R % 1 ? 1 : 0);
  }
  function texts() {
    const t = T[lang];
    root.querySelectorAll('[data-t]').forEach((e) => { const v = t[e.dataset.t]; if (typeof v === 'string') e.innerHTML = mt(v); });
    $('#px-method').innerHTML = t.method.map((m) => `<li><b>${m[0]}</b><span>${m[1]}</span></li>`).join('');
    $('#px-legend').innerHTML = `<span><i style="background:rgba(154,165,191,.5)"></i>${t.lgCloud}</span><span><i style="background:linear-gradient(90deg,#4C8DFF,#19D3BE,#A394FF)"></i>${t.lgFront}</span><span><i style="background:#F2C94C"></i>${t.lgSel}</span><span><i style="background:transparent;border:1.5px dashed #F2C94C;border-radius:2px"></i>${t.lgThr}</span>`;
    $('#px-model').innerHTML = mt(t.model); renderBlocks($('#px-model'));
    $('#px-limits').innerHTML = `<h3>${t.limitsTitle}</h3><p>${t.limitsIntro}</p><ul>${t.limits.map((l) => `<li>${mt(l)}</li>`).join('')}</ul>`; $('#px-reset').textContent = t.reset;
    labels(); draw();
  }

  /* ---------------- Calcul en temps réel ---------------- */
  let pending = false;
  const recompute = () => { if (pending) return; pending = true; setTimeout(() => { pending = false; data = computeFront(); draw(); }, 0); };
  const fields = { I: ['Imax', parseFloat], K: ['K', (v) => parseInt(v, 10)], D: ['delta', parseFloat], P: ['pmin', parseFloat], Prod: ['prod', (v) => parseFloat(v) / 100], R: ['R', parseFloat] };
  Object.entries(fields).forEach(([id, [k, f]]) => $('#px-' + id).addEventListener('input', (e) => {
    prm[k] = f(e.target.value); labels();
    if (k === 'R') draw(); else recompute();   // le seuil ne change pas le front
  }));
  $('#px-reset').addEventListener('click', () => {
    Object.assign(prm, DEF);
    $('#px-I').value = DEF.Imax; $('#px-K').value = DEF.K; $('#px-D').value = DEF.delta; $('#px-P').value = DEF.pmin; $('#px-Prod').value = DEF.prod * 100; $('#px-R').value = DEF.R;
    labels(); recompute();
  });
  // La langue suit le sélecteur FR/EN du site (événement émis par js/script.js)
  document.addEventListener('langchange', (e) => { lang = e.detail === 'en' ? 'en' : 'fr'; texts(); });

  // survol et clic sur la courbe
  const svg = $('#px-chart'), tip = $('#px-tip');
  const nearest = (ev) => {
    if (!scales || !data.front.length) return null;
    const pt = svg.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM().inverse());
    let best = null, bd = 16;
    for (const h of data.front) { const d = Math.hypot(scales.sx(h.risk) - p.x, scales.sy(h.ret) - p.y); if (d < bd) { bd = d; best = h; } }
    return best;
  };
  svg.addEventListener('mousemove', (ev) => {
    const h = nearest(ev);
    if (!h) { tip.hidden = true; svg.style.cursor = 'default'; return; }
    svg.style.cursor = 'pointer';
    const k = svg.getBoundingClientRect().width / W;
    tip.hidden = false; tip.textContent = T[lang].tip(nf(h.ret), nf(h.risk, 1), h.S.length);
    tip.style.left = scales.sx(h.risk) * k + 'px'; tip.style.top = scales.sy(h.ret) * k + 'px';
  });
  svg.addEventListener('mouseleave', () => { tip.hidden = true; });
  svg.addEventListener('click', (ev) => {
    const h = nearest(ev); if (!h) return;
    prm.R = Math.round(h.risk * 10) / 10 + 0.05;   // le seuil se place juste sur le point cliqué
    $('#px-R').value = prm.R; labels(); draw();
  });

  /* ---------------- Démarrage ---------------- */
  lang = window.__lang === 'en' ? 'en' : 'fr';
  data = computeFront();
  texts();
  // La courbe se dessine quand la section arrive à l'écran
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => { if (es[0].isIntersecting) { firstDraw = true; draw(); io.disconnect(); } }, { threshold: 0.35 });
    io.observe($('#px-chart'));
  }
})();
