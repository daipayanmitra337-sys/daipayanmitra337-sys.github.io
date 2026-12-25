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
    if (!e.isIntersecting) return;
    $$('.nav-links a').forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id));
    // on narrow screens the link row scrolls sideways: keep the current section's link in view
    const act = $('.nav-links a.active');
    if (act && links.scrollWidth > links.clientWidth) links.scrollTo({ left: act.parentElement.offsetLeft - (links.clientWidth - act.offsetWidth) / 2, behavior: 'smooth' });
  }), { rootMargin: '-45% 0px -50% 0px' });
  sections.forEach(s => spy.observe(s));
  const edge = () => links.classList.toggle('at-end', links.scrollLeft + links.clientWidth >= links.scrollWidth - 2);
  links.addEventListener('scroll', edge, { passive: true });
  addEventListener('resize', edge);
  edge();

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
    $$('.projects .proj').forEach(card => card.classList.toggle('is-hidden', f !== 'all' && !card.dataset.cat.split(' ').includes(f)));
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
  $$('.strip').forEach(strip => {
    let down = false, sx = 0, sl = 0, moved = false;
    strip.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; down = true; moved = false; sx = e.clientX; sl = strip.scrollLeft; });
    addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - sx; if (Math.abs(dx) > 5) { moved = true; strip.classList.add('dragging'); } strip.scrollLeft = sl - dx; });
    addEventListener('pointerup', () => { down = false; strip.classList.remove('dragging'); });
    strip.addEventListener('click', e => { if (moved) { e.stopPropagation(); e.preventDefault(); } }, true);
  });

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

  /* full text of the Sphere documentary script: [scene, timecode, paragraphs] */
  const SPHERE = [
    ['Opening', '0:00 – 0:45', [
      'In the heart of Las Vegas, where spectacle is currency and innovation is tradition, stands a monument that has redefined both, and perhaps redefined financial risk as well. The Sphere. A 366-foot-tall, 516-foot-wide orb that dominates the desert skyline. The largest spherical structure on Earth. The most technologically advanced entertainment venue ever constructed. And potentially, one of the most expensive miscalculations in entertainment history.',
      'This is the story of ambition meeting reality. Of vision colliding with balance sheets. Of how the most expensive entertainment venue in Las Vegas history, costing $2.3 billion to build, has become a financial black hole, losing over half a billion dollars in its first year of operation.']],
    ['Chapter 1: The Promise', '0:45 – 2:15', [
      'When Madison Square Garden Company unveiled the Sphere project in February 2018, the promise was revolutionary. Executive Chairman and CEO James Dolan envisioned nothing less than a new entertainment medium: a venue that would transform how humanity experiences live performance.',
      'The specifications were staggering. Seventeen thousand six hundred seats. Twenty thousand total capacity. A 16K resolution wraparound interior LED screen, the highest resolution display on the planet. Speakers equipped with beamforming and wave field synthesis technologies, capable of delivering individualized audio experiences to different sections of the audience. Four-dimensional physical effects that would make seats vibrate in sync with the performance.',
      'The exterior, dubbed the Exosphere, would feature 580,000 square feet of LED displays, making it the world\'s largest screen. One point two million LED pucks, spaced eight inches apart. Each puck containing 48 individual LED diodes, each capable of displaying 256 million different colors.',
      'The original budget? One point two billion dollars. A substantial investment, certainly, but one that promised to revolutionize entertainment and generate returns through multiple revenue streams: ticket sales, sponsorships, advertising, and eventually, franchise locations worldwide.',
      'But as construction commenced, those numbers began to shift. And they would continue shifting, relentlessly upward, for the next five years.']],
    ['Chapter 2: Cost Explosion', '2:15 – 3:45', [
      'By February 2020, before a single LED was installed, the estimated cost had already climbed to $1.66 billion, a 38% increase attributed to design enhancements and guest experience improvements. Then came March 2020, and the COVID-19 pandemic brought construction to a complete halt.',
      'When work resumed, the global landscape had fundamentally changed. The 2021–2023 supply chain crisis sent material costs soaring. The inflation surge of 2021–2022 drove labor expenses through the roof. The project\'s complexity, the fact that nothing like this had ever been attempted before, meant constant problem-solving, constant adjustments, constant additional costs.',
      'By May 2023, with opening day approaching, the company announced the final figure to the Securities and Exchange Commission: $2.3 billion. Nearly double the original estimate. More than the $1.9 billion Allegiant Stadium. The most expensive entertainment venue in Las Vegas Valley history.',
      'SEC filings cited the "overall complexity of the project" for the increase. By May 9, 2023, actual construction costs paid totaled approximately $2.08 billion, net of $65 million received from The Venetian Resort.',
      'The financial architecture supporting this massive investment was equally complex. Sphere Entertainment Company had been spun off from Madison Square Garden Entertainment, creating a separate financial entity. The company sold its 66.9% stake in Tao Group Hospitality for $550 million to enhance flexibility and reduce debt. As of September 30, 2023, the company maintained $230 million in cash reserves and a $65 million delayed draw term loan facility.']],
    ['Chapter 3: The Opening Act', '3:45 – 5:15', [
      'September 29, 2023. The Sphere opened with U2 performing their album "Achtung Baby" in a residency that would become the stuff of legend. Every single show sold out. Critics raved. Social media exploded with footage of the mind-bending visuals. The world was watching.',
      'The numbers from that first quarter told a deceptively simple story. Sphere Entertainment Company reported $118 million in revenues, $7.8 million from Sphere itself in just those first few days. Of that, $4.1 million came from event-related revenue, primarily the two U2 concerts, and $2.6 million from sponsorship, signage, and advertising on the Exosphere.',
      'But beneath those top-line numbers lurked a more troubling reality. The Sphere segment posted an operating loss of $98.4 million in that first quarter. Company officials attributed it to "higher depreciation and amortization, direct operating expenses, and selling, general and administrative costs." Direct operating expenses included $2.1 million just for The Sphere Experience and advertising for Darren Aronofsky\'s film "Postcard From Earth."',
      'The margins on The Sphere Experience were supposed to be the secret weapon. As Dolan explained to investors:',
      '“The margin on it is really, really high because you\'ve already invested in the building. You\'ve already invested in the content, the creation of the content. The actual cost of running the Experience is very, very low.”',
      'Yet the losses continued to mount.']],
    ['Chapter 4: The Reality Check', '5:15 – 7:00', [
      'By the quarter ending December 31, 2023, the Sphere\'s first full quarter of operation, the financial picture had clarified, and it was sobering. The venue generated $167.8 million in revenue. Nearly half of that, $92.9 million, came from 191 performances of The Sphere Experience, including tours and viewings of "Postcard From Earth." Concerts accounted for $55.2 million. Advertising on the Exosphere and suite license fees totaled $17.5 million.',
      'Against those revenues stood an operating loss of $193.9 million.',
      'To put that in perspective: for every dollar the Sphere earned, it lost more than a dollar.',
      'The total included a significant non-cash impairment charge of $116.5 million related to the company\'s decision to abandon plans for a London Sphere. Five years of planning, terminated. The writedown necessary.',
      'But even without that one-time charge, the operational losses were staggering. MSG Networks, the company\'s regional sports network business, generated $146.4 million in revenue that quarter, declining 12.5% from the prior year, but still managed to provide $37.3 million of the company\'s total $51.4 million in adjusted operating income. The Sphere, despite all its revolutionary technology and sold-out shows, was a money furnace.']],
    ['Chapter 5: The Pattern Emerges', '7:00 – 8:30', [
      'As fiscal 2024 progressed, the pattern became undeniable. Quarter after quarter, the Sphere dazzled audiences while devastating balance sheets.',
      'In the fourth quarter of fiscal 2024, covering April through June, the venue generated $151.2 million in revenue across 208 performances of The Sphere Experience. Dead & Company performed their residency. The Eagles began their 28-show run. UFC 306 became the highest-grossing event in the Sphere\'s first year.',
      'The operating loss? $104.5 million. An increase of $9.3 million compared to the prior year quarter.',
      'Selling, general and administrative expenses alone hit $102.1 million, a 13% increase driven by higher employee compensation, benefits, and professional fees. Critics pointed to this figure as evidence of poor management, of a bloated cost structure that the revenue model simply couldn\'t support.',
      'When the full fiscal year 2024 numbers emerged in November, they told the complete story: The Sphere had posted operating losses exceeding $507 million in its first year of operation.',
      'CEO Jim Dolan, facing increasingly skeptical investors and analysts, compared the first year to making "the first pancake."',
      '“It\'s the first time we\'ve done it, and we\'ve learned, and we\'re getting better at it. I wish that the day we lit it up, that we knew exactly how to run it, exactly how to sell it, and exactly how to program it. But that\'s just not the case.”']],
    ['Chapter 6: The Path Forward', '8:30 – 10:00', [
      'The company\'s strategy for recovery hinges on several key elements. First, maximizing utilization. Dolan envisions running two Sphere Experience shows plus a concert all in the same day.',
      '“If we can keep pursuing this side by side… that\'s pretty good use of the capital. It\'s going to generate a lot of revenue and I\'d probably do that all day long until the cows come home.”',
      'Second, expanding the franchise model. In late 2024, Sphere Entertainment and the Department of Culture and Tourism in Abu Dhabi announced plans for a second Sphere in the United Arab Emirates capital, fully financed by a local partner. Dolan has stated the company is also "working on the architecture for a smaller sphere" in the 5,000-seat range, compared to the 17,600-seat Las Vegas venue, deployable to more markets.',
      'Third, optimizing the advertising revenue stream. The Exosphere was projected to generate over $100 million annually in advertising revenue. The reality in fiscal 2024 fourth quarter? Just $15 million, 40% below projections.',
      'Financial analyst Steve Budin offered a measured perspective: "The entertainment business is very risky, but for them to recover their investment in three to five years would not surprise me at all." Yet with losses exceeding half a billion dollars in year one against a $2.3 billion construction cost, the mathematics of recovery remain daunting.',
      'By late 2024, as the company reported its fiscal first quarter results, Sphere Entertainment generated $227.9 million in revenue, nearly double the prior year quarter. The Sphere segment alone posted operating losses of $125.1 million, while the entire company carried $534 million in debt related to the Las Vegas venue.',
      'The Eagles continued their residency. V-U2, a concert film documenting U2\'s historic run, joined the roster. Millions of visitors had now experienced the venue. Reviews remained ecstatic. The Sphere had undeniably become a landmark, an icon, a must-see destination.',
      'But it remained, fundamentally, a $2.3 billion question mark. A testament to human ambition and technological achievement. And a stark reminder that in the entertainment business, even the most spectacular vision must ultimately answer to the balance sheet.',
      'The journey, as Jim Dolan said, is just beginning. Whether that journey leads to profitability or becomes a cautionary tale about the limits of spectacle remains to be seen.',
      'This has been the story of the Sphere. The future is watching.']]
  ];

  const CASES = {
    realme: {
      tags: ['Performance marketing · Google Ads Search', 'Simulated · No real spend'],
      title: 'realme Buds Air8: a non-brand Search campaign',
      lead: 'I planned and built a Google Search campaign in a Google Ads account, explaining every setting, and judged each decision against break-even economics instead of clicks.',
      notice: 'Simulated campaign built 5–9 Dec 2026. It was not published and no money was spent. Margin, fulfilment cost and conversion rate are my assumptions.',
      kpis: [['₹612.50', 'Profit per order = break-even CPA'], ['₹12.25', 'Break-even CPC at 2% CVR'], ['5.88×', 'Break-even ROAS'], ['₹9,000/day', 'Budget = 14.7× break-even CPA']],
      body: block('Market research', '<p>Buds Air8 launched at ₹3,599 in India’s most crowded audio price band (₹3,000–5,000), where shoppers search by price, for example “best earbuds under 4000”.</p>') +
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
      tags: ['SEO · Competitor research · LinkedIn', 'Real internship work'],
      title: 'Linksoft: an organic distribution system',
      lead: 'At Linksoft Technologies I ran on-page and off-page SEO for a Webflow site and built a repeatable system for publishing and syndicating content, then tracked the results in GA4.',
      kpis: [['88 → 97', 'On-page SEO score'], ['1.3K → 3.9K', 'Backlinks'], ['10 → 13', 'Domain authority'], ['+4,008', 'LinkedIn followers in 6 months']],
      body: block('What I did', list([
          'Keyword mapping, metadata updates, canonical tags and schema markup on the company’s Webflow site.',
          'Researched and scored <b>42+ publishing and syndication platforms</b> by platform fit, backlink value, cost and editorial process.',
          'Wrote a <b>canonical-first syndication workflow</b>, so republished content never competes with the original.',
          'Set up GA4 and UTM referral tracking so each distribution channel could be credited.',
          'Built a <b>30-day LinkedIn content calendar</b> for the company and founder profiles from competitor and audience research.'
        ])) +
        block('Proof', g([
          ['assets/work/proof-seo-before.jpg', 'Ubersuggest at the start'],
          ['assets/work/compare-after.jpg', 'Ubersuggest later on'],
          ['assets/work/proof-li-apr.jpg', 'LinkedIn followers, April 2026'],
          ['assets/work/proof-li-6mo.jpg', 'LinkedIn followers, Apr–Sep 2026']
        ])) +
        block('Writing for the brand', '<p>Several LinkedIn posts and the 8-slide carousel in the Creatives section were made for this account. You can read them in the writing library.</p>')
    },

    competitors: {
      tags: ['Market research · B2B positioning', 'Internship · Linksoft Technologies'],
      title: 'Linksoft: mapping 20+ competitors',
      lead: 'Linksoft sells technical leadership, system modernization, Workato integration and an AI hiring product (Lemonvolt). I mapped who it really competes with in each of those lines, then turned the map into gaps the brand could own.',
      kpis: [['20+', 'Competitors mapped'], ['8', 'Service lines compared'], ['3', 'Market gaps found'], ['5', 'Rivals flagged to watch']],
      body: block('What I found', list([
          '<b>The two biggest threats:</b> Tonic3, which matches Linksoft almost service for service at a larger scale, and Workday Paradox, which now has Workday’s global sales reach behind it.',
          '<b>Language that has stopped standing out:</b> “fractional leadership” and “AI transformation” now appear across most competitors, so they no longer set Linksoft apart.',
          '<b>Where hiring tech is heading:</b> Paradox, Humanly and HireVue are all moving towards voice and chat screening, the space Lemonvolt’s three agents already cover.'
        ])) +
        block('Three gaps Linksoft could own', list([
          '<b>Vendor-neutral integration advice:</b> rivals support several platforms, so a Workato-only partner can reframe as “we pick the right platform for you”.',
          '<b>Mid-market AI hiring:</b> enterprise platforms charge $15K–250K+ a year, which leaves smaller companies under-served.',
          '<b>One partner for three needs:</b> none of the 20 rivals offers leadership, automation and an AI hiring product together.'
        ])) +
        block('How it was used', '<p>The positioning gaps and the “stop saying this” list fed the LinkedIn content pillars for the company and founder accounts. Headcounts and client lists from third-party data are marked for manual verification in the sheet.</p>')
    },

    offpage: {
      tags: ['Off-page SEO · Content distribution', 'Internship · Linksoft Technologies'],
      title: 'Linksoft: an off-page SEO programme',
      lead: 'To grow Linksoft’s authority and referral traffic, I researched where its content could be published, then built a 30-day plan to get it there without hurting the original pages.',
      notice: 'This is the research and the plan. The 30-day figures are targets set for the programme, not results.',
      kpis: [['42', 'Platforms vetted'], ['12', 'Top-priority targets'], ['30', 'Editor pitches planned'], ['5', 'Original articles planned']],
      body: block('The research', list([
          'Vetted <b>42 publishing platforms</b> across tech media, HR publications, syndication sites, journalist-query services and directories.',
          'Scored each one on authority, traffic, link policy, cost, difficulty and turnaround, with a suggested article angle for each.',
          'Ranked them into priorities: the 12 best-fit targets in weeks 1–2, the rest later.'
        ])) +
        block('The plan', list([
          'A day-by-day <b>30-day calendar</b>, from tracking set-up and profiles to pitches, follow-ups and a final report.',
          '<b>Canonical-first syndication:</b> the blog is republished only where the original can be marked as the source, so copies never compete with it.',
          '<b>Link hygiene:</b> varied anchor text and links to deep pages, not just the homepage.',
          'A <b>UTM convention</b> and a weekly KPI tracker, so every placement can be credited in GA4.'
        ])) +
        block('Targets set', '<p>30 pitches, 8–10 live placements, 12–15 new referring domains and 300+ referral sessions in 30 days. The plan expects domain authority to move slowly (+1 to 3 in the first month), so it judges month one on acceptance rate and referring domains.</p>')
    },

    marshall: {
      tags: ['Go-to-market · Media plan · Market research', 'Mock campaign · 30 days'],
      title: 'Marshall Motif II: “The Soundstage is yours.”',
      lead: 'A go-to-market and media plan to relaunch the Marshall Motif II A.N.C. in India. One budget, one price and one set of numbers that tie every channel from impressions to ROAS.',
      notice: 'A mock campaign for practice. All figures are hypothetical planning assumptions, nothing was run, and it is not affiliated with Marshall.',
      kpis: [['₹1.5 Cr', 'Budget, 30 days'], ['₹17,999', 'Realised price (MRP ₹19,999)'], ['3,500', 'Planned units'], ['4.2×', 'Planned blended ROAS (floor 4.0×)'], ['₹4,286', 'Blended cost per order']],
      body: block('The brief', '<p>Position the Motif II A.N.C. as the premium “Rock &amp; Roll” alternative in India, at a realised price of ₹17,999, and sell 3,500 units in 30 days for ₹6.30 Cr revenue.</p>') +
        block('How I built it', list([
          '<b>Market research:</b> verified the product and price against Indian listings, mapped where Marshall wins against AirPods, Sony, Nothing and Sennheiser, and found the gap is emotional, not technical.',
          '<b>Audience:</b> three personas (Aria, Leo and Vikram) for urban creatives and techies aged 24–40, each with their own share of the 3,500 units.',
          '<b>Channels:</b> every channel has one job and one row in the P&amp;L: Google Search, Shopping &amp; PMax, Meta prospecting and retargeting, YouTube, marketplaces, creators, email and WhatsApp.',
          '<b>Creative:</b> a brand voice (Jax Miller), a 30-day calendar in three phases, a teaser-challenge-countdown social plan, three pre-launch emails and one shoot cut thirty ways.',
          '<b>Numbers that multiply out:</b> impressions, CPM, CTR, clicks, CPC, conversion rate, orders, CPA and ROAS for every channel, adding up to 3,500 orders and ₹1.5 Cr.',
          '<b>Risk:</b> a floor of 4.0× (3,334 units), scenarios down to −10%, six risks with triggers and owners, and a ₹6L reserve released only at the Day 17 checkpoint.'
        ])) +
        block('From the deck', g([
          ['assets/work/marshall/s02.jpg', 'Four numbers run everything'],
          ['assets/work/marshall/s03.jpg', 'Executive summary'],
          ['assets/work/marshall/s08.jpg', 'The gap is emotional, not technical'],
          ['assets/work/marshall/s11.jpg', 'Three personas'],
          ['assets/work/marshall/s13.jpg', 'Targeting map'],
          ['assets/work/marshall/s14.jpg', 'Every channel has one job'],
          ['assets/work/marshall/s17.jpg', '30-day calendar'],
          ['assets/work/marshall/s19.jpg', 'Keyword research'],
          ['assets/work/marshall/s20.jpg', 'Search, Shopping and PMax plan'],
          ['assets/work/marshall/s26.jpg', 'Meta prospecting and retargeting'],
          ['assets/work/marshall/s27.jpg', 'Email plan'],
          ['assets/work/marshall/s36.jpg', 'Budget allocation'],
          ['assets/work/marshall/s37.jpg', 'Channel P&L'],
          ['assets/work/marshall/s39.jpg', 'Unit economics and scenarios'],
          ['assets/work/marshall/s41.jpg', 'Six risks, six triggers']
        ])) +
        block('Full deck', `<p>One 60-page PDF: the 42-slide plan, with the Google Search case study placed right after the SEM strategy slides (pages 23–40).</p><div class="case-actions"><a class="btn btn-ink" href="assets/docs/marshall-motif-ii-campaign.pdf" target="_blank" rel="noopener">Open the full campaign (PDF) ↗</a></div>`) +
        block('Mockup campaign: Google Search', `<div class="case-sub">
          <p>I then took the plan into a real Google Ads account and built its three Search lines step by step: <b>Brand</b>, <b>Competitor &amp; Alternative</b> and <b>Category</b>. All three were published and paused straight away, so no money was spent and there are no performance results.</p>
          <div class="case-facts">
            <div><b>₹6,101</b><small>Break-even CPA (40% margin assumed)</small></div>
            <div><b>2.95×</b><small>Break-even ROAS</small></div>
            <div><b>62</b><small>Keywords across 7 ad groups</small></div>
            <div><b>3</b><small>Search campaigns built (all paused)</small></div>
          </div></div>` +
          list([
            '<b>Unit economics first:</b> removed GST, worked out profit per sale and the break-even CPA and ROAS, then checked the deck’s Search targets against them.',
            '<b>Tested the deck:</b> Keyword Planner showed brand searches of about 6,650 a month, not the 25,000 the deck implied, and the competitor budget was about three times Google’s recommendation.',
            '<b>Account build:</b> a shared conversion action, campaign settings, keywords and match types, negative keyword lists, responsive search ads, sitelinks, callouts and a structured snippet.',
            '<b>Category campaign:</b> three ad groups, one intent each (“best” comparison shoppers, the under-₹20k price band, feature searches), with 27 keywords picked from a 1,899-idea Keyword Planner export. The biggest head terms were left out on purpose because they attract cheap-buyer traffic.',
            '<b>Trademark call:</b> rival brand names used as keywords only, never in ad text, after checking Google’s trademark policy.',
            '<b>Quality check:</b> reviewed every campaign from screenshots, logged what the setup wizard got wrong, fixed each issue and re-checked the fixes from a second set of screenshots.'
          ]) +
          g([
            ['assets/work/marshall/gs01.jpg', 'Cover'],
            ['assets/work/marshall/gs02.jpg', 'Summary'],
            ['assets/work/marshall/gs03.jpg', 'Unit economics and the deck’s targets'],
            ['assets/work/marshall/gs04.jpg', 'Conversion action'],
            ['assets/work/marshall/gs05.jpg', 'Campaign 1: Brand'],
            ['assets/work/marshall/gs06.jpg', 'Brand: keywords and negatives'],
            ['assets/work/marshall/gs07.jpg', 'Brand: assets'],
            ['assets/work/marshall/gs08.jpg', 'Campaign 2: Competitor & Alternative'],
            ['assets/work/marshall/gs09.jpg', 'Competitor: keywords'],
            ['assets/work/marshall/gs10.jpg', 'Campaign 3: Category'],
            ['assets/work/marshall/gs11.jpg', 'Category: keywords'],
            ['assets/work/marshall/gs12.jpg', 'Category: ads and assets'],
            ['assets/work/marshall/gs13.jpg', 'Ad copy and the trademark decision'],
            ['assets/work/marshall/gs14.jpg', 'Competitor: assets'],
            ['assets/work/marshall/gs15.jpg', 'Negative keywords: Competitor'],
            ['assets/work/marshall/gs16.jpg', 'Budget, forecasts and what I’d watch'],
            ['assets/work/marshall/gs17.jpg', 'Quality-check log'],
            ['assets/work/marshall/gs18.jpg', 'Limits and next steps']
          ]).replace('case-gallery', 'case-gallery doc') +
          `<div class="case-actions"><a class="btn btn-ink" href="assets/docs/marshall-motif-ii-campaign.pdf#page=23" target="_blank" rel="noopener">Jump to the Search case study (PDF, page 23) ↗</a></div>`)
    },

    jaypore: {
      tags: ['Market research · D2C · Performance plan', 'Coursework · Spinnaker Analytics'],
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
      tags: ['Market research · Full-funnel performance', 'Capstone · Boston Institute of Analytics'],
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
    },
    sphere: {
      tags: ['YouTube · Documentary script', 'Written by Daipayan Mitra'],
      title: 'The Las Vegas Sphere: a $2.3 billion gamble',
      lead: 'A 10-minute YouTube documentary on how the most expensive entertainment venue in Las Vegas history became a financial black hole, told in six timed chapters and built on SEC filings and earnings calls.',
      kpis: [['10 min', 'Runtime'], ['1,350', 'Words'], ['6', 'Timed chapters'], ['$2.3B', 'The number the story turns on']],
      body: `<div class="script-read">${SPHERE.map(([scene, time, paras]) =>
        `<div class="scene"><span>${scene}</span><i>${time}</i></div>${paras.map(p => p.startsWith('“') ? `<blockquote>${p}</blockquote>` : `<p>${p}</p>`).join('')}`).join('')}</div>` +
        `<div class="case-actions" style="justify-content:center"><a class="btn btn-outline" href="https://docs.google.com/document/d/1cJB_GYcqfgRXcBWpNRCDVOB8b_f5Gmv2/edit" target="_blank" rel="noopener">Open in Google Docs ↗</a></div>`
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

  /* ---------- focus cards jump to the work grid, pre-filtered ---------- */
  $$('[data-jump]').forEach(a => a.addEventListener('click', () => {
    const chip = $(`.chip[data-filter="${a.dataset.jump}"]`);
    if (chip) chip.click();
  }));

  /* ---------- ad film: load the player only when asked ---------- */
  $$('[data-film]').forEach(btn => btn.addEventListener('click', () => {
    const f = document.createElement('iframe');
    f.src = btn.dataset.film;
    f.title = 'Cold Coffee ad film';
    f.allow = 'autoplay; fullscreen';
    f.allowFullscreen = true;
    btn.replaceWith(f);
  }));

  /* ---------- certificates: floating preview that follows the cursor ---------- */
  const prev = $('.cred-preview');
  if (prev && matchMedia('(hover: hover) and (pointer: fine)').matches && innerWidth > 860) {
    const pimg = $('img', prev);
    let x = 0, y = 0, cx = 0, cy = 0, raf = 0;
    const loop = () => {
      cx += (x - cx) * 0.18; cy += (y - cy) * 0.18;
      prev.style.left = cx + 'px'; prev.style.top = cy + 'px';
      raf = (Math.abs(x - cx) > 0.3 || Math.abs(y - cy) > 0.3) ? requestAnimationFrame(loop) : 0;
    };
    const move = e => {
      // keep the card inside the viewport, offset to the right of the pointer
      const w = prev.offsetWidth || 340, h = prev.offsetHeight || 260;
      x = Math.min(e.clientX + w / 2 + 30, innerWidth - w / 2 - 16);
      y = Math.max(h / 2 + 16, Math.min(e.clientY, innerHeight - h / 2 - 16));
      if (!raf) raf = requestAnimationFrame(loop);
    };
    $$('.cred').forEach(row => {
      row.addEventListener('mouseenter', e => {
        pimg.src = row.dataset.preview;
        prev.classList.toggle('port', row.dataset.shape === 'port');
        move(e); cx = x; cy = y; prev.style.left = cx + 'px'; prev.style.top = cy + 'px';
        prev.classList.add('on');
      });
      row.addEventListener('mousemove', move);
      row.addEventListener('mouseleave', () => prev.classList.remove('on'));
    });
  }

  /* ---------- About: photo carousel (centre in colour, sides in grey) ---------- */
  const people = $$('.person');
  if (people.length) {
    let cur = 1;
    const place = () => {
      const n = people.length, w = innerWidth < 640 ? 0.9 : 1.04;
      people.forEach((p, i) => {
        let d = i - cur;
        if (d > n / 2) d -= n;
        if (d < -n / 2) d += n;
        const ad = Math.abs(d);
        p.style.setProperty('--x', `${d * w * p.offsetWidth}px`);
        p.style.setProperty('--s', ad === 0 ? 1 : 0.86);
        p.style.setProperty('--o', ad > 2 ? 0 : ad === 2 ? 0.55 : 1);
        p.style.setProperty('--z', 10 - ad);
        p.classList.toggle('is-on', ad === 0);
        p.setAttribute('aria-hidden', ad !== 0);
      });
    };
    const go = dir => { cur = (cur + dir + people.length) % people.length; place(); };
    $$('.people-nav .round').forEach(b => b.addEventListener('click', () => go(+b.dataset.dir)));
    people.forEach((p, i) => p.addEventListener('click', () => { if (i !== cur) { cur = i; place(); } }));
    addEventListener('resize', place);
    place();
  }
})();
