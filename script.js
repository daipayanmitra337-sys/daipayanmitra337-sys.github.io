/* Daipayan Mitra: portfolio interactions (vanilla JS, no build step) */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- torn paper edges (seeded so they look the same every load) ---------- */
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  $$('.tear').forEach(el => {
    let d = 'M0,26 L0,' + (8 + rnd() * 10).toFixed(1);
    for (let x = 0; x <= 1200; x += 10 + rnd() * 22) d += ` L${x.toFixed(1)},${(3 + rnd() * 18).toFixed(1)}`;
    d += ' L1200,12 L1200,26 Z';
    el.innerHTML = `<svg viewBox="0 0 1200 26" preserveAspectRatio="none"><path fill="currentColor" d="${d}"/></svg>`;
  });

  /* ---------- nav: hide on scroll down, active link, burger ---------- */
  const nav = $('.nav'), bar = $('.progress');
  let lastY = 0;
  addEventListener('scroll', () => {
    const y = scrollY;
    nav.classList.toggle('hide', y > lastY && y > 400 && !$('.nav-links').classList.contains('open'));
    lastY = y;
    const h = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${h > 0 ? y / h : 0})`;
  }, { passive: true });

  const burger = $('.burger'), links = $('.nav-links');
  burger.addEventListener('click', () => {
    const open = links.classList.toggle('open');
    burger.setAttribute('aria-expanded', open);
  });
  $$('.nav-links a').forEach(a => a.addEventListener('click', () => { links.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); }));

  const sections = $$('main section[id]');
  const spy = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) $$('.nav-links a').forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  sections.forEach(s => spy.observe(s));

  /* ---------- reveal + counters ---------- */
  const fmt = (n, dec, comma) => { const s = n.toFixed(dec); return comma ? Number(s).toLocaleString('en-IN') : s; };
  const count = el => {
    const to = parseFloat(el.dataset.to), dec = +(el.dataset.dec || 0), suf = el.dataset.suffix || '', comma = el.dataset.comma;
    if (reduce) return;
    const t0 = performance.now(), dur = 1600;
    const tick = t => {
      const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 4);
      el.textContent = fmt(to * e, dec, comma) + suf;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in');
    $$('.count', e.target).forEach(count);
    io.unobserve(e.target);
  }), { threshold: .15 });
  $$('.reveal').forEach(el => io.observe(el));

  /* ---------- before / after ---------- */
  $$('.compare').forEach(c => {
    const r = $('input', c);
    r.addEventListener('input', () => c.style.setProperty('--pos', r.value + '%'));
  });

  /* ---------- filters ---------- */
  $$('.chip').forEach(ch => ch.addEventListener('click', () => {
    $$('.chip').forEach(c => { c.classList.toggle('is-on', c === ch); c.setAttribute('aria-selected', c === ch); });
    const f = ch.dataset.filter;
    $$('.bento .card').forEach(card => card.classList.toggle('is-hidden', f !== 'all' && !card.dataset.cat.split(' ').includes(f)));
  }));

  /* ---------- tilt + magnetic (pointer devices only) ---------- */
  if (!reduce && matchMedia('(hover: hover)').matches) {
    $$('.card, [data-tilt]').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        const base = el.matches('.polaroid') ? 'rotate(4deg) ' : '';
        el.style.transform = `${base}perspective(900px) rotateY(${x * 6}deg) rotateX(${-y * 6}deg) translateY(-4px)`;
      });
      el.addEventListener('pointerleave', () => el.style.transform = '');
    });
    $$('.magnetic').forEach(b => {
      b.addEventListener('pointermove', e => {
        const r = b.getBoundingClientRect();
        b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .18}px, ${(e.clientY - r.top - r.height / 2) * .3}px)`;
      });
      b.addEventListener('pointerleave', () => b.style.transform = '');
    });
  }

  /* ---------- typing in the search mock ---------- */
  const typed = $('.typed');
  if (typed && !reduce) {
    const text = typed.dataset.text; let i = 0, started = false;
    new IntersectionObserver((es, o) => {
      if (!es[0].isIntersecting || started) return; started = true; o.disconnect();
      typed.textContent = '';
      const t = setInterval(() => { typed.textContent = text.slice(0, ++i); if (i >= text.length) clearInterval(t); }, 70);
    }, { threshold: .5 }).observe(typed);
  }

  /* ---------- horizontal strip drag ---------- */
  const strip = $('.strip');
  if (strip) {
    let down = false, sx = 0, sl = 0, moved = false;
    strip.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; down = true; moved = false; sx = e.clientX; sl = strip.scrollLeft; });
    addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - sx; if (Math.abs(dx) > 5) { moved = true; strip.classList.add('dragging'); } strip.scrollLeft = sl - dx; });
    addEventListener('pointerup', () => { down = false; strip.classList.remove('dragging'); });
    strip.addEventListener('click', e => { if (moved) { e.stopPropagation(); e.preventDefault(); } }, true);
  }

  /* ---------- lightbox ---------- */
  const lb = $('.lightbox'), lbImg = $('img', lb), lbCap = $('.lb-cap', lb);
  const openLB = (src, cap) => { lbImg.src = src; lbImg.alt = cap || ''; lbCap.textContent = cap || ''; lb.showModal(); };
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-lightbox]');
    if (t) openLB(t.dataset.lightbox, t.dataset.caption);
  });
  $('.lb-close').addEventListener('click', () => lb.close());
  lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });

  /* ---------- case studies ---------- */
  const g = (items, square) => `<div class="case-gallery${square ? ' square' : ''}">${items.map(([src, cap]) =>
    `<button data-lightbox="${src}" data-caption="${cap}"><img src="${src}" alt="${cap}" loading="lazy"><span>${cap}</span></button>`).join('')}</div>`;
  const block = (title, html) => `<div class="case-block"><h3>${title}</h3><div>${html}</div></div>`;
  const list = arr => `<ul>${arr.map(x => `<li>${x}</li>`).join('')}</ul>`;

  const CASES = {
    realme: {
      tags: ['Google Ads · Search', 'Simulated · No real spend'],
      title: 'realme Buds Air8: a non-brand Search campaign',
      lead: 'I planned and built a Google Search campaign in a Google Ads account, explaining every setting, and judged each decision against break-even economics instead of clicks.',
      notice: 'Simulated campaign built 5–9 Dec 2026. It was not published and no money was spent. Margin, fulfilment cost and conversion rate are my assumptions.',
      kpis: [['₹612.50', 'Profit per order = break-even CPA'], ['₹12.25', 'Break-even CPC at 2% CVR'], ['5.88×', 'Break-even ROAS'], ['₹9,000/day', 'Budget = 14.7× break-even CPA']],
      body: block('The problem', '<p>Buds Air8 launched at ₹3,599 in India’s most crowded audio price band (₹3,000–5,000), where shoppers search by price, for example “best earbuds under 4000”.</p>') +
        block('My angle', '<p>Win price-band comparison searches with honest, number-led ads, and test every keyword and budget decision against break-even.</p>') +
        block('Unit economics', `<div class="code">Price incl. GST              ₹3,599
Price excl. 18% GST          ₹3,050
Gross margin (assumed 25%)   ₹762.50
Fulfilment (assumed)        −₹150
Profit per order           = ₹612.50  → max affordable CPA</div>`) +
        block('Key decisions', list([
          '<b>Bidding:</b> Maximise conversions with no target CPA at launch. Add tCPA ≤ ₹612.50 after about 30 conversions.',
          '<b>Networks:</b> Google Search only. Search partners and Display are off to keep the data clean.',
          '<b>AI Max off:</b> so the test measures <i>my</i> keywords and copy, and rewritten text cannot drop the “ANC off” battery caveat.',
          '<b>Keywords:</b> 11 terms from Keyword Planner and Ubersuggest, using phrase match for head terms and exact for long-tail. I rejected “best anc earbuds under 4000” because its CPC was at break-even.',
          '<b>Budget:</b> ₹9,000/day instead of Google’s ₹4,849.90, because Google’s figure is under 10× CPA and would give Smart Bidding too little data. Changes stay at 20% or less at a time.',
          '<b>Ignored on purpose:</b> the 80.6% optimisation score, which pushed broad match and auto-applied assets.'
        ])) +
        block('Keywords (sample)', `<table class="kw-table"><thead><tr><th>Keyword</th><th>KP vol.</th><th>Top-of-page bid</th></tr></thead><tbody>
          <tr><td>"best earbuds under 4000"</td><td>5,000</td><td>₹1.66–10.80</td></tr>
          <tr><td>"earbuds under 4000"</td><td>500</td><td>₹0.98–6.61</td></tr>
          <tr><td>"best tws under 4000"</td><td>500</td><td>₹1.86–9.53</td></tr>
          <tr><td>[anc earbuds under 4000]</td><td>50</td><td>₹1.80–9.64</td></tr>
          <tr><td>[best noise cancelling earbuds under 4000]</td><td>50</td><td>₹3.30–13.67</td></tr></tbody></table>`) +
        block('Measurement', '<p>For the first 30 days I would judge CPA against ₹612.50, conversion rate against 2%, and average CPC against ₹12.25, review search terms weekly, and track everything in GA4 with a campaign-level UTM suffix.</p>') +
        block('Read it all', `<div class="case-actions"><a class="btn btn-ink" href="assets/docs/realme-search-case-study.pdf" target="_blank" rel="noopener">Full case study PDF ↗</a></div>`)
    },

    linksoft: {
      tags: ['SEO · Distribution · LinkedIn', 'Real internship work'],
      title: 'Linksoft: an organic distribution system',
      lead: 'At Linksoft Technologies I ran on-page and off-page SEO for a Webflow site and built a repeatable system for publishing and syndicating content, then tracked the results in GA4.',
      kpis: [['88 → 97', 'On-page SEO score'], ['1.3K → 2.4K', 'Backlinks'], ['10 → 13', 'Domain authority'], ['+4,008', 'LinkedIn followers in 6 months']],
      body: block('What I did', list([
          'Keyword mapping, metadata updates, canonical tags and schema markup on the company’s Webflow site.',
          'Researched and scored <b>42+ publishing and syndication platforms</b> by platform fit, backlink value, cost and editorial process.',
          'Wrote a <b>canonical-first syndication workflow</b>, so republished content never competes with the original.',
          'Set up GA4 and UTM referral tracking so each distribution channel could be credited.',
          'Built a <b>30-day LinkedIn content calendar</b> for the company and founder profiles from competitor and audience research.'
        ])) +
        block('Proof', g([
          ['assets/work/proof-seo-before.jpg', 'Ubersuggest at the start'],
          ['assets/work/proof-seo-after.jpg', 'Ubersuggest later on'],
          ['assets/work/proof-li-apr.jpg', 'LinkedIn followers, April 2026'],
          ['assets/work/proof-li-6mo.jpg', 'LinkedIn followers, Apr–Sep 2026']
        ])) +
        block('Writing for the brand', '<p>Several LinkedIn posts and the 8-slide carousel in the Creatives section were made for this account. You can read them in the writing library.</p>')
    },

    marshall: {
      tags: ['Launch strategy · GTM', 'Coursework · Spinnaker Analytics'],
      title: 'Marshall Motif II: Project “Soundstage”',
      lead: 'A simulated India launch plan for Marshall’s Motif II earbuds, combining audience identity, creative direction and a phased search, social, email and video plan.',
      notice: 'A learning project. Campaigns, creative and partnerships are proposals, and the ROAS figure is a planning target, not a result.',
      kpis: [['4.0×', 'Modeled ROAS target'], ['₹1.5 Cr', 'Proposed budget'], ['3', 'Phases: awareness → engagement → conversion']],
      body: block('The brief', '<p>Launch Marshall Motif II in India using creative positioning and a coordinated mix of search, social, email and video.</p>') +
        block('Approach', list([
          'Targeted an audience driven by creative identity, visual style and sound.',
          'Organised content into awareness, engagement and conversion phases.',
          'Proposed Search and video campaigns that link product discovery to purchase intent.',
          'Planned for risks including ad fatigue, product returns and stock delays.'
        ])) +
        block('From the deck', g([
          ['assets/work/marshall-11.webp', 'Persona: Aria Sen'],
          ['assets/work/marshall-16.webp', 'Phased launch calendar'],
          ['assets/work/marshall-19.webp', 'Keyword research'],
          ['assets/work/marshall-28.webp', 'Pre-launch email concepts'],
          ['assets/work/marshall-33.webp', 'Video teaser concepts']
        ])) +
        block('Slides', `<div class="case-actions"><a class="btn btn-ink" href="assets/docs/marshall-selected-work.pdf" target="_blank" rel="noopener">Selected slides PDF ↗</a></div>`)
    },

    jaypore: {
      tags: ['D2C · Home décor', 'Coursework · Spinnaker Analytics'],
      title: 'Jaypore: heritage meets digital',
      lead: 'A simulated digital marketing proposal for an artisanal home décor brand, linking craft-led storytelling to a structured channel strategy.',
      notice: 'A learning project. The ₹4 lakh/month pilot and 4.2× ROAS are planning assumptions, not money spent or returns achieved.',
      kpis: [['4.2×', 'Modeled ROAS'], ['₹4L/mo', 'Proposed pilot budget'], ['2', 'Contrasting personas']],
      body: block('The brief', '<p>Connect an artisanal home décor brand with the right audiences, content and purchase journeys.</p>') +
        block('Approach', list([
          'Two contrasting personas: <b>Aspirant Arjun</b>, a contemporary and conscious décor buyer, and <b>Heritage Harini</b>, a heritage-led collector.',
          'Linked inspiration-led social content to search intent and an email nurture journey.',
          'Mapped the content plan around trust, inspiration, education and conversion.',
          'Proposed Google Ads Search and Performance Max alongside SEO and content.'
        ])) +
        block('From the deck', g([
          ['assets/work/jaypore-23.webp', 'Persona: Aspirant Arjun'],
          ['assets/work/jaypore-24.webp', 'Persona: Heritage Harini'],
          ['assets/work/jaypore-37.webp', 'Monthly content calendar'],
          ['assets/work/jaypore-44.webp', 'Search + PMax structure'],
          ['assets/work/jaypore-52.webp', 'Email creative concepts']
        ])) +
        block('Slides', `<div class="case-actions"><a class="btn btn-ink" href="assets/docs/jaypore-selected-work.pdf" target="_blank" rel="noopener">Selected slides PDF ↗</a></div>`)
    },

    sienna: {
      tags: ['Full-funnel · Local', 'Capstone · Boston Institute of Analytics'],
      title: 'Sienna Store & Cafe: “Maati to Menu”',
      lead: 'My diploma capstone: a full digital strategy for a Kolkata cafe and artisan store, built around a storytelling idea that connects diners to the farmers and potters behind each plate.',
      notice: 'An academic capstone. Budgets and KPIs are planned targets.',
      kpis: [['₹1.5L', 'Monthly budget, zero-based'], ['<₹40', 'Target cost per store visit'], ['~850K', 'Reachable Kolkata audience (Meta)'], ['6', 'Channels in one funnel']],
      body: block('Insight', '<p>Searches for “best cafe Kolkata” (2.4K) are about three times those for “cheap cafe” (720). This audience picks quality over price, so Sienna should compete on story and craft, not on ad spend.</p>') +
        block('Strategy', list([
          '<b>Awareness:</b> “The Artisan’s Lens”, a mix of 40% Reels, 40% stills and 20% UGC, with micro-storytellers instead of only food influencers.',
          '<b>Footfall:</b> Google Business Profile optimisation plus Performance Max for store visits within 3–5 km.',
          '<b>Retention:</b> WhatsApp for transactions and email for storytelling, using “Welcome” and “Weekend” flows.',
          '<b>Engagement:</b> a #MySiennaCorner UGC contest and a “Secret Menu Drop” for FOMO.',
          '<b>SEO:</b> fix the mobile performance score of 65, move the menu from images to HTML, add LocalBusiness schema, and start a “Stories from the Soil” blog.',
          '<b>Risk:</b> the L.E.A.F. review protocol, automated ad “kill switches” and double opt-in email.'
        ])) +
        block('Budget split', `<table class="kw-table"><thead><tr><th>Channel</th><th>Budget</th><th>Role</th></tr></thead><tbody>
          <tr><td>SEM (PMax + Search)</td><td>₹40,000</td><td>The sales engine</td></tr>
          <tr><td>Content production</td><td>₹35,000</td><td>The fuel</td></tr>
          <tr><td>Social ads (Meta)</td><td>₹30,000</td><td>The billboard</td></tr>
          <tr><td>Influencers</td><td>₹25,000</td><td>The validator</td></tr>
          <tr><td>SEO</td><td>₹15,000</td><td>The asset builder</td></tr>
          <tr><td>Email</td><td>₹5,000</td><td>The closer</td></tr></tbody></table>`)
    },

    carousel: {
      tags: ['LinkedIn carousel', 'B2B tech'],
      title: '“6 Predictions for 2027”',
      lead: 'An 8-slide carousel about the AI paradox: more automation, more humans, more work. It uses a calm, product-UI visual language to make a contrarian idea easy to scan.',
      notice: 'The predictions are editorial ideas, not measured outcomes.',
      body: block('Slides', g([0,1,2,3,4,5,6,7].map(i => [`assets/work/carousel-${i}.jpg`, i === 0 ? 'Cover' : i === 7 ? 'CTA' : 'Slide ' + i]), true))
    },

    writing: {
      tags: ['LinkedIn · B2B writing'],
      title: 'Writing library',
      lead: 'Post drafts on AI, enterprise data and leadership, written for founder and company accounts. They show the same voice I use for strategy documents.',
      body: block('Drafts', `<div class="writing-list">
          <div class="writing-item"><div><b>Enterprise data: how much should AI see?</b><span>Original post on AI access and enterprise data</span></div><a class="btn btn-outline" href="assets/docs/enterprise-data.pdf" target="_blank" rel="noopener">Read ↗</a></div>
          <div class="writing-item"><div><b>The human effort behind AI adoption</b><span>Leadership-focused post</span></div><a class="btn btn-outline" href="assets/docs/ai-adoption.pdf" target="_blank" rel="noopener">Read ↗</a></div>
          <div class="writing-item"><div><b>The U-curve of prompt writing</b><span>Prompt specificity vs. AI cost</span></div><a class="btn btn-outline" href="assets/docs/prompt-writing.pdf" target="_blank" rel="noopener">Read ↗</a></div>
          <div class="writing-item"><div><b>Microsoft / Xbox: a leadership perspective</b><span>Editorial draft</span></div><a class="btn btn-outline" href="assets/docs/xbox-draft.pdf" target="_blank" rel="noopener">Read ↗</a></div>
        </div>`) +
        block('Also built', list(['A CXO LinkedIn content strategy covering audience, executive positioning, formats and cadence.', 'A company LinkedIn strategy with distribution recommendations.', 'A 30-day guest-posting plan and a database of publishing platforms.']))
    }
  };

  const dlg = $('.case'), content = $('.case-content');
  const openCase = id => {
    const c = CASES[id]; if (!c) return;
    content.innerHTML = `
      <header class="case-hero">
        <div class="tags">${c.tags.map((t, i) => `<span class="tag ${i ? 'tag-sim' : ''}">${t}</span>`).join('')}</div>
        <h2 id="case-title">${c.title}</h2>
        <p>${c.lead}</p>
        ${c.notice ? `<p class="case-notice">⚑ ${c.notice}</p>` : ''}
      </header>
      ${c.kpis ? `<div class="case-kpis">${c.kpis.map(([b, s]) => `<div><b>${b}</b><span>${s}</span></div>`).join('')}</div>` : ''}
      <div class="case-body">${c.body}</div>`;
    dlg.showModal();
    $('.case-inner').scrollTop = 0;
    document.body.style.overflow = 'hidden';
  };
  dlg.addEventListener('close', () => document.body.style.overflow = '');
  $('.case-close').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  $$('[data-case]').forEach(card => {
    card.addEventListener('click', () => openCase(card.dataset.case));
    card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openCase(card.dataset.case); } });
  });
})();
