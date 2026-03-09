(() => {
  'use strict';

  let DATA = window.MONTY_DATA || {};
  let AREA_PROFILES = DATA.areas || {};
  const DATA_SERVICE = window.MONTYPICK_DATA_SERVICE || null;
  const AREA_LOCATOR_POINTS = DATA_SERVICE && DATA_SERVICE.areaLocatorPoints
    ? DATA_SERVICE.areaLocatorPoints
    : {};

  const LOCATOR_LABEL_LAYOUT = {
    'west-montgomery': { dx: -94, dy: -34, align: 'left' },
    downtown: { dx: -56, dy: -60, align: 'left' },
    midtown: { dx: 38, dy: -46, align: 'right' },
    eastchase: { dx: 42, dy: -14, align: 'right' },
    cloverdale: { dx: -96, dy: 18, align: 'left' },
    'garden-district': { dx: 44, dy: 28, align: 'right' }
  };

  const EVIDENCE_SOURCE_MAP = {
    poiCount: ['Most Visited Locations'],
    totalVisits: ['Most Visited Locations'],
    openViolationCount: ['Received 311 Service Requests'],
    averageFoodScore: ['Food Scores'],
    parksCount: ['Park and Trail']
  };

  const BUSINESS_TYPES = [
    {
      key: 'cafe',
      name: 'Cafe / Bakery',
      summary: 'Best in places with steady daily visits and a strong neighborhood routine.',
      help: 'Choose this if you expect repeat local customers, morning traffic, and visible footfall to matter most.'
    },
    {
      key: 'salon',
      name: 'Salon / Beauty',
      summary: 'Works best where local demand feels steady and day-to-day operations look manageable.',
      help: 'Choose this if you need dependable repeat visits and a place that feels easy to operate in.'
    },
    {
      key: 'retail',
      name: 'Retail',
      summary: 'Needs visible movement, destination pull, and enough local momentum to support shopping trips.',
      help: 'Choose this if passing traffic, nearby destinations, and commercial energy are central to your plan.'
    },
    {
      key: 'restaurant',
      name: 'Restaurant',
      summary: 'Fits areas with activity, good food-quality signals, and a strong customer draw.',
      help: 'Choose this if dining demand, area activity, and food-related quality signals should carry more weight.'
    },
    {
      key: 'services',
      name: 'Professional Services',
      summary: 'Works best where the area feels reliable, practical, and easier to operate in.',
      help: 'Choose this if stability, ease of operation, and a professional environment matter more than raw footfall.'
    },
    {
      key: 'wellness',
      name: 'Wellness / Fitness',
      summary: 'Needs repeat local demand, neighborhood quality, and a balanced business environment.',
      help: 'Choose this if return visits, neighborhood quality, and overall fit matter most.'
    },
    {
      key: 'daycare',
      name: 'Daycare / Kids',
      summary: 'Puts the most weight on safety confidence and a lower-friction local environment.',
      help: 'Choose this if you want the app to put extra weight on safety and ease of operation.'
    },
    {
      key: 'pet',
      name: 'Pet Care / Grooming',
      summary: 'Needs repeat neighborhood demand, practical access, and a workable operating context.',
      help: 'Choose this if convenience, repeat visits, and everyday neighborhood use are central to the idea.'
    }
  ];

  const METRIC_META = {
    businessActivity: {
      title: 'Business activity',
      description: 'Does the area already attract enough everyday demand to support a new launch?'
    },
    developmentGrowth: {
      title: 'Local growth',
      description: 'Does the surrounding area show enough momentum and upkeep to support growth after launch?'
    },
    safetyIndex: {
      title: 'Local conditions',
      description: 'Does the area look stable enough for customers, staff, and day-to-day operations?'
    },
    regulatoryFriction: {
      title: 'Ease of operating',
      description: 'How likely is the area to create opening or operating headaches?'
    },
    commercialFit: {
      title: 'Business fit',
      description: 'How naturally does this area fit the business model you selected?'
    }
  };

  const WEIGHTS_BY_BUSINESS = {
    cafe: { businessActivity: 0.31, developmentGrowth: 0.18, safetyIndex: 0.11, regulatoryFriction: 0.10, commercialFit: 0.30 },
    salon: { businessActivity: 0.16, developmentGrowth: 0.14, safetyIndex: 0.18, regulatoryFriction: 0.26, commercialFit: 0.26 },
    retail: { businessActivity: 0.29, developmentGrowth: 0.21, safetyIndex: 0.10, regulatoryFriction: 0.10, commercialFit: 0.30 },
    restaurant: { businessActivity: 0.30, developmentGrowth: 0.16, safetyIndex: 0.14, regulatoryFriction: 0.10, commercialFit: 0.30 },
    services: { businessActivity: 0.14, developmentGrowth: 0.14, safetyIndex: 0.18, regulatoryFriction: 0.28, commercialFit: 0.26 },
    wellness: { businessActivity: 0.18, developmentGrowth: 0.17, safetyIndex: 0.21, regulatoryFriction: 0.16, commercialFit: 0.28 },
    daycare: { businessActivity: 0.08, developmentGrowth: 0.12, safetyIndex: 0.35, regulatoryFriction: 0.23, commercialFit: 0.22 },
    pet: { businessActivity: 0.15, developmentGrowth: 0.15, safetyIndex: 0.18, regulatoryFriction: 0.22, commercialFit: 0.30 }
  };

  const BENCHMARK_MODE_LABELS = {
    manual: 'Second area you picked',
    average: 'City average',
    best: 'Strongest area'
  };

  const BENCHMARK_MODE_META = {
    manual: {
      buttonLabel: 'Pick a second area',
      title: 'Pick a second area',
      description: 'Use this when you already have two Montgomery areas in mind. Benefit: you get the clearest side-by-side comparison.'
    },
    average: {
      buttonLabel: 'Use city average',
      title: 'Use the city average',
      description: 'Use this when you want a quick baseline. Benefit: it shows whether your area looks stronger or weaker than a typical city pattern.'
    },
    best: {
      buttonLabel: 'Use strongest area',
      title: 'Use the strongest current area',
      description: 'Use this when you want to stress-test your choice. Benefit: it shows whether another Montgomery area currently looks stronger for your business type.'
    }
  };

  const EVIDENCE_ITEMS = [
    { key: 'poiCount', label: 'Busy places nearby', higherIsBetter: true },
    { key: 'totalVisits', label: 'Estimated visit volume', higherIsBetter: true },
    { key: 'openViolationCount', label: 'Local service-request pressure', higherIsBetter: false },
    { key: 'averageFoodScore', label: 'Food quality score', higherIsBetter: true },
    { key: 'parksCount', label: 'Parks and trail access', higherIsBetter: true }
  ];

  const state = {
    currentStep: 1,
    businessKey: null,
    businessMeta: null,
    selectionMode: 'candidate',
    benchmarkMode: 'manual',
    candidateKey: null,
    manualBenchmarkKey: null,
    reverseComparisonActive: false,
    comparison: null,
    hasCompletedComparison: false,
    dataMode: 'loading',
    dataLastUpdated: DATA.referenceDate || null,
    dataCachedAt: null,
    cityLimit: null
  };

  function byId(id) {
    return document.getElementById(id);
  }

  function queryAll(selector) {
    return Array.from(document.querySelectorAll(selector));
  }

  function setText(id, value) {
    const node = byId(id);
    if (node) {
      node.textContent = value;
    }
  }

  function setData(nextData) {
    DATA = nextData || {};
    AREA_PROFILES = DATA.areas || {};
    state.dataLastUpdated = DATA.referenceDate || null;
  }

  function scrollWizardToTop() {
    const anchor = document.querySelector('.progress-strip');
    const top = anchor
      ? Math.max(0, anchor.getBoundingClientRect().top + window.scrollY - 18)
      : 0;
    window.scrollTo({ top, behavior: 'smooth' });
  }

  function escapeHtml(value) {
    return String(value || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatNumber(value) {
    if (value === null || value === undefined || value === '') {
      return '--';
    }
    return Number(value).toLocaleString('en-US');
  }

  function formatUsDate(value) {
    if (!value) {
      return null;
    }

    const normalized = /^\d{4}-\d{2}-\d{2}$/.test(String(value))
      ? `${value}T00:00:00`
      : value;
    const date = new Date(normalized);

    if (Number.isNaN(date.getTime())) {
      return String(value);
    }

    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    }).format(date);
  }

  function displayLastUpdatedDate() {
    if (state.dataMode === 'live') {
      return state.dataLastUpdated
        ? `Source dataset updated: ${formatUsDate(state.dataLastUpdated)}`
        : 'Source update date unavailable';
    }

    if (state.dataMode === 'snapshot') {
      const snapshotValue = DATA.referenceDate || state.dataLastUpdated || null;
      return snapshotValue
        ? `Snapshot date: ${formatUsDate(snapshotValue)}`
        : 'Snapshot date unavailable';
    }

    return '';
  }

  function dataStatusDetailText() {
    if (state.dataMode === 'loading') {
      return '';
    }
    return displayLastUpdatedDate();
  }

  function compactNumber(value) {
    if (value === null || value === undefined || value === '') {
      return '--';
    }
    return new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(Number(value));
  }

  function formatSigned(value) {
    if (value > 0) {
      return '+' + value;
    }
    return String(value);
  }

  function gapMeaning(gap) {
    if (gap === 0) { return 'The rounded scores are tied, so this comparison is a true close call and an on-site check matters a lot.'; }
    if (gap >= 25) { return `A ${gap}-point separation on a 0 to 100 fit score is a wide lead.`; }
    if (gap >= 15) { return `A ${gap}-point separation on a 0 to 100 fit score is a clear lead.`; }
    if (gap >= 8) { return `A ${gap}-point separation suggests one area has a noticeable edge.`; }
    return `A ${gap}-point separation is close, so an in-person check matters a lot.`;
  }

  function scoreLabel(score) {
    if (score >= 80) { return 'Strong fit to launch'; }
    if (score >= 65) { return 'Good potential'; }
    if (score >= 50) { return 'Mixed case'; }
    return 'Higher-risk choice';
  }

  function scoreNote(score, profile) {
    const weakMetric = profile ? METRIC_META[weakestMetricKey(profile)].title.toLowerCase() : 'the weaker signals';

    if (score >= 80) { return `${score}/100 = strong opening case for this business type in this comparison. Still validate ${weakMetric} on site.`; }
    if (score >= 65) { return `${score}/100 = good starting case for this business type, but still worth validating ${weakMetric} on site.`; }
    if (score >= 50) { return `${score}/100 = a mixed opening case for this business type. ${weakMetric} may decide whether the site feels workable.`; }
    return `${score}/100 = weak opening case for this business type in this comparison. Only move forward if the exact site offsets ${weakMetric}.`;
  }

  function getAreaKeys() {
    return Object.keys(AREA_PROFILES);
  }

  function getAreaProfile(key) {
    return AREA_PROFILES[key] || null;
  }

  function getAreaEntries() {
    return getAreaKeys().map((key) => ({ key, profile: AREA_PROFILES[key] }));
  }

  function cloneProfile(profile) {
    return JSON.parse(JSON.stringify(profile));
  }

  function benchmarkDisplayName() {
    if (state.benchmarkMode === 'manual') {
      const profile = state.manualBenchmarkKey ? getAreaProfile(state.manualBenchmarkKey) : null;
      return profile ? profile.name : 'Other area';
    }
    return BENCHMARK_MODE_LABELS[state.benchmarkMode];
  }

  function benchmarkModeMeta(mode) {
    return BENCHMARK_MODE_META[mode] || BENCHMARK_MODE_META.manual;
  }

  function canReverseComparison() {
    return state.benchmarkMode === 'manual'
      && Boolean(state.candidateKey)
      && Boolean(state.manualBenchmarkKey)
      && state.candidateKey !== state.manualBenchmarkKey;
  }

  function clearComputedComparison() {
    state.comparison = null;
    state.hasCompletedComparison = false;
  }

  function clearReverseComparison() {
    state.reverseComparisonActive = false;
  }

  function swapSelectedAreas() {
    if (!canReverseComparison()) {
      return false;
    }

    const currentCandidate = state.candidateKey;
    state.candidateKey = state.manualBenchmarkKey;
    state.manualBenchmarkKey = currentCandidate;
    state.reverseComparisonActive = !state.reverseComparisonActive;
    state.comparison = null;
    return true;
  }

  function topDriverKeys(limit) {
    if (!state.businessMeta) {
      return [];
    }
    const count = typeof limit === 'number' ? limit : 2;
    return Object.keys(WEIGHTS_BY_BUSINESS[state.businessMeta.key])
      .sort((a, b) => WEIGHTS_BY_BUSINESS[state.businessMeta.key][b] - WEIGHTS_BY_BUSINESS[state.businessMeta.key][a])
      .slice(0, count);
  }

  function topDriverNames(limit) {
    return topDriverKeys(limit).map((metricKey) => METRIC_META[metricKey].title);
  }

  function topMetricKey(profile) {
    return Object.keys(METRIC_META)
      .sort((a, b) => Number(profile.metrics[b] || 0) - Number(profile.metrics[a] || 0))[0];
  }

  function weakestMetricKey(profile) {
    return Object.keys(METRIC_META)
      .sort((a, b) => Number(profile.metrics[a] || 0) - Number(profile.metrics[b] || 0))[0];
  }

  function businessIconSvg(key) {
    const icons = {
      cafe: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h11v4a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V9Z"></path><path d="M15 10h2a2 2 0 0 1 0 4h-2"></path><path d="M5 20h11"></path><path d="M6 4v2"></path><path d="M10 4v2"></path><path d="M14 4v2"></path></svg>',
      salon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 6l14 12"></path><path d="M19 6L9 15"></path><path d="M7 8 4 5"></path><path d="M20 19l-3-3"></path><circle cx="7" cy="17" r="2"></circle><circle cx="17" cy="7" r="2"></circle></svg>',
      retail: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8h12l-1 11H7L6 8Z"></path><path d="M9 8a3 3 0 0 1 6 0"></path><path d="M9 11v-1"></path><path d="M15 11v-1"></path></svg>',
      restaurant: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3v8"></path><path d="M10 3v8"></path><path d="M7 7h3"></path><path d="M8.5 11v10"></path><path d="M15 3c1.7 2 1.7 4.8 0 7"></path><path d="M15 10v11"></path></svg>',
      services: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h16v10H4z"></path><path d="M9 8V6a3 3 0 0 1 6 0v2"></path><path d="M4 12h16"></path></svg>',
      wellness: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-6-3.8-8.2-7.1A4.7 4.7 0 0 1 11 7.3L12 8.5l1-1.2a4.7 4.7 0 0 1 7.2 5.6C18 16.2 12 20 12 20Z"></path></svg>',
      daycare: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11h7v7H4z"></path><path d="M13 6h7v5h-7z"></path><path d="M11 4l2 2"></path><path d="M7.5 14.5h0"></path><path d="M16.5 8.5h0"></path></svg>',
      pet: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 18c2.8 0 5-1.7 5-3.8 0-1.7-1.4-2.7-2.8-3.4-.8-.4-1.5-.9-2.2-1.4-.7.5-1.4 1-2.2 1.4C8.4 11.5 7 12.5 7 14.2 7 16.3 9.2 18 12 18Z"></path><circle cx="7" cy="8" r="2"></circle><circle cx="17" cy="8" r="2"></circle><circle cx="10" cy="5.5" r="1.7"></circle><circle cx="14" cy="5.5" r="1.7"></circle></svg>'
    };

    return icons[key] || icons.services;
  }

  function scoreProfile(profile, businessMeta) {
    const weights = WEIGHTS_BY_BUSINESS[businessMeta.key];
    const metrics = {};
    let total = 0;

    Object.keys(METRIC_META).forEach((metricKey) => {
      metrics[metricKey] = Number(profile.metrics[metricKey] || 0);
    });

    Object.keys(weights).forEach((metricKey) => {
      total += metrics[metricKey] * weights[metricKey];
    });

    return {
      metrics,
      total: Math.round(total),
      rawTotal: total
    };
  }


  function tieBreakerScore(profile) {
    const metrics = profile.metrics || {};
    return [
      Number(metrics.commercialFit || 0),
      Number(metrics.regulatoryFriction || 0),
      Number(metrics.safetyIndex || 0),
      Number(metrics.businessActivity || 0),
      Number(metrics.developmentGrowth || 0)
    ];
  }

  function pickWinner(candidate, benchmark) {
    const rawGap = Number(candidate.score.rawTotal || candidate.score.total) - Number(benchmark.score.rawTotal || benchmark.score.total);
    if (Math.abs(rawGap) > 0.001) {
      return rawGap > 0 ? candidate : benchmark;
    }

    const candidateTie = tieBreakerScore(candidate.profile);
    const benchmarkTie = tieBreakerScore(benchmark.profile);
    for (let index = 0; index < candidateTie.length; index += 1) {
      if (candidateTie[index] !== benchmarkTie[index]) {
        return candidateTie[index] > benchmarkTie[index] ? candidate : benchmark;
      }
    }

    return candidate.profile.name.localeCompare(benchmark.profile.name) <= 0 ? candidate : benchmark;
  }
  function averageBenchmarkProfile() {
    const entries = getAreaEntries();
    const metricKeys = Object.keys(METRIC_META);
    const averageMetrics = {};
    const averageSignals = {
      poiCount: 0,
      totalVisits: 0,
      openViolationCount: 0,
      averageFoodScore: 0,
      parksCount: 0,
      foodCount: 0,
      parkAmenityScore: 0,
      recentViolationCount: 0,
      recentNuisanceCount: 0,
      topAnchor: null
    };

    metricKeys.forEach((metricKey) => {
      const sum = entries.reduce((acc, entry) => acc + Number(entry.profile.metrics[metricKey] || 0), 0);
      averageMetrics[metricKey] = Math.round(sum / entries.length);
    });

    ['poiCount', 'totalVisits', 'openViolationCount', 'averageFoodScore', 'parksCount', 'foodCount', 'parkAmenityScore', 'recentViolationCount', 'recentNuisanceCount'].forEach((signalKey) => {
      const sum = entries.reduce((acc, entry) => acc + Number(entry.profile.rawSignals[signalKey] || 0), 0);
      averageSignals[signalKey] = Math.round(sum / entries.length);
    });

    return {
      key: 'montgomery-average',
      name: 'Montgomery average',
      tag: 'Automatic city baseline',
      story: 'This is the middle point of the current Montgomery area profiles.',
      metrics: averageMetrics,
      rawSignals: averageSignals,
      trend: [],
      validationNotes: ['Average profile generated from the available Montgomery areas.']
    };
  }

  function bestAlternativeProfile() {
    if (!state.businessMeta || !state.candidateKey) {
      return null;
    }

    const ranked = getAreaEntries()
      .filter((entry) => entry.key !== state.candidateKey)
      .map((entry) => ({
        key: entry.key,
        profile: entry.profile,
        score: scoreProfile(entry.profile, state.businessMeta).total
      }))
      .sort((a, b) => b.score - a.score);

    if (!ranked.length) {
      return null;
    }

    const profile = cloneProfile(ranked[0].profile);
    profile.tag = 'Automatic strongest alternative';
    profile.story = 'This is the strongest other area for your selected business in the current data snapshot.';
    return profile;
  }

  function getBenchmarkProfile() {
    if (state.benchmarkMode === 'manual') {
      return state.manualBenchmarkKey ? getAreaProfile(state.manualBenchmarkKey) : null;
    }
    if (state.benchmarkMode === 'average') {
      return averageBenchmarkProfile();
    }
    if (state.benchmarkMode === 'best') {
      return bestAlternativeProfile();
    }
    return null;
  }

  function canCompare() {
    if (!state.businessMeta || !state.candidateKey) {
      return false;
    }
    if (state.benchmarkMode === 'manual') {
      return Boolean(state.manualBenchmarkKey && state.manualBenchmarkKey !== state.candidateKey);
    }
    return Boolean(getBenchmarkProfile());
  }

  function relationLabel(diff) {
    if (diff > 10) { return 'Main area leads'; }
    if (diff < -10) { return 'Comparison leads'; }
    return 'Very close';
  }

  function relationSentence(metricKey, diff) {
    const yourArea = state.comparison.candidate.profile.name;
    const otherArea = state.comparison.benchmark.profile.name;
    const reason = metricBusinessReason(metricKey);

    if (diff > 10) {
      return `${yourArea} leads on ${METRIC_META[metricKey].title.toLowerCase()} by ${Math.abs(diff)} points, which matters because ${reason}.`;
    }
    if (diff < -10) {
      return `${otherArea} leads on ${METRIC_META[metricKey].title.toLowerCase()} by ${Math.abs(diff)} points, which matters because ${reason}.`;
    }
    return `${yourArea} and ${otherArea} are close on ${METRIC_META[metricKey].title.toLowerCase()}, so this factor is not driving the decision on its own.`;
  }

  function formatEvidenceValue(key, value) {
    if (value === null || value === undefined || value === '') {
      return '--';
    }
    if (key === 'totalVisits') {
      return `${compactNumber(value)} visits`;
    }
    if (key === 'averageFoodScore') {
      return `${Number(value).toFixed(1)} / 100`;
    }
    if (key === 'poiCount') {
      return `${formatNumber(value)} places`;
    }
    if (key === 'parksCount') {
      return `${formatNumber(value)} parks`;
    }
    if (key === 'openViolationCount') {
      return `${formatNumber(value)} open requests`;
    }
    return formatNumber(value);
  }

  function signalClassName(metricKey) {
    const names = {
      businessActivity: 'signal-blue',
      developmentGrowth: 'signal-green',
      safetyIndex: 'signal-ink',
      regulatoryFriction: 'signal-gold',
      commercialFit: 'signal-coral'
    };
    return names[metricKey] || 'signal-blue';
  }

  function signalIconSvg(metricKey) {
    const icons = {
      businessActivity: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 18h16"></path><path d="M7 15V9"></path><path d="M12 15V6"></path><path d="M17 15v-3"></path></svg>',
      developmentGrowth: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 16c2.6 0 3.3-7 5.5-7s3.2 8 5.5 8 2.5-4 3-4"></path><path d="M15 5h4v4"></path></svg>',
      safetyIndex: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 19 6v5c0 4.4-2.8 7.3-7 10-4.2-2.7-7-5.6-7-10V6l7-3Z"></path><path d="m9.5 12.5 1.8 1.8 3.5-4"></path></svg>',
      regulatoryFriction: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 16h10"></path><path d="M4 10h16"></path><path d="M4 4h16"></path><circle cx="18" cy="16" r="3"></circle></svg>',
      commercialFit: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10h16"></path><path d="M7 10V6h10v4"></path><path d="M6 10v8h12v-8"></path><path d="M10 14h4"></path></svg>'
    };
    return icons[metricKey] || icons.businessActivity;
  }

  function scoringWeightRows() {
    if (!state.businessMeta) {
      return [];
    }

    const weights = WEIGHTS_BY_BUSINESS[state.businessMeta.key] || {};
    return Object.keys(METRIC_META)
      .map((metricKey) => ({
        metricKey,
        weight: Number(weights[metricKey] || 0),
        percent: Math.round(Number(weights[metricKey] || 0) * 100)
      }))
      .sort((a, b) => b.weight - a.weight);
  }

  function scoringWeightCopy(metricKey) {
    return metricBusinessReason(metricKey).charAt(0).toUpperCase() + metricBusinessReason(metricKey).slice(1) + '.';
  }

  function parseTrendVolumes(item) {
    const detail = String(item && item.detail ? item.detail : '');
    const match = detail.match(/([\d,]+(?:\.\d+)?)\s+recent\s+vs\s+([\d,]+(?:\.\d+)?)\s+prior/i);
    if (!match) {
      return null;
    }

    const recent = Number(match[1].replace(/,/g, ''));
    const prior = Number(match[2].replace(/,/g, ''));
    if (Number.isNaN(recent) || Number.isNaN(prior)) {
      return null;
    }

    return { recent, prior };
  }

  function renderScoreModel() {
    const weightBar = byId('signal-weight-bar');
    const pillars = byId('signal-pillars');
    const businessNode = byId('score-model-business');
    if (!weightBar || !pillars || !businessNode) {
      return;
    }

    const rows = scoringWeightRows();
    if (!rows.length) {
      businessNode.textContent = 'Choose a business first';
      weightBar.innerHTML = '<div class="weight-bar-empty">Pick a business to see how MONTYPICK weights the five local signals.</div>';
      pillars.innerHTML = '';
      return;
    }

    businessNode.textContent = state.businessMeta.name;
    weightBar.innerHTML = `
      <div class="weight-bar-track">
        ${rows.map((row) => `
          <div class="weight-bar-segment ${signalClassName(row.metricKey)}" style="width:${Math.max(8, row.percent)}%">
            <span>${row.percent}%</span>
          </div>
        `).join('')}
      </div>
      <div class="weight-bar-legend">
        ${rows.map((row) => `
          <div class="weight-legend-item">
            <span class="weight-legend-dot ${signalClassName(row.metricKey)}"></span>
            <strong>${escapeHtml(METRIC_META[row.metricKey].title)}</strong>
            <small>${row.percent}%</small>
          </div>
        `).join('')}
      </div>
    `;

    pillars.innerHTML = rows.map((row) => `
      <article class="signal-pillar ${signalClassName(row.metricKey)}">
        <div class="signal-pillar-icon">${signalIconSvg(row.metricKey)}</div>
        <div class="signal-pillar-copy">
          <strong>${escapeHtml(METRIC_META[row.metricKey].title)}</strong>
          <span>${row.percent}% of this score</span>
          <p>${escapeHtml(scoringWeightCopy(row.metricKey))}</p>
        </div>
      </article>
    `).join('');
  }

  function humanTrendLabel(label) {
    const map = {
      '311 requests': '311 service requests',
      'Nuisance reports': 'Nuisance reports',
      'Food inspection score': 'Food quality score'
    };
    return map[label] || label;
  }

  function trendLowerIsBetter(label) {
    return label === '311 requests' || label === 'Nuisance reports';
  }

  function trendTone(item) {
    if (item.delta === 0) {
      return 'neutral';
    }
    if (trendLowerIsBetter(item.label)) {
      return item.delta < 0 ? 'good' : 'bad';
    }
    return item.delta > 0 ? 'good' : 'bad';
  }

  function trendValueText(item) {
    const amount = formatNumber(Math.abs(item.delta));
    if (item.delta === 0) {
      return 'No change';
    }
    if (trendLowerIsBetter(item.label)) {
      return item.delta < 0 ? `${amount} fewer` : `${amount} more`;
    }
    return item.delta > 0 ? `+${amount}` : `-${amount}`;
  }

  function trendExplanation(item) {
    const amount = formatNumber(Math.abs(item.delta));
    if (item.delta === 0) {
      return `No change compared with the previous period.`;
    }
    if (item.label === '311 requests') {
      return item.delta < 0
        ? `Open 311 service requests fell by ${amount} compared with the previous period, which suggests lower day-to-day friction around the area.`
        : `Open 311 service requests rose by ${amount} compared with the previous period, which suggests more day-to-day friction around the area.`;
    }
    if (item.label === 'Nuisance reports') {
      return item.delta < 0
        ? `Nuisance reports fell by ${amount}, which points to a quieter local operating picture than the previous period.`
        : `Nuisance reports rose by ${amount}, which points to a noisier local operating picture than the previous period.`;
    }
    return item.delta > 0
      ? `Food inspection scores improved by ${amount} points, which slightly strengthens confidence in nearby operating quality.`
      : `Food inspection scores fell by ${amount} points, which slightly weakens confidence in nearby operating quality.`;
  }

  function getSignals(profile) {
    const raw = profile && profile.rawSignals ? profile.rawSignals : {};
    return {
      poiCount: Number(raw.poiCount || 0),
      totalVisits: Number(raw.totalVisits || 0),
      averageFoodScore: Number(raw.averageFoodScore || 0),
      foodCount: Number(raw.foodCount || 0),
      parksCount: Number(raw.parksCount || 0),
      parkAmenityScore: Number(raw.parkAmenityScore || 0),
      openViolationCount: Number(raw.openViolationCount || 0),
      recentViolationCount: Number(raw.recentViolationCount || 0),
      recentNuisanceCount: Number(raw.recentNuisanceCount || 0),
      topAnchor: raw.topAnchor || null
    };
  }

  function businessLensKey() {
    if (!state.businessMeta) {
      return 'general';
    }
    if (state.businessMeta.key === 'cafe' || state.businessMeta.key === 'restaurant') {
      return 'food';
    }
    if (state.businessMeta.key === 'retail') {
      return 'retail';
    }
    if (state.businessMeta.key === 'daycare') {
      return 'family';
    }
    return 'appointment';
  }

  function anchorName(profile) {
    const signals = getSignals(profile);
    return signals.topAnchor && signals.topAnchor.name ? signals.topAnchor.name : profile.name;
  }

  function metricBusinessReason(metricKey) {
    const reasons = {
      businessActivity: 'you would be leaning on existing demand instead of having to create it from scratch',
      developmentGrowth: 'the surrounding area looks more capable of supporting near-term growth after launch',
      safetyIndex: 'the day-to-day operating environment looks more stable',
      regulatoryFriction: 'the business is less likely to lose time and energy to local operating friction',
      commercialFit: 'the area looks more naturally aligned with the business model you chose'
    };
    return reasons[metricKey] || 'the overall business case looks stronger';
  }

  function demandInsightText(winnerProfile, loserProfile) {
    const winnerSignals = getSignals(winnerProfile);
    const loserSignals = getSignals(loserProfile);
    const demandGap = Math.abs(winnerSignals.totalVisits - loserSignals.totalVisits);
    const demandBase = Math.max(winnerSignals.totalVisits, loserSignals.totalVisits, 1);

    if (demandGap <= demandBase * 0.1) {
      return `Raw demand looks fairly close: ${winnerProfile.name} shows ${compactNumber(winnerSignals.totalVisits)} recorded visits versus ${compactNumber(loserSignals.totalVisits)} in ${loserProfile.name}. That means this recommendation is being decided by fit and operating conditions more than by footfall alone.`;
    }

    if (winnerSignals.totalVisits >= loserSignals.totalVisits) {
      return `${winnerProfile.name} already shows ${compactNumber(winnerSignals.totalVisits)} recorded visits across ${formatNumber(winnerSignals.poiCount)} tracked destinations, versus ${compactNumber(loserSignals.totalVisits)} across ${formatNumber(loserSignals.poiCount)} in ${loserProfile.name}. That means you would be launching into a market with more visible customer movement already in place.`;
    }

    return `${winnerProfile.name} is not the busier district by raw activity (${compactNumber(winnerSignals.totalVisits)} visits versus ${compactNumber(loserSignals.totalVisits)} in ${loserProfile.name}). It comes out ahead because the broader business case looks stronger once demand is balanced against operating conditions and fit.`;
  }

  function riskInsightText(winnerProfile, loserProfile) {
    const winnerSignals = getSignals(winnerProfile);
    const loserSignals = getSignals(loserProfile);
    const issueGap = Math.abs(winnerSignals.openViolationCount - loserSignals.openViolationCount);
    const issueBase = Math.max(winnerSignals.openViolationCount, loserSignals.openViolationCount, 1);

    if (issueGap <= issueBase * 0.1) {
      return `Recorded service-request pressure is fairly close between the two areas, so the recommendation is not being driven by a large difference in day-to-day local friction.`;
    }

    if (winnerSignals.openViolationCount <= loserSignals.openViolationCount) {
      return `${winnerProfile.name} currently shows ${formatNumber(winnerSignals.openViolationCount)} open 311 service requests and ${formatNumber(winnerSignals.recentViolationCount)} recent requests, compared with ${formatNumber(loserSignals.openViolationCount)} and ${formatNumber(loserSignals.recentViolationCount)} in ${loserProfile.name}. That points to a lower-friction operating picture around the area.`;
    }

    return `${winnerProfile.name} carries heavier open 311 pressure (${formatNumber(winnerSignals.openViolationCount)} open requests versus ${formatNumber(loserSignals.openViolationCount)} in ${loserProfile.name}). This is the main tension in the recommendation: the area wins on opportunity, but the exact site needs a stricter friction check before you commit.`;
  }

  function fitInsightText(winnerProfile, loserProfile) {
    const winnerSignals = getSignals(winnerProfile);
    const loserSignals = getSignals(loserProfile);
    const lens = businessLensKey();
    const businessName = state.businessMeta ? state.businessMeta.name.toLowerCase() : 'business';
    const anchor = anchorName(winnerProfile);

    if (lens === 'food') {
      if (winnerSignals.foodCount >= loserSignals.foodCount) {
        return `${winnerProfile.name} looks more proven for a ${businessName} because the surrounding food ecosystem is deeper: ${formatNumber(winnerSignals.foodCount)} food-related records at an average score of ${winnerSignals.averageFoodScore.toFixed(1)}, versus ${formatNumber(loserSignals.foodCount)} at ${loserSignals.averageFoodScore.toFixed(1)} in ${loserProfile.name}. Anchors such as ${anchor} suggest customers are already making similar trips there.`;
      }
      return `${winnerProfile.name} is not the denser food cluster by raw count, but it comes out ahead once demand, fit, and risk are blended together. Use ${anchor} and the surrounding food strip to verify that the local customer routine actually matches your concept.`;
    }

    if (lens === 'retail') {
      return `${winnerProfile.name} gives retail a better spillover setup around anchor ${anchor}. Between ${formatNumber(winnerSignals.poiCount)} tracked destinations and ${compactNumber(winnerSignals.totalVisits)} visits, the area gives shoppers more reasons to already be there before they discover the new store.`;
    }

    if (lens === 'family') {
      return `For a ${businessName}, the decision is about everyday confidence, not hype. ${winnerProfile.name} pairs ${formatNumber(winnerSignals.parksCount)} nearby parks or trail assets with ${formatNumber(winnerSignals.openViolationCount)} open 311 service requests, versus ${formatNumber(loserSignals.parksCount)} and ${formatNumber(loserSignals.openViolationCount)} in ${loserProfile.name}. That is why it reads as the steadier family-service bet.`;
    }

    if (winnerProfile.metrics.regulatoryFriction >= loserProfile.metrics.regulatoryFriction) {
      return `For a ${businessName}, repeat convenience matters more than headline buzz. ${winnerProfile.name} combines a better operating-read score with anchor ${anchor}, which makes the area feel more workable for everyday appointments and repeat trips.`;
    }

    return `For a ${businessName}, ${winnerProfile.name} wins mainly on opportunity and fit, not because every risk metric is cleaner. That is why the follow-up checks matter: you want to confirm that the exact site can convert the broader area advantage into a reliable operating base.`;
  }

  function headlineEvidenceText(winnerProfile, loserProfile) {
    const winnerSignals = getSignals(winnerProfile);
    const loserSignals = getSignals(loserProfile);
    const lens = businessLensKey();
    const anchor = anchorName(winnerProfile);

    if (winnerSignals.totalVisits >= loserSignals.totalVisits && winnerSignals.openViolationCount <= loserSignals.openViolationCount) {
      return `${winnerProfile.name} combines stronger demand and a cleaner operating picture: ${compactNumber(winnerSignals.totalVisits)} visits and ${formatNumber(winnerSignals.openViolationCount)} open 311 requests, versus ${compactNumber(loserSignals.totalVisits)} visits and ${formatNumber(loserSignals.openViolationCount)} in ${loserProfile.name}.`;
    }

    if (winnerSignals.totalVisits >= loserSignals.totalVisits) {
      return `${winnerProfile.name} wins mainly on customer pull, with ${compactNumber(winnerSignals.totalVisits)} recorded visits across ${formatNumber(winnerSignals.poiCount)} tracked destinations, compared with ${compactNumber(loserSignals.totalVisits)} across ${formatNumber(loserSignals.poiCount)} in ${loserProfile.name}.`;
    }

    if (winnerSignals.openViolationCount <= loserSignals.openViolationCount) {
      return `${winnerProfile.name} is not the busier district, but it trades some raw activity for a cleaner operating picture: ${formatNumber(winnerSignals.openViolationCount)} open 311 requests versus ${formatNumber(loserSignals.openViolationCount)} in ${loserProfile.name}.`;
    }

    if (lens === 'food') {
      return `${winnerProfile.name} looks more workable for food-led demand around ${anchor}, even though the headline numbers are more mixed.`;
    }

    return `${winnerProfile.name} edges ahead because the mix of demand, fit, and operating conditions looks more balanced for this decision.`;
  }

  function fitHeadlineText(winnerProfile, loserProfile) {
    const winnerSignals = getSignals(winnerProfile);
    const businessName = state.businessMeta ? state.businessMeta.name.toLowerCase() : 'business';
    const anchor = anchorName(winnerProfile);
    const lens = businessLensKey();

    if (lens === 'food') {
      return `${formatNumber(winnerSignals.foodCount)} nearby food records around anchors such as ${anchor} make ${winnerProfile.name} look more proven for a ${businessName} than ${loserProfile.name}.`;
    }

    if (lens === 'retail') {
      return `For retail, ${winnerProfile.name} gives shoppers more reasons to already be in the area before they discover a new storefront near ${anchor}.`;
    }

    if (lens === 'family') {
      return `For a ${businessName}, lower issue pressure and everyday comfort matter more than buzz, which is why ${winnerProfile.name} reads as the steadier family-facing option.`;
    }

    return `For a ${businessName}, ${winnerProfile.name} looks easier to turn into repeat weekly use instead of a one-time burst of interest.`;
  }

  function cautionHeadlineText(metricKey, winnerProfile) {
    const anchor = anchorName(winnerProfile);
    const cautions = {
      businessActivity: `The main caution is demand concentration, so check whether the exact unit benefits from the same movement seen around ${anchor}.`,
      developmentGrowth: `The main caution is local momentum, so make sure the nearby blocks feel active and maintained enough to support the next year of trade.`,
      safetyIndex: `The main caution is day-to-day conditions, so visit the exact block during opening and closing hours before you decide.`,
      regulatoryFriction: `The main caution is opening friction, so verify permits, signage, parking, and landlord constraints on the exact property.`,
      commercialFit: `The main caution is fit, so check carefully whether customers around ${anchor} actually match your format, price point, and visit pattern.`
    };
    return cautions[metricKey] || 'The main caution is on-the-ground fit, so validate the exact site before you commit.';
  }

  function nextStepLabel(kind) {
    const labels = {
      risk: 'Check the main risk',
      fit: 'Test the business fit',
      compare: 'Use the runner-up as a control'
    };
    return labels[kind] || 'Next step';
  }

  function dueDiligenceText(metricKey, winnerProfile, loserProfile) {
    const anchor = anchorName(winnerProfile);
    const actions = {
      businessActivity: `Check whether demand in ${winnerProfile.name} is spread across the district or concentrated around ${anchor}. If the unit you like sits outside that pattern, the score will overstate the opportunity.`,
      developmentGrowth: `Look at the blocks around the shortlist site and ask whether they feel maintained, active, and improving enough to support the next 12 months, not just today's snapshot.`,
      safetyIndex: `Walk the exact block during opening and closing hours. The broad area signal should match what the street feels like when customers and staff actually need to use it.`,
      regulatoryFriction: `Review the exact property's permits, signage, parking, and landlord constraints. For this comparison, opening friction can change the decision faster than demand can.`,
      commercialFit: `Use ${anchor} and nearby operators to test whether people in this area behave like customers for your format, price point, and visit pattern.`
    };
    return actions[metricKey] || `Validate the exact site against the broader area signal before you commit.`;
  }

  function businessSpecificCheck(winnerProfile, loserProfile) {
    const anchor = anchorName(winnerProfile);
    const businessName = state.businessMeta ? state.businessMeta.name.toLowerCase() : 'business';
    const lens = businessLensKey();

    if (lens === 'food') {
      return `Count breakfast, lunch, and early-evening traffic around ${anchor}. A food business only benefits from the recommendation if the demand rhythm matches your opening hours and menu.`;
    }
    if (lens === 'retail') {
      return `Watch whether people around ${anchor} stop, browse, and linger, or simply pass through. Retail works only if movement turns into shopping behavior.`;
    }
    if (lens === 'family') {
      return `Check drop-off flow, parking, sidewalks, and how comfortable the area feels for short family trips. For a ${businessName}, that practical layer matters as much as the broad score.`;
    }
    return `Check parking convenience, street visibility, and repeat-trip ease around ${anchor}. For a ${businessName}, the winning area has to feel easy to use week after week.`;
  }

  function crossCheckText(winnerProfile, loserProfile) {
    return `Use ${loserProfile.name} as your control option when you compare rent, fit-out cost, and landlord flexibility. The winning area only deserves the premium if its operating advantage is real on the exact site.`;
  }

  function evidenceNote(item, candidateValue, benchmarkValue, benchmarkName) {
    const diff = Math.abs(candidateValue - benchmarkValue);
    if (diff === 0) {
      return 'Both options look essentially the same on this signal.';
    }

    const candidateLeads = item.higherIsBetter ? candidateValue >= benchmarkValue : candidateValue <= benchmarkValue;
    const leader = candidateLeads ? 'Candidate area' : benchmarkName;

    if (item.key === 'poiCount') {
      return `Lead: ${leader} by ${formatNumber(diff)} tracked destinations. More destinations usually means broader spillover demand.`;
    }
    if (item.key === 'totalVisits') {
      return `Lead: ${leader} by ${compactNumber(diff)} visits. Higher visit volume usually means more routine movement to capture.`;
    }
    if (item.key === 'openViolationCount') {
      return `Lower is better here. ${leader} shows ${formatNumber(diff)} fewer open 311 service requests, which usually suggests less day-to-day operating friction.`;
    }
    if (item.key === 'averageFoodScore') {
      return `Lead: ${leader} by ${Number(diff).toFixed(1)} points. Higher food inspection scores suggest stronger operating quality nearby.`;
    }
    if (item.key === 'parksCount') {
      return `Lead: ${leader} by ${formatNumber(diff)} amenities. Nearby parks and trails can strengthen neighborhood appeal and repeat visits.`;
    }
    return 'This signal helps explain the recommendation.';
  }
  function renderBusinessHelp() {
    const message = state.businessMeta
      ? state.businessMeta.help
      : 'A cafe, daycare, and office should not be judged the same way. Pick the option that feels closest to your real plan.';
    setText('business-help', message);
  }

  function selectBusiness(businessKey) {
    const businessType = BUSINESS_TYPES.find((item) => item.key === businessKey);
    if (!businessType) {
      return;
    }

    state.businessKey = businessType.key;
    state.businessMeta = businessType;
    clearReverseComparison();
    clearComputedComparison();

    queryAll('.business-card').forEach((node) => {
      const active = node.getAttribute('data-business-key') === businessKey;
      node.classList.toggle('is-selected', active);
      node.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    byId('step-1-next').disabled = false;
    renderBusinessHelp();
    renderSidebarSnapshot();
    syncStep2();
  }

  function renderBusinessCards() {
    const grid = byId('business-grid');
    grid.innerHTML = '';

    BUSINESS_TYPES.forEach((businessType) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'business-card';
      card.setAttribute('data-business-key', businessType.key);
      const selected = state.businessKey === businessType.key;
      card.classList.toggle('is-selected', selected);
      card.setAttribute('aria-pressed', selected ? 'true' : 'false');
      card.setAttribute('aria-label', `Choose ${businessType.name} as your business type`);
      card.innerHTML = `
        <div class="business-icon">${businessIconSvg(businessType.key)}</div>
        <h3>${escapeHtml(businessType.name)}</h3>
        <p>${escapeHtml(businessType.summary)}</p>
      `;
      card.addEventListener('click', () => {
        selectBusiness(businessType.key);
      });

      grid.appendChild(card);
    });
  }

  function renderSidebarSnapshot() {
    const timingNode = byId('sidebar-date');
    const modeNode = byId('sidebar-trend');
    setText('sidebar-business', state.businessMeta ? state.businessMeta.name : 'Not selected');
    setText('sidebar-drivers', topDriverNames(2).length ? topDriverNames(2).join(' and ') : 'Will appear here');
    if (timingNode) {
      timingNode.classList.remove('is-loading');
      timingNode.textContent = dataStatusDetailText();
      timingNode.removeAttribute('aria-label');
    }
    if (modeNode) {
      modeNode.classList.remove('is-loading');
      modeNode.textContent = dataModeLabel();
      modeNode.removeAttribute('aria-label');
    }
  }

  function findSourceByName(datasetName) {
    return (DATA.sources || []).find((source) => source.dataset_name === datasetName) || null;
  }

  function hasVerifiedSourceUrl(sourceUrl) {
    return /^https:\/\/opendata\.montgomeryal\.gov\/datasets\//.test(String(sourceUrl || ''));
  }

  function dataModeLabel() {
    if (state.dataMode === 'live') {
      return 'Live city data';
    }
    if (state.dataMode === 'snapshot') {
      return 'Cached city snapshot';
    }
    return '';
  }

  function dataModeBadgeText() {
    const label = dataModeLabel();
    return label ? `Data source: ${label}` : '';
  }

  function syncDataTrustUi() {
    const badge = byId('data-mode-badge');
    if (badge) {
      badge.classList.remove('is-loading');
      badge.textContent = dataModeBadgeText();
      badge.removeAttribute('aria-label');
      badge.classList.toggle('is-live', state.dataMode === 'live');
      badge.classList.toggle('is-snapshot', state.dataMode === 'snapshot');
    }

    const updatedNode = byId('data-updated-text');
    if (updatedNode) {
      updatedNode.classList.remove('is-loading');
      updatedNode.textContent = dataStatusDetailText();
      updatedNode.removeAttribute('aria-label');
    }

    const portalLink = byId('data-portal-link');
    if (portalLink) {
      portalLink.href = DATA.portalUrl || 'https://opendata.montgomeryal.gov/';
    }
  }

  function selectionSetupCard(label, value, detail, toneClass) {
    return `
      <article class="selection-evidence-card ${toneClass}">
        <div class="selection-evidence-role">${escapeHtml(label)}</div>
        <strong>${escapeHtml(value)}</strong>
        <p>${escapeHtml(detail)}</p>
      </article>
    `;
  }

  function renderSelectionEvidence() {
    const node = byId('selection-evidence');
    if (!node) {
      return;
    }

    const candidateProfile = state.candidateKey ? getAreaProfile(state.candidateKey) : null;
    const benchmarkProfile = getBenchmarkProfile();
    const ready = canCompare();
    const benchmarkTitle = state.benchmarkMode === 'manual' ? 'Compare against' : 'Benchmark path';
    const benchmarkValue = benchmarkProfile
      ? benchmarkProfile.name
      : benchmarkModeMeta(state.benchmarkMode).title;
    const benchmarkDetail = state.benchmarkMode === 'manual'
      ? (benchmarkProfile
        ? 'This is the second area that will test whether your main area holds up.'
        : 'Pick a second Montgomery area to create the side-by-side comparison.')
      : (candidateProfile
        ? 'MONTYPICK will build this comparison side automatically when you run Step 3.'
        : 'Choose your main area first. Then MONTYPICK will build this comparison side automatically.');

    node.innerHTML = `
      <div class="selection-evidence-head">
        <div class="section-kicker">${ready ? 'Ready to compare' : 'Choose two areas'}</div>
        <strong>${ready ? 'Step 2 is only for choosing the two areas.' : 'Pick the area you want to test and the area you want to compare it with.'}</strong>
        <p>The detailed evidence appears in Step 3 after the comparison runs.</p>
      </div>
      <div class="selection-evidence-grid">
        ${selectionSetupCard(
          'Main area',
          candidateProfile ? candidateProfile.name : 'Not selected yet',
          candidateProfile ? 'This is the area you are testing as your opening option.' : 'Pick the Montgomery area you are seriously considering first.',
          'tone-candidate'
        )}
        ${selectionSetupCard(
          benchmarkTitle,
          benchmarkValue,
          benchmarkDetail,
          'tone-benchmark'
        )}
      </div>
    `;
  }

  function flattenCoordinates(geometry, bucket) {
    if (Array.isArray(geometry) && typeof geometry[0] === 'number') {
      bucket.push(geometry);
      return;
    }

    if (!Array.isArray(geometry)) {
      return;
    }

    geometry.forEach((part) => flattenCoordinates(part, bucket));
  }

  function locatorRoleText(isCandidate, isBenchmark) {
    if (isCandidate) {
      return 'Main area';
    }
    if (isBenchmark) {
      return 'Compare against';
    }
    return '';
  }

  function locatorHotspotMarkup(areaName, roleText) {
    return `
      <span class="hotspot-pulse" aria-hidden="true"></span>
      <span class="hotspot-node" aria-hidden="true"></span>
      <span class="hotspot-label">
        <span class="hotspot-name">${escapeHtml(areaName)}</span>
        ${roleText ? `<span class="hotspot-role">${escapeHtml(roleText)}</span>` : ''}
      </span>
    `;
  }

  function renderLocatorMap() {
    const svg = byId('locator-outline');
    if (!svg) {
      return;
    }

    const features = state.cityLimit && Array.isArray(state.cityLimit.features) ? state.cityLimit.features : [];
    const viewBoxWidth = 640;
    const viewBoxHeight = 360;

    if (!features.length) {
      svg.innerHTML = `
        <defs>
          <linearGradient id="locatorFallbackBg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#102944"></stop>
            <stop offset="100%" stop-color="#173d61"></stop>
          </linearGradient>
        </defs>
        <rect x="0" y="0" width="${viewBoxWidth}" height="${viewBoxHeight}" rx="28" fill="url(#locatorFallbackBg)"></rect>
        <path d="M48 256 C150 198, 226 292, 330 236 S500 184, 596 228" fill="none" stroke="rgba(126,191,244,0.24)" stroke-width="3"></path>
        <path d="M58 88 C178 56, 286 114, 404 96 S540 64, 604 104" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="1.4"></path>
        <text x="44" y="54" font-size="11" font-weight="800" fill="#bdd4e7" letter-spacing="0.08em">MONTGOMERY REFERENCE MAP</text>
      `;
      return;
    }

    const coordinates = [];
    features.forEach((feature) => {
      if (feature && feature.geometry && feature.geometry.coordinates) {
        flattenCoordinates(feature.geometry.coordinates, coordinates);
      }
    });

    if (!coordinates.length) {
      return;
    }

    const lons = coordinates.map((point) => point[0]);
    const lats = coordinates.map((point) => point[1]);
    const minLon = Math.min(...lons);
    const maxLon = Math.max(...lons);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const padding = 28;
    const usableWidth = viewBoxWidth - (padding * 2);
    const usableHeight = viewBoxHeight - (padding * 2);
    const lonSpan = Math.max(maxLon - minLon, 0.001);
    const latSpan = Math.max(maxLat - minLat, 0.001);

    const projectPoint = (lon, lat) => {
      const x = padding + ((lon - minLon) / lonSpan) * usableWidth;
      const y = padding + (1 - ((lat - minLat) / latSpan)) * usableHeight;
      return [Number(x.toFixed(1)), Number(y.toFixed(1))];
    };

    const pathData = [];
    features.forEach((feature) => {
      const multiPolygon = feature.geometry.type === 'Polygon'
        ? [feature.geometry.coordinates]
        : feature.geometry.coordinates;

      multiPolygon.forEach((polygon) => {
        polygon.forEach((ring) => {
          ring.forEach((point, index) => {
            const [x, y] = projectPoint(point[0], point[1]);
            pathData.push(`${index === 0 ? 'M' : 'L'}${x} ${y}`);
          });
          pathData.push('Z');
        });
      });
    });

    const projectedPoints = {};
    Object.keys(AREA_LOCATOR_POINTS).forEach((areaKey) => {
      const point = AREA_LOCATOR_POINTS[areaKey];
      projectedPoints[areaKey] = projectPoint(point.lon, point.lat);
    });

    const connectorPairs = [
      ['west-montgomery', 'downtown'],
      ['downtown', 'midtown'],
      ['midtown', 'eastchase'],
      ['downtown', 'cloverdale'],
      ['cloverdale', 'garden-district'],
      ['downtown', 'garden-district']
    ];

    const connectorPaths = connectorPairs.map(([from, to]) => {
      const start = projectedPoints[from];
      const end = projectedPoints[to];
      if (!start || !end) {
        return '';
      }
      const controlX = ((start[0] + end[0]) / 2).toFixed(1);
      const controlY = (Math.min(start[1], end[1]) - 18).toFixed(1);
      return `<path d="M${start[0]} ${start[1]} Q${controlX} ${controlY} ${end[0]} ${end[1]}" fill="none" stroke="url(#routeGlow)" stroke-width="1.5" stroke-linecap="round" opacity="0.42"></path>`;
    }).join('');

    const nodeGlows = Object.keys(projectedPoints).map((areaKey) => {
      const [x, y] = projectedPoints[areaKey];
      const radius = areaKey === 'downtown' ? 28 : areaKey === 'eastchase' ? 22 : 18;
      return `<circle cx="${x}" cy="${y}" r="${radius}" fill="url(#nodeGlow)" opacity="${areaKey === 'downtown' ? '0.95' : '0.72'}"></circle>`;
    }).join('');

    svg.innerHTML = `
      <defs>
        <linearGradient id="locatorPanelBg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#0d2237"></stop>
          <stop offset="100%" stop-color="#173955"></stop>
        </linearGradient>
        <linearGradient id="cityFill" x1="10%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#173d60"></stop>
          <stop offset="100%" stop-color="#244d6f"></stop>
        </linearGradient>
        <linearGradient id="cityStroke" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#9dc5eb"></stop>
          <stop offset="100%" stop-color="#d9e8f5"></stop>
        </linearGradient>
        <linearGradient id="routeGlow" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="rgba(86, 162, 233, 0.22)"></stop>
          <stop offset="50%" stop-color="rgba(231, 242, 251, 0.48)"></stop>
          <stop offset="100%" stop-color="rgba(221, 177, 94, 0.22)"></stop>
        </linearGradient>
        <radialGradient id="nodeGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="rgba(111, 189, 255, 0.32)"></stop>
          <stop offset="100%" stop-color="rgba(111, 189, 255, 0)"></stop>
        </radialGradient>
        <clipPath id="cityClip">
          <path d="${pathData.join(' ')}"></path>
        </clipPath>
      </defs>
      <rect x="0" y="0" width="${viewBoxWidth}" height="${viewBoxHeight}" rx="28" fill="url(#locatorPanelBg)"></rect>
      <g clip-path="url(#cityClip)">
        <rect x="0" y="0" width="${viewBoxWidth}" height="${viewBoxHeight}" fill="url(#cityFill)"></rect>
        <path d="M36 298 C118 244, 186 322, 290 270 S450 218, 604 258" fill="none" stroke="rgba(126, 191, 244, 0.12)" stroke-width="16" stroke-linecap="round"></path>
        <path d="M78 80 L560 302" stroke="rgba(255,255,255,0.045)" stroke-width="1.5"></path>
        <path d="M88 288 L548 102" stroke="rgba(255,255,255,0.045)" stroke-width="1.5"></path>
        <path d="M154 42 V328" stroke="rgba(255,255,255,0.035)" stroke-width="1.2"></path>
        <path d="M312 32 V332" stroke="rgba(255,255,255,0.035)" stroke-width="1.2"></path>
        <path d="M468 54 V320" stroke="rgba(255,255,255,0.035)" stroke-width="1.2"></path>
        <path d="M78 122 H582" stroke="rgba(255,255,255,0.035)" stroke-width="1.2"></path>
        <path d="M58 210 H578" stroke="rgba(255,255,255,0.035)" stroke-width="1.2"></path>
      </g>
      ${nodeGlows}
      ${connectorPaths}
      <path d="${pathData.join(' ')}" fill="none" stroke="url(#cityStroke)" stroke-width="2"></path>
      <text x="44" y="52" font-size="11" font-weight="800" fill="#cfe0ef" letter-spacing="0.08em">CITY OF MONTGOMERY</text>
    `;

    Object.keys(AREA_LOCATOR_POINTS).forEach((areaKey) => {
      const point = AREA_LOCATOR_POINTS[areaKey];
      const [x, y] = projectPoint(point.lon, point.lat);
      queryAll(`.zone-button[data-zone="${areaKey}"]`).forEach((button) => {
        button.style.setProperty('--x', `${((x / viewBoxWidth) * 100).toFixed(2)}%`);
        button.style.setProperty('--y', `${((y / viewBoxHeight) * 100).toFixed(2)}%`);
      });
    });
  }

  function renderSourceList() {
    const footnote = byId('data-footnote');
    const sourceList = byId('source-list');
    const sources = (DATA.sources || []).filter((source) => source.local_file !== 'montgomery_crime.json');
    const portalUrl = DATA.portalUrl || 'https://opendata.montgomeryal.gov/';

    footnote.innerHTML = `These cards show which official Montgomery datasets feed the recommendation and what each one contributes to the score. The source of record remains the <a href="${escapeHtml(portalUrl)}" target="_blank" rel="noreferrer">${escapeHtml(DATA.portalName || 'City of Montgomery Open Data Portal')}</a>.`;
    sourceList.innerHTML = '';

    sources.forEach((source) => {
      const sourceUrl = hasVerifiedSourceUrl(source.source_url) ? source.source_url : '';
      const item = document.createElement('article');
      item.className = 'source-item';
      item.innerHTML = `
        <div class="source-item-head">
          <div>
            <div class="source-item-tag">Official Montgomery dataset</div>
            <h3>${escapeHtml(source.dataset_name)}</h3>
          </div>
          ${sourceUrl ? `<a class="source-item-cta" href="${escapeHtml(sourceUrl)}" target="_blank" rel="noreferrer" aria-label="View the official dataset page for ${escapeHtml(source.dataset_name)}">View official dataset <span aria-hidden="true">↗</span></a>` : ''}
        </div>
        <p>${escapeHtml(source.how_it_affects_scoring)}</p>
      `;
      sourceList.appendChild(item);
    });
  }

  function hydrateTopLevelContent() {
    renderBusinessHelp();
    syncDataTrustUi();
    renderSidebarSnapshot();
    renderSourceList();
    renderLocatorMap();
    renderSelectionEvidence();
  }

  function syncMapInstruction() {
    const instruction = byId('map-instruction');
    if (state.benchmarkMode !== 'manual') {
      instruction.innerHTML = 'Click an area for the <strong>main area</strong>. MONTYPICK will create the comparison side automatically.';
      return;
    }

    if (!state.candidateKey) {
      instruction.innerHTML = 'Click an area for the <strong>main area</strong>.';
      return;
    }

    if (!state.manualBenchmarkKey) {
      instruction.innerHTML = 'Now click a <strong>different area</strong> to compare against it.';
      return;
    }

    instruction.innerHTML = state.selectionMode === 'candidate'
      ? 'Comparison ready. Click another area only if you want to replace the <strong>main area</strong>.'
      : 'Comparison ready. Click another area only if you want to replace the <strong>comparison side</strong>.';
  }

  function syncAreaPickerHelp(ready) {
    const node = byId('area-picker-help');
    if (!node) {
      return;
    }

    if (state.benchmarkMode !== 'manual') {
      node.textContent = 'Pick one Montgomery area and MONTYPICK will build the comparison side automatically.';
      return;
    }

    if (!state.candidateKey) {
      node.textContent = 'Start with the area you are seriously considering. It becomes the main area automatically.';
      return;
    }

    if (!state.manualBenchmarkKey) {
      node.textContent = 'Good. Your main area is locked in blue. Now pick a different comparison area in gold.';
      return;
    }

    if (ready) {
      node.textContent = 'Blue marks the area you are testing. Gold marks the area you are comparing it with.';
      return;
    }

    node.textContent = 'Pick two different areas so the comparison can run.';
  }

  function syncModeExplainer() {
    const meta = benchmarkModeMeta(state.benchmarkMode);
    setText('mode-explainer-title', meta.title);
    setText('mode-explainer-copy', meta.description);
  }

  function applyManualAreaSelection(zone) {
    if (!state.candidateKey) {
      state.candidateKey = zone;
      setSelectionMode('benchmark');
      return;
    }

    if (state.selectionMode === 'candidate') {
      if (zone === state.manualBenchmarkKey) {
        const previousCandidate = state.candidateKey;
        state.candidateKey = zone;
        state.manualBenchmarkKey = previousCandidate && previousCandidate !== zone ? previousCandidate : null;
      } else {
        state.candidateKey = zone;
      }

      if (!state.manualBenchmarkKey) {
        setSelectionMode('benchmark');
      }
      return;
    }

    if (!state.manualBenchmarkKey && zone === state.candidateKey) {
      return;
    }

    if (zone === state.candidateKey) {
      const previousBenchmark = state.manualBenchmarkKey;
      if (!previousBenchmark) {
        return;
      }
      state.manualBenchmarkKey = zone;
      state.candidateKey = previousBenchmark;
      setSelectionMode('candidate');
      return;
    }

    state.manualBenchmarkKey = zone;
  }

  function applyAreaSelection(zone) {
    clearReverseComparison();
    clearComputedComparison();

    if (state.benchmarkMode !== 'manual') {
      state.candidateKey = zone;
      syncStep2();
      return;
    }

    applyManualAreaSelection(zone);
    syncStep2();
  }

  function syncSwapButtons(candidateProfile, benchmarkProfile) {
    const enabled = canReverseComparison();
    const nextFocusName = benchmarkProfile ? benchmarkProfile.name : 'the other area';
    const buttons = [byId('swap-btn'), byId('result-swap-btn')].filter(Boolean);

    buttons.forEach((button) => {
      button.disabled = !enabled;
      if (!enabled) {
        button.textContent = button.id === 'result-swap-btn' ? "See the other area's case" : 'Flip the view';
        return;
      }

      if (button.id === 'result-swap-btn') {
        button.textContent = `See ${nextFocusName}'s case`;
        button.setAttribute('aria-label', `See the same comparison from ${nextFocusName}'s perspective instead of ${candidateProfile.name}`);
      } else {
        button.textContent = `Make ${nextFocusName} the focus`;
        button.setAttribute('aria-label', `Make ${nextFocusName} the main area instead of ${candidateProfile.name}`);
      }
    });
  }

  function syncStep2() {
    const candidateProfile = state.candidateKey ? getAreaProfile(state.candidateKey) : null;
    const benchmarkProfile = getBenchmarkProfile();
    const ready = canCompare();
    let helpText = 'We will compare local demand, growth, operating conditions, ease of setup, and overall fit.';

    queryAll('.benchmark-mode').forEach((button) => {
      const active = button.getAttribute('data-mode') === state.benchmarkMode;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    queryAll('.zone-button').forEach((button) => {
      const zone = button.getAttribute('data-zone');
      const pointMeta = AREA_LOCATOR_POINTS[zone] || {};
      const layout = LOCATOR_LABEL_LAYOUT[zone] || { dx: 28, dy: -28, align: 'right' };
      const isCandidate = zone === state.candidateKey;
      const isBenchmark = state.benchmarkMode === 'manual' && zone === state.manualBenchmarkKey;
      button.classList.remove('is-candidate', 'is-benchmark');
      if (isCandidate) {
        button.classList.add('is-candidate');
      }
      if (isBenchmark) {
        button.classList.add('is-benchmark');
      }
      button.setAttribute('aria-pressed', (isCandidate || isBenchmark) ? 'true' : 'false');
      if (isCandidate) {
        button.setAttribute('data-role', 'candidate');
      } else if (isBenchmark) {
        button.setAttribute('data-role', 'benchmark');
      } else {
        button.removeAttribute('data-role');
      }

      if (button.classList.contains('map-hotspot')) {
        button.style.setProperty('--label-dx', `${layout.dx}px`);
        button.style.setProperty('--label-dy', `${layout.dy}px`);
        button.setAttribute('data-align', layout.align);
        button.innerHTML = locatorHotspotMarkup(pointMeta.name || button.textContent || zone, locatorRoleText(isCandidate, isBenchmark));
      }
    });

    byId('pick-benchmark-btn').disabled = state.benchmarkMode !== 'manual';
    syncSwapButtons(candidateProfile, benchmarkProfile);
    byId('step-2-next').disabled = !ready;
    byId('nav-step-2').disabled = !state.businessMeta;
    byId('nav-step-3').disabled = !ready;

    setText('candidate-name', candidateProfile ? candidateProfile.name : 'Not selected yet');
    setText('candidate-tag', candidateProfile ? candidateProfile.tag : 'Pick the area you want to test first.');
    setText('benchmark-name', benchmarkProfile ? benchmarkProfile.name : (state.benchmarkMode === 'manual' ? 'Not selected yet' : benchmarkDisplayName()));
    if (state.benchmarkMode === 'average') {
      setText('benchmark-tag', ready
        ? 'Built automatically from the average profile of the current Montgomery areas.'
        : 'MONTYPICK will build this automatically from the city-wide average.');
    } else if (state.benchmarkMode === 'best') {
      setText('benchmark-tag', ready
        ? 'Built automatically from the strongest other Montgomery area for this business type.'
        : 'MONTYPICK will find the strongest other area automatically.');
    } else {
      setText('benchmark-tag', benchmarkProfile ? benchmarkProfile.tag : 'Choose another area or use an automatic comparison mode.');
    }

    if (!state.businessMeta) {
      helpText = 'Start by picking your business type above, then choose the first Montgomery area you want to test.';
    } else if (!candidateProfile) {
      helpText = 'Choose the Montgomery area you are most interested in first. That becomes your starting point.';
    } else if (state.benchmarkMode === 'manual' && !state.manualBenchmarkKey) {
      helpText = `Now choose one more area so you can see how ${candidateProfile.name} compares side by side.`;
    } else if (ready && state.benchmarkMode === 'average') {
      helpText = `Ready to compare. This will show whether ${candidateProfile.name} looks stronger or weaker than the city average for this business type.`;
    } else if (ready && state.benchmarkMode === 'best') {
      helpText = `Ready to compare. This will stress-test ${candidateProfile.name} against the strongest other Montgomery area for this business type.`;
    } else if (ready && state.reverseComparisonActive) {
      helpText = `Flipped view is active. MONTYPICK is now reading ${candidateProfile.name} as the main area against ${benchmarkProfile.name}, so you can understand the same matchup from the opposite side.`;
    } else if (ready) {
      helpText = `Ready to compare. MONTYPICK will read ${candidateProfile.name} as your main area and ${benchmarkProfile.name} as the comparison side.`;
    }

    setText('selection-help', helpText);
    syncAreaPickerHelp(ready);
    syncModeExplainer();
    if (state.benchmarkMode !== 'manual') {
      setText('swap-hint', 'Flip the view works only when you choose both areas yourself. In automatic modes, MONTYPICK builds the comparison side for you.');
    } else if (ready && state.reverseComparisonActive) {
      setText('swap-hint', `Flipped view is active. ${candidateProfile.name} is now the main area and ${benchmarkProfile.name} is the comparison side, so you can read the same matchup from the opposite perspective.`);
    } else if (ready) {
      setText('swap-hint', `Use this if you want to flip the point of view. MONTYPICK keeps the same data, but rewrites the comparison around ${benchmarkProfile.name} instead of ${candidateProfile.name}.`);
    } else {
      setText('swap-hint', 'Pick both areas first. Then you can flip the view without selecting them again.');
    }
    syncMapInstruction();
    renderSidebarSnapshot();
    renderLocatorMap();
    renderSelectionEvidence();
    renderDecisionSnapshot();
  }

  function showStep(stepNumber) {
    state.currentStep = stepNumber;
    byId('step-1').classList.toggle('hidden', stepNumber !== 1);
    byId('step-2').classList.toggle('hidden', stepNumber !== 2);
    byId('step-3').classList.toggle('hidden', stepNumber !== 3);
    byId('step-1').setAttribute('aria-hidden', stepNumber === 1 ? 'false' : 'true');
    byId('step-2').setAttribute('aria-hidden', stepNumber === 2 ? 'false' : 'true');
    byId('step-3').setAttribute('aria-hidden', stepNumber === 3 ? 'false' : 'true');

    queryAll('.progress-pill').forEach((button, index) => {
      const active = index + 1 === stepNumber;
      button.classList.toggle('is-active', active);
      if (active) {
        button.setAttribute('aria-current', 'step');
      } else {
        button.removeAttribute('aria-current');
      }
    });

    byId('nav-step-2').disabled = !state.businessMeta;
    byId('nav-step-3').disabled = !canCompare();
  }

  function setSelectionMode(mode) {
    state.selectionMode = mode;
    const isCandidateMode = mode === 'candidate';
    byId('pick-candidate-btn').classList.toggle('is-active', isCandidateMode);
    byId('pick-benchmark-btn').classList.toggle('is-active', !isCandidateMode);
    byId('pick-candidate-btn').setAttribute('aria-pressed', isCandidateMode ? 'true' : 'false');
    byId('pick-benchmark-btn').setAttribute('aria-pressed', isCandidateMode ? 'false' : 'true');
    syncMapInstruction();
  }

  function bindMapHotspots() {
    queryAll('.zone-button').forEach((button) => {
      button.addEventListener('click', () => {
        applyAreaSelection(button.getAttribute('data-zone'));
      });
    });
  }

  function bindNavigation() {
    const runReverseComparison = (stayOnResults) => {
      if (!swapSelectedAreas()) {
        return;
      }
      setSelectionMode('candidate');
      syncStep2();
      if (stayOnResults && canCompare()) {
        calculateComparison();
        showStep(3);
      }
    };

    byId('hero-start').addEventListener('click', () => {
      showStep(1);
      scrollWizardToTop();
    });

    byId('step-1-next').addEventListener('click', () => {
      showStep(2);
      scrollWizardToTop();
    });

    byId('step-2-back').addEventListener('click', () => {
      showStep(1);
      scrollWizardToTop();
    });

    byId('step-2-next').addEventListener('click', () => {
      calculateComparison();
      showStep(3);
      scrollWizardToTop();
    });

    byId('step-3-back').addEventListener('click', () => {
      showStep(2);
      scrollWizardToTop();
    });

    byId('start-over').addEventListener('click', () => {
      resetAll();
      scrollWizardToTop();
    });

    byId('nav-step-1').addEventListener('click', () => {
      showStep(1);
      scrollWizardToTop();
    });

    byId('nav-step-2').addEventListener('click', () => {
      if (state.businessMeta) {
        showStep(2);
        scrollWizardToTop();
      }
    });

    byId('nav-step-3').addEventListener('click', () => {
      if (canCompare()) {
        calculateComparison();
        showStep(3);
        scrollWizardToTop();
      }
    });

    byId('pick-candidate-btn').addEventListener('click', () => {
      setSelectionMode('candidate');
    });

    byId('pick-benchmark-btn').addEventListener('click', () => {
      setSelectionMode('benchmark');
    });

    byId('swap-btn').addEventListener('click', () => {
      runReverseComparison(false);
    });

    if (byId('result-swap-btn')) {
      byId('result-swap-btn').addEventListener('click', () => {
        runReverseComparison(true);
        scrollWizardToTop();
      });
    }

    queryAll('.benchmark-mode').forEach((button) => {
      button.addEventListener('click', () => {
        clearReverseComparison();
        state.benchmarkMode = button.getAttribute('data-mode');
        clearComputedComparison();
        if (state.benchmarkMode !== 'manual') {
          setSelectionMode('candidate');
        }
        syncStep2();
      });
    });
  }

  function buildComparison() {
    const candidateProfile = getAreaProfile(state.candidateKey);
    const benchmarkProfile = getBenchmarkProfile();
    const candidateScore = scoreProfile(candidateProfile, state.businessMeta);
    const benchmarkScore = scoreProfile(benchmarkProfile, state.businessMeta);
    const candidate = { key: state.candidateKey, profile: candidateProfile, score: candidateScore, role: 'Candidate area' };
    const benchmark = {
      key: benchmarkProfile.key || state.manualBenchmarkKey || state.benchmarkMode,
      profile: benchmarkProfile,
      score: benchmarkScore,
      role: benchmarkDisplayName()
    };
    const winner = pickWinner(candidate, benchmark);
    const loser = winner === candidate ? benchmark : candidate;
    const rawGap = Math.abs(Number(candidate.score.rawTotal || candidate.score.total) - Number(benchmark.score.rawTotal || benchmark.score.total));
    const deltas = Object.keys(METRIC_META).map((metricKey) => ({
      metric: metricKey,
      diff: candidate.score.metrics[metricKey] - benchmark.score.metrics[metricKey],
      candidateValue: candidate.score.metrics[metricKey],
      benchmarkValue: benchmark.score.metrics[metricKey]
    }));

    return {
      candidate,
      benchmark,
      winner,
      loser,
      rawGap,
      hasTwoValidSides: canCompare(),
      hasPriorLens: Boolean(state.hasCompletedComparison && state.reverseComparisonActive),
      isFirstComparison: !state.hasCompletedComparison,
      reverseComparisonActive: state.reverseComparisonActive,
      candidateLeads: winner === candidate,
      deltas
    };
  }

  function comparisonGap(comparison) {
    return Math.abs(comparison.candidate.score.total - comparison.benchmark.score.total);
  }

  function joinList(items) {
    const clean = items.filter(Boolean);
    if (!clean.length) {
      return '';
    }
    if (clean.length === 1) {
      return clean[0];
    }
    if (clean.length === 2) {
      return `${clean[0]} and ${clean[1]}`;
    }
    return `${clean.slice(0, -1).join(', ')}, and ${clean[clean.length - 1]}`;
  }

  function candidateLeadMetrics(comparison, threshold) {
    const limit = typeof threshold === 'number' ? threshold : 0;
    return comparison.deltas.filter((item) => item.diff > limit).sort((a, b) => b.diff - a.diff);
  }

  function benchmarkLeadMetrics(comparison, threshold) {
    const limit = typeof threshold === 'number' ? threshold : 0;
    return comparison.deltas.filter((item) => item.diff < -limit).sort((a, b) => a.diff - b.diff);
  }

  function candidateLeadMetric(comparison) {
    return candidateLeadMetrics(comparison, 0)[0] || null;
  }

  function benchmarkLeadMetric(comparison) {
    return benchmarkLeadMetrics(comparison, 0)[0] || null;
  }

  function strongestGapMetric(comparison) {
    return comparison.deltas.slice().sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff))[0] || null;
  }

  function metricEdgePhrase(metricKey) {
    const phrases = {
      businessActivity: 'stronger customer movement and business density',
      developmentGrowth: 'clearer development momentum',
      safetyIndex: 'steadier local conditions',
      regulatoryFriction: 'an easier operating path',
      commercialFit: 'a closer match for this business type'
    };
    return phrases[metricKey] || METRIC_META[metricKey].title.toLowerCase();
  }

  function metricScenarioPhrase(metricKey) {
    const phrases = {
      businessActivity: 'routine customer flow and visibility',
      developmentGrowth: 'near-term neighborhood momentum',
      safetyIndex: 'day-to-day stability for staff and customers',
      regulatoryFriction: 'ease of opening and operating',
      commercialFit: 'a tighter match to the business model you chose'
    };
    return phrases[metricKey] || METRIC_META[metricKey].title.toLowerCase();
  }

  function currentBusinessName() {
    return state.businessMeta ? state.businessMeta.name.toLowerCase() : 'business';
  }

  function continuationAllowed(comparison) {
    return Boolean(comparison && comparison.hasPriorLens);
  }

  function reverseLensVisible(comparison) {
    return Boolean(
      comparison
      && comparison.hasTwoValidSides
      && state.hasCompletedComparison
      && state.reverseComparisonActive
      && comparison.hasPriorLens
    );
  }

  function comparisonQuestionText(comparison) {
    const candidateName = comparison.candidate.profile.name;
    const benchmarkName = comparison.benchmark.profile.name;

    if (continuationAllowed(comparison) && comparison.candidateLeads) {
      return `Why does ${candidateName} now look stronger than ${benchmarkName}?`;
    }
    if (continuationAllowed(comparison)) {
      return `What keeps ${candidateName} behind ${benchmarkName} even after the lens reversal?`;
    }
    if (comparison.candidateLeads) {
      return `Does ${candidateName} give you a better opening position than ${benchmarkName}?`;
    }
    return `How does ${candidateName} compare with ${benchmarkName} for this business setup?`;
  }

  function candidateDecisionTitle(comparison) {
    const candidateName = comparison.candidate.profile.name;
    const benchmarkName = comparison.benchmark.profile.name;

    if (continuationAllowed(comparison) && comparison.candidateLeads) {
      return `${candidateName} comes out ahead in this matchup`;
    }
    if (comparison.candidateLeads) {
      return `${candidateName} gives you the stronger launch position`;
    }
    if (continuationAllowed(comparison)) {
      return `${candidateName} trails ${benchmarkName} even in the flipped view`;
    }
    return `${candidateName} trails ${benchmarkName} on this setup`;
  }

  function candidateDecisionSummary(comparison) {
    const candidate = comparison.candidate.profile;
    const benchmark = comparison.benchmark.profile;
    const businessName = currentBusinessName();
    const candidateStrengths = candidateLeadMetrics(comparison, 6).slice(0, 2).map((item) => metricEdgePhrase(item.metric));
    const benchmarkStrengths = benchmarkLeadMetrics(comparison, 6).slice(0, 2).map((item) => metricEdgePhrase(item.metric));
    const candidateBest = candidateLeadMetric(comparison);
    const benchmarkBest = benchmarkLeadMetric(comparison);

    if (comparison.candidateLeads) {
      const strengthSummary = candidateStrengths.length ? joinList(candidateStrengths) : metricEdgePhrase(topMetricKey(candidate));
      const cautionMetric = benchmarkBest ? benchmarkBest.metric : weakestMetricKey(candidate);

      if (continuationAllowed(comparison)) {
        return `${candidate.name} now earns the stronger case because it shows ${strengthSummary}. The flipped view makes the case for choosing ${candidate.name} clearer, even though ${benchmark.name} remains relevant on ${METRIC_META[cautionMetric].title.toLowerCase()} at the exact-site level.`;
      }

      return `${candidate.name} looks like the better launch area for a ${businessName} because it combines ${strengthSummary}. The main caution is ${METRIC_META[cautionMetric].title.toLowerCase()}, where ${benchmark.name} keeps enough leverage to matter on the exact site.`;
    }

    const benchmarkSummary = benchmarkStrengths.length ? joinList(benchmarkStrengths) : metricEdgePhrase(topMetricKey(benchmark));
    if (continuationAllowed(comparison)) {
      if (candidateBest && candidateBest.diff > 6) {
        return `${candidate.name} does show one usable angle through ${metricScenarioPhrase(candidateBest.metric)}, but the flipped view still leaves ${benchmark.name} ahead on ${benchmarkSummary}.`;
      }
      return `${candidate.name} remains hard to defend even after flipping the lens. ${benchmark.name} keeps the stronger overall case because it is ahead on ${benchmarkSummary}, and the current candidate does not offer a big enough counter-advantage to change the call.`;
    }

    if (candidateBest && candidateBest.diff > 6) {
      return `${candidate.name} does have one plausible angle if ${metricScenarioPhrase(candidateBest.metric)} matters more than anything else on your shortlist, but ${benchmark.name} remains stronger overall because it is ahead on ${benchmarkSummary}.`;
    }
    return `${candidate.name} is the harder area to choose for a ${businessName} because ${benchmark.name} has the stronger mix of ${benchmarkSummary}. Right now the candidate does not show a large enough area-level counterweight to offset that gap.`;
  }

  function tradeoffText(comparison) {
    const candidateName = comparison.candidate.profile.name;
    const benchmarkName = comparison.benchmark.profile.name;
    const candidateBest = candidateLeadMetric(comparison);
    const benchmarkBest = benchmarkLeadMetric(comparison);

    if (candidateBest && benchmarkBest) {
      if (continuationAllowed(comparison)) {
        return `${candidateName} looks stronger because it wins on ${metricEdgePhrase(candidateBest.metric)}, while ${benchmarkName} keeps a legitimate counter-case on ${metricEdgePhrase(benchmarkBest.metric)}. If that second factor matters more for your property, the benchmark may be the better call.`;
      }
      return `${candidateName} gives you the better case on ${metricEdgePhrase(candidateBest.metric)}, while ${benchmarkName} looks better on ${metricEdgePhrase(benchmarkBest.metric)}. That is the tradeoff you should check closely before committing.`;
    }
    if (candidateBest) {
      return `${candidateName} has the clearer edge on ${metricEdgePhrase(candidateBest.metric)}, and ${benchmarkName} does not show a comparably strong counter-signal in the current data.`;
    }
    if (benchmarkBest) {
      return `${benchmarkName} has the clearer edge on ${metricEdgePhrase(benchmarkBest.metric)}, which is why the current candidate needs a stronger reason to win.`;
    }
    return 'The two areas are close enough that the exact property may matter more than the broader area signals.';
  }

  function benchmarkScenarioText(comparison) {
    const benchmarkName = comparison.benchmark.profile.name;
    const benchmarkBest = benchmarkLeadMetric(comparison);

    if (continuationAllowed(comparison) && comparison.candidateLeads) {
      if (benchmarkBest) {
        return `Even after the lens reversal, ${benchmarkName} is worth keeping alive only if ${metricScenarioPhrase(benchmarkBest.metric)} is unusually strong on the exact address you are considering.`;
      }
      return `${benchmarkName} deserves a last look only if the property there clearly beats what the broader area average suggests.`;
    }

    if (benchmarkBest) {
      return `${benchmarkName} makes sense if ${metricScenarioPhrase(benchmarkBest.metric)} matters more on your exact property than the rest of the area mix.`;
    }
    return `${benchmarkName} is worth keeping alive only if the specific site there performs better than the broader area average suggests.`;
  }

  function improvementTitleText(comparison) {
    const target = comparison.candidateLeads ? comparison.benchmark.profile.name : comparison.candidate.profile.name;
    return `What would ${target} need to improve?`;
  }

  function improvementPathText(comparison) {
    const trailingMetrics = comparison.candidateLeads ? candidateLeadMetrics(comparison, 6) : benchmarkLeadMetrics(comparison, 6);
    const target = comparison.candidateLeads ? comparison.benchmark.profile : comparison.candidate.profile;
    const businessName = currentBusinessName();

    if (!trailingMetrics.length) {
      return `${target.name} would need a stronger exact-property advantage to change this call, because the broader area signals are already fairly balanced.`;
    }

    const metricNames = trailingMetrics.slice(0, 2).map((item) => METRIC_META[item.metric].title.toLowerCase());
    if (comparison.reverseComparisonActive && comparison.candidateLeads) {
      return `For ${target.name} to compete with ${comparison.candidate.profile.name}, it would need to close the gap on ${joinList(metricNames)} and give you a clearer reason to choose it for a ${businessName}.`;
    }
    return `${target.name} would need to close the gap on ${joinList(metricNames)} to look more competitive for a ${businessName}.`;
  }

  function viewModeCopy(comparison) {
    const candidateName = comparison.candidate.profile.name;
    const benchmarkName = comparison.benchmark.profile.name;

    if (continuationAllowed(comparison)) {
      return `Reverse comparison is active. The data stays the same, but the decision lens has moved to ${candidateName}. You are now seeing why ${candidateName} looks stronger or weaker, what tradeoff comes with choosing it, and what ${benchmarkName} would need to improve.`;
    }
    if (comparison.reverseComparisonActive) {
      return `${candidateName} is the area in focus for this comparison. The next read is written from its perspective, even though the underlying data does not change.`;
    }
    return `${candidateName} is the area in focus and ${benchmarkName} is the comparison side. Use reverse comparison when you want to test the same matchup from the opposite side without choosing the areas again.`;
  }

  function candidateStatusValue(comparison) {
    if (comparison.candidateLeads) {
      return 'Stronger launch case';
    }
    return continuationAllowed(comparison) ? 'Behind in flipped view' : 'Trailing on this setup';
  }

  function leadingMetricCopy(comparison) {
    const dominant = strongestGapMetric(comparison);
    if (!dominant) {
      return 'The five indicators are tightly grouped, so there is no single metric dominating the decision.';
    }
    return relationSentence(dominant.metric, dominant.diff);
  }

  function evidenceComparisonNote(item, candidateValue, benchmarkValue, candidateName, benchmarkName) {
    const diff = Math.abs(candidateValue - benchmarkValue);
    if (diff === 0) {
      return 'Both areas look essentially the same on this signal.';
    }

    const candidateLeads = item.higherIsBetter ? candidateValue >= benchmarkValue : candidateValue <= benchmarkValue;
    const leader = candidateLeads ? candidateName : benchmarkName;

    if (item.key === 'poiCount') {
      return `Lead: ${leader} by ${formatNumber(diff)} tracked destinations. More destinations usually means broader spillover demand.`;
    }
    if (item.key === 'totalVisits') {
      return `Lead: ${leader} by ${compactNumber(diff)} visits. Higher visit volume usually means more routine movement to capture.`;
    }
    if (item.key === 'openViolationCount') {
      return `Lower is better here. ${leader} shows ${formatNumber(diff)} fewer open 311 service requests, which usually suggests less day-to-day operating friction.`;
    }
    if (item.key === 'averageFoodScore') {
      return `Lead: ${leader} by ${Number(diff).toFixed(1)} points. Higher food inspection scores suggest stronger nearby operating quality.`;
    }
    if (item.key === 'parksCount') {
      return `Lead: ${leader} by ${formatNumber(diff)} amenities. Nearby parks and trails can strengthen neighborhood appeal and repeat visits.`;
    }
    return 'This signal helps explain the recommendation.';
  }
    function renderMetricCards(deltas) {
    const grid = byId('score-grid');
    const comparison = state.comparison;
    const candidateName = comparison.candidate.profile.name;
    const benchmarkName = comparison.benchmark.profile.name;
    grid.innerHTML = '';

    deltas.forEach((item) => {
      const meta = METRIC_META[item.metric];
      const tone = item.diff > 10 ? 'positive' : item.diff < -10 ? 'negative' : 'neutral';
      const card = document.createElement('article');
      card.className = `metric-card metric-card-${tone}`;
      card.innerHTML = `
        <div class="metric-top">
          <div>
            <h4>${escapeHtml(meta.title)}</h4>
            <div class="metric-description">${escapeHtml(meta.description)}</div>
          </div>
          <div class="metric-status ${tone}">${escapeHtml(relationLabel(item.diff))}</div>
        </div>
        <div class="metric-row">
          <label>${escapeHtml(candidateName)}</label>
          <div class="metric-bar"><div class="metric-fill candidate" style="width:${Math.max(0, Math.min(100, item.candidateValue))}%"></div></div>
          <div class="metric-value">${Math.round(item.candidateValue)}</div>
        </div>
        <div class="metric-row">
          <label>${escapeHtml(benchmarkName)}</label>
          <div class="metric-bar"><div class="metric-fill benchmark" style="width:${Math.max(0, Math.min(100, item.benchmarkValue))}%"></div></div>
          <div class="metric-value">${Math.round(item.benchmarkValue)}</div>
        </div>
        <div class="metric-delta">${escapeHtml(relationSentence(item.metric, item.diff))}</div>
      `;
      grid.appendChild(card);
    });
  }
function storyIconSvg(kind) {
    const icons = {
      margin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 18h14"></path><path d="M7 15V9"></path><path d="M12 15V6"></path><path d="M17 15v-3"></path></svg>',
      edge: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 16 10 10l4 4 6-8"></path><path d="M14 6h6v6"></path></svg>',
      risk: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 21 19H3L12 3Z"></path><path d="M12 9v4"></path><path d="M12 17h.01"></path></svg>',
      trend: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 16c2.5 0 3.5-8 6-8s3.5 10 6 10 3.5-6 4-6"></path></svg>',
      swap: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7h10"></path><path d="m13 3 4 4-4 4"></path><path d="M17 17H7"></path><path d="m11 21-4-4 4-4"></path></svg>'
    };

    return icons[kind] || icons.edge;
  }

  function radarPoint(index, value, count, centerX, centerY, radius) {
    const angle = (-Math.PI / 2) + ((Math.PI * 2 * index) / count);
    const scaledRadius = radius * (Number(value || 0) / 100);
    return {
      x: centerX + Math.cos(angle) * scaledRadius,
      y: centerY + Math.sin(angle) * scaledRadius
    };
  }

  function radarPolygon(metricKeys, values, centerX, centerY, radius) {
    return metricKeys.map((metricKey, index) => {
      const point = radarPoint(index, values[metricKey], metricKeys.length, centerX, centerY, radius);
      return `${point.x.toFixed(1)},${point.y.toFixed(1)}`;
    }).join(' ');
  }

  function topTrendItem(profile) {
    if (!profile || !profile.trend || !profile.trend.length) {
      return null;
    }
    return profile.trend.slice().sort((a, b) => Math.abs(Number(b.delta || 0)) - Math.abs(Number(a.delta || 0)))[0];
  }

  function radarLabelLines(metricKey) {
    const labels = {
      businessActivity: ['Business', 'activity'],
      developmentGrowth: ['Local', 'growth'],
      safetyIndex: ['Local', 'conditions'],
      regulatoryFriction: ['Operating', 'ease'],
      commercialFit: ['Business', 'fit']
    };
    return labels[metricKey] || [METRIC_META[metricKey].title];
  }

  function renderRadarLabel(metricKey, x, y, anchor) {
    const lines = radarLabelLines(metricKey);
    return `
      <text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${anchor}" font-size="12.5" fill="#14324b" font-weight="700">
        ${lines.map((line, index) => `<tspan x="${x.toFixed(1)}" dy="${index === 0 ? 0 : 15}">${escapeHtml(line)}</tspan>`).join('')}
      </text>
    `;
  }

  function swapMeaningText() {
    if (state.benchmarkMode !== 'manual') {
      return 'Flip the view works only when you choose both areas yourself. In automatic modes, MONTYPICK builds the comparison side for you.';
    }

    const comparison = state.comparison;
    const candidateProfile = state.candidateKey ? getAreaProfile(state.candidateKey) : null;
    const benchmarkProfile = state.manualBenchmarkKey ? getAreaProfile(state.manualBenchmarkKey) : null;
    const candidateName = candidateProfile ? candidateProfile.name : 'the current candidate';
    const benchmarkName = benchmarkProfile ? benchmarkProfile.name : 'the benchmark';

    if (comparison && comparison.hasPriorLens) {
      return `${candidateName} is now the main area and ${benchmarkName} is the comparison side. This flipped view helps you understand the same matchup from the opposite perspective.`;
    }

    if (state.reverseComparisonActive) {
      return `${candidateName} is currently set as the main area. When you run the comparison, the read will be written from ${candidateName}'s side of the matchup.`;
    }

    return `Flipping the view does not change the data. It changes the question. Instead of only asking whether ${candidateName} can beat ${benchmarkName}, you can see why ${benchmarkName} may have the stronger case and what tradeoff comes with it.`;
  }

  function renderDecisionRadar() {
    const svg = byId('decision-radar');
    const legend = byId('fingerprint-legend');
    if (!svg || !legend) {
      return;
    }

    if (!state.comparison) {
      svg.innerHTML = `
        <rect x="18" y="18" width="584" height="344" rx="24" fill="#f7fafc" stroke="#d6dce3"></rect>
        <text x="310" y="175" text-anchor="middle" font-size="18" fill="#14324b" font-weight="700">Run a comparison to draw the fingerprint</text>
        <text x="310" y="201" text-anchor="middle" font-size="13" fill="#607487">The chart will compare the two areas across all five decision signals.</text>
      `;
      legend.innerHTML = '';
      return;
    }

    const comparison = state.comparison;
    const metricKeys = Object.keys(METRIC_META);
    const centerX = 310;
    const centerY = 192;
    const radius = 102;
    const labelRadius = 146;
    const levels = [25, 50, 75, 100];

    const levelValues = (level) => metricKeys.reduce((acc, key) => {
      acc[key] = level;
      return acc;
    }, {});

    const grid = levels.map((level) => `
      <polygon points="${radarPolygon(metricKeys, levelValues(level), centerX, centerY, radius)}" fill="none" stroke="#d9e3ec" stroke-width="1"></polygon>
    `).join('');

    const axes = metricKeys.map((metricKey, index) => {
      const end = radarPoint(index, 100, metricKeys.length, centerX, centerY, radius);
      const labelPoint = radarPoint(index, 100, metricKeys.length, centerX, centerY, labelRadius);
      const adjusted = {
        x: labelPoint.x + (index === 1 ? 22 : index === 2 ? 18 : index === 3 ? -18 : index === 4 ? -24 : 0),
        y: labelPoint.y + (index === 0 ? -10 : index === 1 ? -2 : index === 2 ? 10 : index === 3 ? 10 : index === 4 ? -2 : 0)
      };
      const anchor = Math.abs(adjusted.x - centerX) < 16 ? 'middle' : (adjusted.x < centerX ? 'end' : 'start');
      return `
        <line x1="${centerX}" y1="${centerY}" x2="${end.x.toFixed(1)}" y2="${end.y.toFixed(1)}" stroke="#d9e3ec" stroke-width="1"></line>
        ${renderRadarLabel(metricKey, adjusted.x, adjusted.y, anchor)}
      `;
    }).join('');

    const candidateValues = comparison.candidate.score.metrics;
    const benchmarkValues = comparison.benchmark.score.metrics;
    const candidatePolygon = radarPolygon(metricKeys, candidateValues, centerX, centerY, radius);
    const benchmarkPolygon = radarPolygon(metricKeys, benchmarkValues, centerX, centerY, radius);
    const candidateDots = metricKeys.map((metricKey, index) => {
      const point = radarPoint(index, candidateValues[metricKey], metricKeys.length, centerX, centerY, radius);
      return `<circle cx="${point.x.toFixed(1)}" cy="${point.y.toFixed(1)}" r="4.5" fill="#1d69ad" stroke="#ffffff" stroke-width="2"></circle>`;
    }).join('');
    const benchmarkDots = metricKeys.map((metricKey, index) => {
      const point = radarPoint(index, benchmarkValues[metricKey], metricKeys.length, centerX, centerY, radius);
      return `<circle cx="${point.x.toFixed(1)}" cy="${point.y.toFixed(1)}" r="4.5" fill="#c89026" stroke="#ffffff" stroke-width="2"></circle>`;
    }).join('');

    svg.innerHTML = `
      <rect x="18" y="18" width="584" height="344" rx="24" fill="#f7fafc" stroke="#d6dce3"></rect>
      ${grid}
      ${axes}
      <polygon points="${benchmarkPolygon}" fill="rgba(200, 144, 38, 0.18)" stroke="#c89026" stroke-width="3"></polygon>
      <polygon points="${candidatePolygon}" fill="rgba(29, 105, 173, 0.18)" stroke="#1d69ad" stroke-width="3"></polygon>
      ${benchmarkDots}
      ${candidateDots}
      <circle cx="${centerX}" cy="${centerY}" r="5" fill="#14324b"></circle>
    `;

    legend.innerHTML = `
      <div class="fingerprint-chip candidate">
        <span class="fingerprint-swatch candidate"></span>
        <div>
          <strong>${escapeHtml(comparison.candidate.profile.name)}</strong>
          <small>Current focus | ${comparison.candidate.score.total}/100 | ${escapeHtml(scoreLabel(comparison.candidate.score.total))}</small>
        </div>
      </div>
      <div class="fingerprint-chip benchmark">
        <span class="fingerprint-swatch benchmark"></span>
        <div>
          <strong>${escapeHtml(comparison.benchmark.profile.name)}</strong>
          <small>Benchmark area | ${comparison.benchmark.score.total}/100 | ${escapeHtml(scoreLabel(comparison.benchmark.score.total))}</small>
        </div>
      </div>
    `;
  }

  function storyWidthFromValue(value) {
    return Math.max(10, Math.min(100, Math.round(Number(value || 0))));
  }

  function storyWidthFromGap(diff) {
    return Math.max(12, Math.min(100, Math.round(Math.abs(Number(diff || 0)) * 4)));
  }

  function renderStoryLensGraphic(comparison) {
    return `
      <div class="story-graphic story-graphic-lens">
        <div class="story-lens-vs">${comparison.hasPriorLens ? 'Lens flipped' : 'Current lens'}</div>
        <div class="story-lens-stack">
          <div class="story-lens-pill candidate">
            <span>Main area</span>
            <strong>${escapeHtml(comparison.candidate.profile.name)}</strong>
          </div>
          <div class="story-lens-connector" aria-hidden="true">
            <span></span>
            <small>compared with</small>
          </div>
          <div class="story-lens-pill benchmark">
            <span>Benchmark</span>
            <strong>${escapeHtml(comparison.benchmark.profile.name)}</strong>
          </div>
        </div>
      </div>
    `;
  }

  function renderStoryGapGraphic(comparison) {
    const gap = comparisonGap(comparison);
    return `
      <div class="story-graphic">
        <div class="story-bar-stack">
          <div class="story-bar-row">
            <span>${escapeHtml(comparison.candidate.profile.name)}</span>
            <div class="story-bar-track"><div class="story-bar-fill candidate" style="width:${storyWidthFromValue(comparison.candidate.score.total)}%"></div></div>
            <strong>${comparison.candidate.score.total}</strong>
          </div>
          <div class="story-bar-row">
            <span>${escapeHtml(comparison.benchmark.profile.name)}</span>
            <div class="story-bar-track"><div class="story-bar-fill benchmark" style="width:${storyWidthFromValue(comparison.benchmark.score.total)}%"></div></div>
            <strong>${comparison.benchmark.score.total}</strong>
          </div>
        </div>
        <div class="story-kpi-chip">${gap === 0 ? 'Tie on rounded scores' : `${gap}-point separation`}</div>
      </div>
    `;
  }

  function renderStoryMarginGraphic(comparison, dominant) {
    if (!dominant) {
      return '<div class="story-kpi-chip neutral">No single metric is dominating this call</div>';
    }

    return `
      <div class="story-graphic">
        <div class="story-bar-stack compact">
          <div class="story-bar-row">
            <span>${escapeHtml(comparison.candidate.profile.name)}</span>
            <div class="story-bar-track"><div class="story-bar-fill candidate" style="width:${storyWidthFromValue(dominant.candidateValue)}%"></div></div>
            <strong>${Math.round(dominant.candidateValue)}</strong>
          </div>
          <div class="story-bar-row">
            <span>${escapeHtml(comparison.benchmark.profile.name)}</span>
            <div class="story-bar-track"><div class="story-bar-fill benchmark" style="width:${storyWidthFromValue(dominant.benchmarkValue)}%"></div></div>
            <strong>${Math.round(dominant.benchmarkValue)}</strong>
          </div>
        </div>
        <div class="story-kpi-chip neutral">${Math.abs(dominant.diff)}-point spread on ${escapeHtml(METRIC_META[dominant.metric].title.toLowerCase())}</div>
      </div>
    `;
  }

  function renderStoryTrendGraphic(comparison) {
    const item = topTrendItem(comparison.candidate.profile);
    if (!item) {
      return '<div class="story-kpi-chip neutral">No separate recent-change card in this local export</div>';
    }

    const volumes = parseTrendVolumes(item);
    if (!volumes) {
      return `<div class="story-kpi-chip ${trendTone(item)}">${escapeHtml(trendValueText(item))} on ${escapeHtml(humanTrendLabel(item.label).toLowerCase())}</div>`;
    }

    const maxVolume = Math.max(volumes.recent, volumes.prior, 1);
    return `
      <div class="story-graphic">
        <div class="story-bar-stack compact">
          <div class="story-bar-row">
            <span>Recent</span>
            <div class="story-bar-track"><div class="story-bar-fill candidate" style="width:${Math.max(10, Math.round((volumes.recent / maxVolume) * 100))}%"></div></div>
            <strong>${formatNumber(volumes.recent)}</strong>
          </div>
          <div class="story-bar-row">
            <span>Prior</span>
            <div class="story-bar-track"><div class="story-bar-fill prior" style="width:${Math.max(10, Math.round((volumes.prior / maxVolume) * 100))}%"></div></div>
            <strong>${formatNumber(volumes.prior)}</strong>
          </div>
        </div>
        <div class="story-kpi-chip ${trendTone(item)}">${escapeHtml(humanTrendLabel(item.label))}: ${escapeHtml(trendValueText(item))}</div>
      </div>
    `;
  }

  function renderStoryRiskGraphic(comparison) {
    const trailingMetrics = comparison.candidateLeads ? candidateLeadMetrics(comparison, 6) : benchmarkLeadMetrics(comparison, 6);
    const relevant = trailingMetrics.slice(0, 2);
    if (!relevant.length) {
      return '<div class="story-kpi-chip neutral">This call is already fairly balanced at area level</div>';
    }

    return `
      <div class="story-graphic">
        <div class="story-bar-stack compact">
          ${relevant.map((item) => `
            <div class="story-bar-row">
              <span>${escapeHtml(METRIC_META[item.metric].title)}</span>
              <div class="story-bar-track"><div class="story-bar-fill risk" style="width:${storyWidthFromGap(item.diff)}%"></div></div>
              <strong>${Math.abs(item.diff)} pts</strong>
            </div>
          `).join('')}
        </div>
        <div class="story-kpi-chip warning">These are the gaps that would most likely change the call</div>
      </div>
    `;
  }

  function renderStoryGraphic(kind, comparison, dominant) {
    if (kind === 'swap') {
      return renderStoryLensGraphic(comparison);
    }
    if (kind === 'edge') {
      return renderStoryGapGraphic(comparison);
    }
    if (kind === 'margin') {
      return renderStoryMarginGraphic(comparison, dominant);
    }
    if (kind === 'trend') {
      return renderStoryTrendGraphic(comparison);
    }
    if (kind === 'risk') {
      return renderStoryRiskGraphic(comparison);
    }
    return '';
  }

  function renderVisualStory() {
    const grid = byId('visual-story-grid');
    if (!grid) {
      return;
    }

    if (!state.comparison) {
      grid.innerHTML = `
        <article class="visual-story-card tone-neutral">
          <div class="story-icon">${storyIconSvg('margin')}</div>
          <div class="story-meta">
            <div class="story-label">Waiting for a comparison</div>
            <div class="story-value">Choose two areas first</div>
            <p class="story-copy">MONTYPICK will turn the five indicators into a clear decision story here.</p>
          </div>
        </article>
      `;
      return;
    }

    const comparison = state.comparison;
    const dominant = strongestGapMetric(comparison);
    const cards = [
      {
        kind: 'swap',
        tone: comparison.hasPriorLens ? 'positive' : 'neutral',
        label: 'Decision lens',
        value: comparison.hasPriorLens ? 'Reverse view active' : 'Current focus view',
        copy: viewModeCopy(comparison)
      },
      {
        kind: 'edge',
        tone: comparison.candidateLeads ? 'positive' : 'warning',
        label: 'Current call',
        value: candidateStatusValue(comparison),
        copy: candidateDecisionSummary(comparison)
      },
      {
        kind: 'margin',
        tone: 'neutral',
        label: 'Clearest separation',
        value: dominant ? METRIC_META[dominant.metric].title : 'No dominant metric',
        copy: leadingMetricCopy(comparison)
      },
      {
        kind: 'trend',
        tone: topTrendItem(comparison.candidate.profile) ? trendTone(topTrendItem(comparison.candidate.profile)) : 'neutral',
        label: 'Latest shift',
        value: topTrendItem(comparison.candidate.profile) ? humanTrendLabel(topTrendItem(comparison.candidate.profile).label) : 'No trend card',
        copy: topTrendItem(comparison.candidate.profile)
          ? trendExplanation(topTrendItem(comparison.candidate.profile))
          : `There is no separate recent-change summary for ${comparison.candidate.profile.name} in the current local export.`
      },
      {
        kind: 'risk',
        tone: comparison.candidateLeads ? 'warning' : 'neutral',
        label: 'What would change this call',
        value: comparison.candidateLeads ? comparison.benchmark.profile.name : comparison.candidate.profile.name,
        copy: improvementPathText(comparison)
      }
    ];

    grid.innerHTML = cards.map((card) => `
      <article class="visual-story-card tone-${card.tone}">
        <div class="story-icon">${storyIconSvg(card.kind)}</div>
        <div class="story-meta">
          <div class="story-label">${escapeHtml(card.label)}</div>
          <div class="story-value">${escapeHtml(card.value)}</div>
          ${renderStoryGraphic(card.kind, comparison, dominant)}
          <p class="story-copy">${escapeHtml(card.copy)}</p>
        </div>
      </article>
    `).join('');
  }
function renderVisualDashboard() {
    renderDecisionRadar();
    renderVisualStory();
  }
    function renderInsights() {
    const stack = byId('why-insights');
    const comparison = state.comparison;
    const dominant = strongestGapMetric(comparison);
    const insights = [
      {
        title: comparison.candidateLeads ? 'Why the current candidate works' : 'Why the current candidate trails',
        text: candidateDecisionSummary(comparison)
      },
      {
        title: 'Main tradeoff',
        text: dominant ? `${tradeoffText(comparison)} The clearest metric separation sits in ${METRIC_META[dominant.metric].title.toLowerCase()}.` : tradeoffText(comparison)
      },
      {
        title: 'When the benchmark makes sense',
        text: benchmarkScenarioText(comparison)
      },
      {
        title: improvementTitleText(comparison),
        text: improvementPathText(comparison)
      }
    ];

    stack.innerHTML = '';
    insights.forEach((item) => {
      const block = document.createElement('div');
      block.className = 'insight-item';
      block.innerHTML = `<h4>${escapeHtml(item.title)}</h4><p>${escapeHtml(item.text)}</p>`;
      stack.appendChild(block);
    });
  }
  function renderNextSteps() {
    const comparison = state.comparison;
    const candidateProfile = comparison.candidate.profile;
    const benchmarkProfile = comparison.benchmark.profile;
    const cautionMetric = weakestMetricKey(candidateProfile);

    byId('next-steps').innerHTML = `
      <ul class="next-steps-list">
        <li><strong>Test the weak spot.</strong> ${escapeHtml(dueDiligenceText(cautionMetric, candidateProfile, benchmarkProfile))}</li>
        <li><strong>Check the exact site.</strong> ${escapeHtml(businessSpecificCheck(candidateProfile, benchmarkProfile))}</li>
        <li><strong>Keep the benchmark honest.</strong> ${escapeHtml(benchmarkScenarioText(comparison))}</li>
      </ul>
    `;

    if (byId('improvement-box')) {
      byId('improvement-box').style.display = 'block';
      byId('improvement-box').innerHTML = `
        <div class="improvement-title">${escapeHtml(improvementTitleText(comparison))}</div>
        <p>${escapeHtml(improvementPathText(comparison))}</p>
      `;
    }
  }

  function renderEvidenceSourceChips(signalKey) {
    const sourceNames = EVIDENCE_SOURCE_MAP[signalKey] || [];
    if (!sourceNames.length) {
      return '';
    }

    return `
      <div class="evidence-source-row">
        ${sourceNames.map((name) => {
          const source = findSourceByName(name);
          if (source && hasVerifiedSourceUrl(source.source_url)) {
            return `<a class="source-chip" href="${escapeHtml(source.source_url)}" target="_blank" rel="noreferrer" aria-label="View the official dataset page for ${escapeHtml(name)}">${escapeHtml(name)} <span aria-hidden="true">↗</span></a>`;
          }
          return `<span class="source-chip">${escapeHtml(name)}</span>`;
        }).join('')}
      </div>
    `;
  }

  function renderEvidenceGrid() {
    const grid = byId('evidence-grid');
    const comparison = state.comparison;
    const candidateSignals = getSignals(comparison.candidate.profile);
    const benchmarkSignals = getSignals(comparison.benchmark.profile);
    const candidateName = comparison.candidate.profile.name;
    const benchmarkName = comparison.benchmark.profile.name;

    grid.innerHTML = '';

    EVIDENCE_ITEMS.forEach((item) => {
      const candidateValue = Number(candidateSignals[item.key] || 0);
      const benchmarkValue = Number(benchmarkSignals[item.key] || 0);
      const candidateWins = item.higherIsBetter ? candidateValue >= benchmarkValue : candidateValue <= benchmarkValue;
      const maxValue = Math.max(candidateValue, benchmarkValue, 1);
      const card = document.createElement('article');
      card.className = 'evidence-card';
      card.innerHTML = `
        <div class="evidence-header">
          <div class="evidence-label">${escapeHtml(item.label)}</div>
          <div class="evidence-rule">${item.higherIsBetter ? 'Higher is better' : 'Lower is better'}</div>
        </div>
        <div class="evidence-bars">
          <div class="evidence-bar-row ${candidateWins ? 'winner' : ''}">
            <span>${escapeHtml(candidateName)}</span>
            <div class="evidence-track">
              <div class="evidence-fill candidate" style="width:${Math.max(8, Math.round((candidateValue / maxValue) * 100))}%"></div>
            </div>
            <strong>${escapeHtml(formatEvidenceValue(item.key, candidateValue))}</strong>
          </div>
          <div class="evidence-bar-row ${candidateWins ? '' : 'winner'}">
            <span>${escapeHtml(benchmarkName)}</span>
            <div class="evidence-track">
              <div class="evidence-fill benchmark" style="width:${Math.max(8, Math.round((benchmarkValue / maxValue) * 100))}%"></div>
            </div>
            <strong>${escapeHtml(formatEvidenceValue(item.key, benchmarkValue))}</strong>
          </div>
        </div>
        <p class="evidence-note">${escapeHtml(evidenceComparisonNote(item, candidateValue, benchmarkValue, candidateName, benchmarkName))}</p>
        ${renderEvidenceSourceChips(item.key)}
      `;
      grid.appendChild(card);
    });
  }

  function renderTrendGrid() {
    const trendGrid = byId('trend-grid');
    const comparison = state.comparison;
    const candidateProfile = comparison.candidate.profile;
    trendGrid.innerHTML = '';

    if (!candidateProfile.trend || !candidateProfile.trend.length) {
      setText('trend-summary', `There is no separate recent-change card for ${candidateProfile.name} in the current local export.`);
      return;
    }

    if (comparison.hasPriorLens) {
      setText('trend-summary', `Because reverse comparison is active, this trend view now follows ${candidateProfile.name} as the current focus area.`);
    } else {
      setText('trend-summary', `Here is a plain-language look at what changed recently in ${candidateProfile.name}.`);
    }

    candidateProfile.trend.forEach((item) => {
      const tone = trendTone(item);
      const volumes = parseTrendVolumes(item);
      const maxVolume = volumes ? Math.max(volumes.recent, volumes.prior, 1) : 0;
      const card = document.createElement('div');
      card.className = `trend-item ${tone}`;
      card.innerHTML = `
        <div class="trend-top">
          <div class="trend-label">${escapeHtml(humanTrendLabel(item.label))}</div>
          <div class="trend-value">${escapeHtml(trendValueText(item))}</div>
        </div>
        ${volumes ? `
          <div class="trend-chart">
            <div class="trend-chart-row">
              <span>Recent</span>
              <div class="trend-chart-track">
                <div class="trend-chart-fill recent" style="width:${Math.max(8, Math.round((volumes.recent / maxVolume) * 100))}%"></div>
              </div>
              <strong>${escapeHtml(formatNumber(volumes.recent))}</strong>
            </div>
            <div class="trend-chart-row">
              <span>Prior</span>
              <div class="trend-chart-track">
                <div class="trend-chart-fill prior" style="width:${Math.max(8, Math.round((volumes.prior / maxVolume) * 100))}%"></div>
              </div>
              <strong>${escapeHtml(formatNumber(volumes.prior))}</strong>
            </div>
          </div>
        ` : ''}
        <p>${escapeHtml(trendExplanation(item))}</p>
        <small>${escapeHtml(item.period)}. ${escapeHtml(item.detail)}</small>
      `;
      trendGrid.appendChild(card);
    });
  }

  function renderDecisionSnapshot() {
    setText('snapshot-business', state.businessMeta ? state.businessMeta.name : 'Not selected');
    setText('snapshot-benchmark-mode', BENCHMARK_MODE_LABELS[state.benchmarkMode]);
    setText('snapshot-drivers', topDriverNames(2).length ? topDriverNames(2).join(' and ') : 'They will appear here');

    if (!state.comparison) {
      setText('winner-badge', 'Recommendation');
      if (byId('result-swap-note')) {
        setText('result-swap-note', 'Reverse comparison keeps the evidence fixed, but switches the decision lens.');
      }
      setText('winner-title', 'Choose two areas first');
      setText('winner-summary', 'Your decision read will appear here after the comparison runs.');
      setText('comparison-question', 'Choose two areas first to frame the right comparison question.');
      setText('result-tradeoff', 'Tradeoffs between the two areas will appear here after the comparison runs.');
      byId('winner-tags').innerHTML = '';
      setText('candidate-score-role', 'Area in focus');
      setText('benchmark-score-role', 'Comparison area');
      setText('candidate-legend-label', 'Area in focus');
      setText('benchmark-legend-label', 'Comparison area');
      setText('candidate-score-name', 'No area yet');
      setText('candidate-total', '0');
      setText('candidate-score-label', 'Choose two areas');
      setText('candidate-score-note', 'This score card will fill in after the first comparison.');
      setText('benchmark-score-name', 'No comparison yet');
      setText('benchmark-total', '0');
      setText('benchmark-score-label', 'Waiting for a matchup');
      setText('benchmark-score-note', 'Pick a benchmark so MONTYPICK can show the other side of the case.');
      setText('score-bridge-gap', '0');
      setText('score-bridge-caption', 'Run the comparison to see how much separation there is between the two areas.');
      setText('snapshot-gap', '0');
      setText('snapshot-area', 'No recommendation yet');
      setText('snapshot-brief', 'Run the comparison to see how the current candidate stacks up against the benchmark.');
      setText('score-gap-note', 'Run a comparison to see how meaningful the separation is between the two options.');
      setText('trend-summary', 'Recent changes will appear here after the comparison runs.');
      byId('score-grid').innerHTML = '';
      byId('why-insights').innerHTML = '';
      byId('next-steps').innerHTML = '';
      byId('evidence-grid').innerHTML = '';
      byId('trend-grid').innerHTML = '';
      if (byId('reverse-status')) {
        byId('reverse-status').classList.add('hidden');
      }
      if (byId('improvement-box')) {
        byId('improvement-box').style.display = 'none';
        byId('improvement-box').innerHTML = '';
      }
      byId('step-3').classList.remove('reverse-active');
      renderScoreModel();
      renderVisualDashboard();
      return;
    }

    const comparison = state.comparison;
    const candidate = comparison.candidate;
    const benchmark = comparison.benchmark;
    const gap = comparisonGap(comparison);

    setText('score-bridge-gap', gap === 0 ? 'Tie' : gap);
    if (gap === 0) {
      setText('score-bridge-caption', 'The rounded scores are tied, so the final decision may come down to the exact site, lease terms, or block-level feel.');
    } else if (comparison.candidateLeads) {
      setText('score-bridge-caption', `${candidate.profile.name} is ahead in this comparison. The larger the separation, the easier the recommendation is to defend.`);
    } else {
      setText('score-bridge-caption', `${candidate.profile.name} is behind in this comparison. This shows the distance it would need to close against ${benchmark.profile.name}.`);
    }
    setText('snapshot-gap', gap === 0 ? 'Tie' : gap);
    setText('snapshot-area', candidate.profile.name);
    if (gap === 0) {
      setText('snapshot-brief', `${candidate.profile.name} and ${benchmark.profile.name} are tied on rounded scores, so this is a genuine close call where the exact site may decide it.`);
    } else if (comparison.candidateLeads) {
      setText('snapshot-brief', comparison.hasPriorLens ? `${candidate.profile.name} is now the focus area and leads ${benchmark.profile.name} by ${gap} point${gap === 1 ? '' : 's'}. This view helps explain why the flipped candidate has the stronger case.` : `${candidate.profile.name} leads ${benchmark.profile.name} by ${gap} point${gap === 1 ? '' : 's'} from the current candidate perspective.`);
    } else {
      setText('snapshot-brief', comparison.hasPriorLens ? `${candidate.profile.name} is now the focus area but trails ${benchmark.profile.name} by ${gap} point${gap === 1 ? '' : 's'}. This view shows what is still missing from its case.` : `${candidate.profile.name} trails ${benchmark.profile.name} by ${gap} point${gap === 1 ? '' : 's'} from the current candidate perspective.`);
    }
    setText('score-gap-note', `${gapMeaning(gap)} ${comparison.candidateLeads ? `${candidate.profile.name} currently holds the lead in this comparison.` : `${candidate.profile.name} is currently behind in this comparison.`}`);
    byId('step-3').classList.toggle('reverse-active', reverseLensVisible(comparison));
    renderScoreModel();
    renderVisualDashboard();
  }

  function renderComparison() {
    const comparison = state.comparison;
    const candidate = comparison.candidate;
    const benchmark = comparison.benchmark;

    const showReverseLens = reverseLensVisible(comparison);
    setText('winner-badge', showReverseLens ? 'Reverse lens' : 'Comparison read');
    if (byId('reverse-status')) {
      if (showReverseLens) {
        byId('reverse-status').classList.remove('hidden');
        setText('reverse-status', `Reverse comparison active: ${candidate.profile.name} is now the focus`);
      } else {
        byId('reverse-status').classList.add('hidden');
      }
    }
    setText('comparison-question', comparisonQuestionText(comparison));
    setText('winner-title', candidateDecisionTitle(comparison));
    setText('winner-summary', candidateDecisionSummary(comparison));
    setText('result-tradeoff', tradeoffText(comparison));
    if (byId('result-swap-note')) {
      setText('result-swap-note', swapMeaningText());
    }

    byId('winner-tags').innerHTML = `<span>In focus: ${escapeHtml(candidate.profile.name)}</span><span>Compared with: ${escapeHtml(benchmark.profile.name)}</span><span>${escapeHtml(showReverseLens ? 'Reverse perspective' : 'Current perspective')}</span>`;

    setText('candidate-score-role', 'Area in focus');
    setText('benchmark-score-role', 'Comparison area');
    setText('candidate-legend-label', `${candidate.profile.name} - in focus`);
    setText('benchmark-legend-label', `${benchmark.profile.name} - comparison`);

    setText('candidate-score-name', candidate.profile.name);
    setText('candidate-total', `${candidate.score.total}`);
    setText('candidate-score-label', scoreLabel(candidate.score.total));
    setText('candidate-score-note', scoreNote(candidate.score.total, candidate.profile));

    setText('benchmark-score-name', benchmark.profile.name);
    setText('benchmark-total', `${benchmark.score.total}`);
    setText('benchmark-score-label', scoreLabel(benchmark.score.total));
    setText('benchmark-score-note', scoreNote(benchmark.score.total, benchmark.profile));

    syncSwapButtons(candidate.profile, benchmark.profile);
    renderMetricCards(comparison.deltas);
    renderInsights();
    renderNextSteps();
    renderEvidenceGrid();
    renderTrendGrid();
    renderDecisionSnapshot();

    clearChat();
    addBotMessage(`Comparison ready. ${candidate.profile.name} is now the area in focus and ${benchmark.profile.name} is the comparison side. Ask what is driving the gap, what tradeoff matters most, or what would need to improve for the other area to compete.`);
  }

  function calculateComparison() {
    state.comparison = buildComparison();
    state.hasCompletedComparison = true;
    renderComparison();
  }

  function clearChat() {
    byId('chat-log').innerHTML = '';
  }

  function addChatBubble(text, type) {
    const bubble = document.createElement('div');
    bubble.className = `chat-bubble ${type}`;
    bubble.textContent = text;
    byId('chat-log').appendChild(bubble);
    byId('chat-log').scrollTop = byId('chat-log').scrollHeight;
  }

  function addBotMessage(text) {
    addChatBubble(text, 'bot');
  }

  function addUserMessage(text) {
    addChatBubble(text, 'user');
  }

    function answerQuestion(question) {
    if (!state.comparison) {
      return 'Run the comparison first, then I can explain the result in plain language.';
    }

    const q = String(question || '').toLowerCase();
    const comparison = state.comparison;
    const candidate = comparison.candidate.profile;
    const benchmark = comparison.benchmark.profile;
    const gap = comparisonGap(comparison);
    const dominant = strongestGapMetric(comparison);
    const candidateCaution = weakestMetricKey(candidate);

    if (q.includes('why') || q.includes('win')) {
      return `${candidateDecisionSummary(comparison)} ${tradeoffText(comparison)} ${benchmarkScenarioText(comparison)}`;
    }

    if (q.includes('changed') || q.includes('trend')) {
      if (!candidate.trend || !candidate.trend.length) {
        return `There is no separate recent-change summary for ${candidate.name} in the current local export.`;
      }
      return candidate.trend.map((item) => `${humanTrendLabel(item.label)}: ${trendExplanation(item)}`).join(' ');
    }

    if (q.includes('next') || q.includes('check') || q.includes('validate')) {
      return `${dueDiligenceText(candidateCaution, candidate, benchmark)} ${businessSpecificCheck(candidate, benchmark)} ${benchmarkScenarioText(comparison)}`;
    }

    if (q.includes('score') || q.includes('100') || q.includes('uneven') || q.includes('mixed')) {
      return `This is not a school grade or a city average. It is a 0 to 100 fit score built from five local signals, weighted for the business type you chose. ${gapMeaning(gap)} ${comparison.candidateLeads ? `${candidate.name} currently holds the lead in this comparison.` : `${candidate.name} is currently behind in this comparison.`} ${dominant ? `The clearest separation is ${METRIC_META[dominant.metric].title.toLowerCase()}.` : ''}`.trim();
    }

    if (q.includes('swap') || q.includes('reverse')) {
      return `${swapMeaningText()} Right now the focus area is ${candidate.name} and the benchmark is ${benchmark.name}.`;
    }

    if (q.includes('data') || q.includes('source') || q.includes('dataset')) {
      return 'The recommendation uses official City of Montgomery open data behind the scenes. If you want the source list, open the data section in step one.';
    }

    return `${comparisonQuestionText(comparison)} ${candidateDecisionSummary(comparison)} ${benchmarkScenarioText(comparison)}`;
  }
function handleChatSubmit() {
    const input = byId('chat-input');
    const question = input.value.trim();
    if (!question) {
      return;
    }

    addUserMessage(question);
    addBotMessage(answerQuestion(question));
    input.value = '';
  }

  function bindChat() {
    queryAll('.quick-question').forEach((button) => {
      button.addEventListener('click', () => {
        byId('chat-input').value = button.getAttribute('data-question');
        handleChatSubmit();
      });
    });

    byId('send-chat').addEventListener('click', () => {
      handleChatSubmit();
    });

    byId('chat-input').addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        handleChatSubmit();
      }
    });
  }

  function resetAll() {
    state.currentStep = 1;
    state.businessKey = null;
    state.businessMeta = null;
    state.selectionMode = 'candidate';
    state.benchmarkMode = 'manual';
    state.candidateKey = null;
    state.manualBenchmarkKey = null;
    state.reverseComparisonActive = false;
    clearComputedComparison();

    queryAll('.business-card').forEach((card) => {
      card.classList.remove('is-selected');
      card.setAttribute('aria-pressed', 'false');
    });

    byId('step-1-next').disabled = true;
    byId('chat-input').value = '';
    setSelectionMode('candidate');
    renderBusinessHelp();
    renderSidebarSnapshot();
    syncStep2();
    clearChat();
    addBotMessage('Pick your business, choose two areas, and I will explain the result in simple terms.');
    showStep(1);
  }

  async function init() {
    try {
      if (DATA_SERVICE && typeof DATA_SERVICE.loadAppData === 'function') {
        const payload = await DATA_SERVICE.loadAppData(window.MONTY_DATA || {});
        setData(payload.appData);
        window.MONTY_DATA = payload.appData;
        state.dataMode = payload.mode || 'snapshot';
        state.dataLastUpdated = payload.lastUpdated || payload.appData.referenceDate || null;
        state.dataCachedAt = payload.cachedAt || null;
        state.cityLimit = payload.cityLimit || null;
      } else {
        setData(window.MONTY_DATA || {});
        state.dataMode = 'snapshot';
        state.dataLastUpdated = DATA.referenceDate || null;
        state.cityLimit = null;
      }
    } catch (error) {
      setData(window.MONTY_DATA || {});
      state.dataMode = 'snapshot';
      state.dataLastUpdated = DATA.referenceDate || null;
      state.cityLimit = null;
    }

    if (!DATA || !getAreaKeys().length) {
      document.body.innerHTML = '<main style="padding:32px;font-family:sans-serif">MONTYPICK could not load its local data files. Check <code>data/montgomery-data.js</code>.</main>';
      return;
    }

    hydrateTopLevelContent();
    renderBusinessCards();
    bindNavigation();
    bindMapHotspots();
    bindChat();
    setSelectionMode('candidate');
    syncStep2();
    clearChat();
    addBotMessage(`Pick your business, choose two areas, and I will explain the result in simple terms. ${dataModeLabel()} is active right now.`);
    showStep(1);
  }

  init();
})();





























































