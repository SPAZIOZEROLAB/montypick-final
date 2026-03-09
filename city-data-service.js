(() => {
  'use strict';

  const PORTAL_URL = 'https://opendata.montgomeryal.gov/';
  const CACHE_KEY = 'montypick-city-data-v2';
  const REQUEST_TIMEOUT_MS = 6000;
  const PAGE_SIZE = 2000;
  const CITY_LIMIT_URL = 'https://services7.arcgis.com/xNUwUjOJqYE54USz/arcgis/rest/services/City_Limit/FeatureServer/0';
  const DATASET_REGISTRY = {
    visits: {
      label: 'Most Visited Locations',
      local_file: 'montgomery_business.json',
      portalUrl: 'https://opendata.montgomeryal.gov/datasets/dda20bc709e6408cbc7c39a083748d3b_0/about',
      apiUrl: 'https://services7.arcgis.com/xNUwUjOJqYE54USz/arcgis/rest/services/Most_Visited_Locations/FeatureServer/0',
      fieldsUsed: ['Name', 'Category_Group', 'Category', 'Address', 'F__of_Visits', 'y', 'x'],
      scoringCopy: 'Feeds business activity and business fit through tracked destinations, visit volume, and category diversity.'
    },
    traffic: {
      label: 'Traffic Engineering Key Performance Indicators',
      local_file: 'montgomery_permits.json',
      portalUrl: 'https://opendata.montgomeryal.gov/datasets/d3d91850fa6c4d85a5234b3f72fe2d2b_0/about',
      apiUrl: 'https://services7.arcgis.com/xNUwUjOJqYE54USz/arcgis/rest/services/Traffic_Engineering_Key_Performance_Indicators/FeatureServer/0',
      fieldsUsed: ['Month', 'Miles_of_Roadway_Markings_Insta', 'Previous_Year___Miles_of_Roadwa', 'New_Traffic_Signs_Installed', 'Traffic_Signs_Repaired', 'Street_Light_Fixtures_Repaired'],
      scoringCopy: 'Adds city-service momentum signals that feed the local growth side of the score.'
    },
    received311ServiceRequests: {
      label: 'Received 311 Service Requests',
      local_file: 'montgomery_service_requests.json',
      portalUrl: 'https://opendata.montgomeryal.gov/datasets/46a3ffb5bd244363a6f90bc17a37ea7e_0/about',
      apiUrl: 'https://gis.montgomeryal.gov/server/rest/services/HostedDatasets/Received_311_Service_Request/MapServer/0',
      fieldsUsed: ['Request_ID', 'Create_Date', 'Department', 'Request_Type', 'Address', 'District', 'Status', 'Close_Date', 'Latitude', 'Longitude'],
      scoringCopy: 'Open 311 service requests near this area. Lower is usually better because it can suggest less day-to-day friction around the location. This is one signal in the score, not the whole decision.'
    },
    nuisance: {
      label: 'Environmental Nuisance (Old)',
      local_file: 'montgomery_nuisance.json',
      portalUrl: 'https://opendata.montgomeryal.gov/datasets/3cb0d131f2f54f15b92cda56fc0fde22_0/about',
      apiUrl: 'https://services7.arcgis.com/xNUwUjOJqYE54USz/arcgis/rest/services/Environmental_Nuisance/FeatureServer/0',
      fieldsUsed: ['Offense_No', 'Address', 'Source_Date', 'Type'],
      scoringCopy: 'Adds older nuisance context that helps explain local conditions around the area.'
    },
    food: {
      label: 'Food Scores',
      local_file: 'montgomery_health.json',
      portalUrl: 'https://opendata.montgomeryal.gov/datasets/e9c926feae0444cc88d83a378e7526b9_0/about',
      apiUrl: 'https://services7.arcgis.com/xNUwUjOJqYE54USz/arcgis/rest/services/Food_Scoring/FeatureServer/0',
      fieldsUsed: ['Establishment', 'Address', 'Date', 'Score_1'],
      scoringCopy: 'Improves local conditions and business fit through food inspection quality and food-serving density.'
    },
    parks: {
      label: 'Park and Trail',
      local_file: 'montgomery_parks.json',
      portalUrl: 'https://opendata.montgomeryal.gov/datasets/3a030d87c47d490ca32e72a963a3d0c0_0/about',
      apiUrl: 'https://services7.arcgis.com/xNUwUjOJqYE54USz/arcgis/rest/services/Park_and_Trail/FeatureServer/0',
      fieldsUsed: ['FACILITYID', 'FULLADDR', 'PARKURL', 'PLAYGROUND', 'RESTROOM', 'PICNIC', 'X', 'Y'],
      scoringCopy: 'Adds amenity access and neighborhood quality signals into local growth and business fit.'
    }
  };

  const AREA_LOCATOR_POINTS = {
    'west-montgomery': { key: 'west-montgomery', name: 'West Montgomery', lat: 32.337, lon: -86.3565 },
    downtown: { key: 'downtown', name: 'Downtown', lat: 32.374, lon: -86.303 },
    midtown: { key: 'midtown', name: 'Midtown', lat: 32.3685, lon: -86.2535 },
    eastchase: { key: 'eastchase', name: 'EastChase', lat: 32.355, lon: -86.1665 },
    cloverdale: { key: 'cloverdale', name: 'Cloverdale', lat: 32.3565, lon: -86.2865 },
    'garden-district': { key: 'garden-district', name: 'Garden District', lat: 32.3395, lon: -86.285 }
  };

  const OFFICIAL_SOURCES = Object.entries(DATASET_REGISTRY).map(([key, dataset]) => ({
    key,
    local_file: dataset.local_file,
    dataset_name: dataset.label,
    source_url: dataset.portalUrl,
    api_url: dataset.apiUrl,
    fields_used: dataset.fieldsUsed.slice(),
    how_it_affects_scoring: dataset.scoringCopy
  }));

  function formatIsoDate(date) {
    if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
      return null;
    }
    return date.toISOString().slice(0, 10);
  }

  function parseDateValue(value) {
    if (value === null || value === undefined || value === '') {
      return null;
    }
    if (value instanceof Date) {
      return Number.isNaN(value.getTime()) ? null : value;
    }
    if (typeof value === 'number') {
      const date = new Date(value);
      return Number.isNaN(date.getTime()) ? null : date;
    }
    if (typeof value === 'string') {
      const trimmed = value.trim();
      if (!trimmed) {
        return null;
      }
      const normalized = /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? `${trimmed}T00:00:00Z` : trimmed;
      const date = new Date(normalized);
      return Number.isNaN(date.getTime()) ? null : date;
    }
    return null;
  }

  function parseDouble(value) {
    if (value === null || value === undefined || value === '') {
      return null;
    }
    const numeric = Number(value);
    return Number.isFinite(numeric) ? numeric : null;
  }

  function clone(value) {
    return value ? JSON.parse(JSON.stringify(value)) : value;
  }

  function escapeWhereValue(value) {
    return String(value).replace(/'/g, "''");
  }

  async function fetchJsonWithTimeout(url, options = {}, timeoutMs = REQUEST_TIMEOUT_MS) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
          ...(options.headers || {})
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      return await response.json();
    } finally {
      window.clearTimeout(timer);
    }
  }

  async function queryCount(serviceUrl, where) {
    const url = `${serviceUrl}/query?where=${encodeURIComponent(where || '1=1')}&returnCountOnly=true&f=json`;
    const payload = await fetchJsonWithTimeout(url);
    return Number(payload.count || 0);
  }

  async function queryFeatures(serviceUrl, { where = '1=1', outFields = '*', pageSize = PAGE_SIZE, orderBy = 'OBJECTID ASC' } = {}) {
    const count = await queryCount(serviceUrl, where);
    if (!count) {
      return [];
    }

    const requests = [];
    for (let offset = 0; offset < count; offset += pageSize) {
      const url = `${serviceUrl}/query?where=${encodeURIComponent(where)}&outFields=${encodeURIComponent(outFields)}&returnGeometry=false&f=json&resultOffset=${offset}&resultRecordCount=${pageSize}&orderByFields=${encodeURIComponent(orderBy)}`;
      requests.push(fetchJsonWithTimeout(url).then((payload) => (payload.features || []).map((feature) => feature.attributes || feature)));
    }

    const pages = await Promise.all(requests);
    return pages.flat();
  }

  async function queryMaxDate(serviceUrl, fieldName) {
    const stats = encodeURIComponent(JSON.stringify([
      {
        statisticType: 'max',
        onStatisticField: fieldName,
        outStatisticFieldName: 'max_date'
      }
    ]));
    const url = `${serviceUrl}/query?where=1%3D1&outStatistics=${stats}&f=json`;
    const payload = await fetchJsonWithTimeout(url);
    const raw = payload && payload.features && payload.features[0] && payload.features[0].attributes
      ? payload.features[0].attributes.max_date
      : null;
    return parseDateValue(raw);
  }

  async function querySimplifiedCityLimit() {
    const url = `${CITY_LIMIT_URL}/query?where=1%3D1&outFields=Municipali&returnGeometry=true&f=geojson&maxAllowableOffset=0.001`;
    const payload = await fetchJsonWithTimeout(url);
    return payload && payload.features && payload.features.length ? payload : null;
  }

  function normalizeText(values) {
    return values
      .filter(Boolean)
      .map((value) => String(value).toLowerCase())
      .join(' ')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  }

  function getAreaKey({ name = '', address = '', latitude = NaN, longitude = NaN } = {}) {
    const text = normalizeText([name, address]);

    if (/eastchase|chantilly|berryhill|taylor rd|east dr|eastchase loop|vaughn rd|vaughn road|chase corner/.test(text)) {
      return 'eastchase';
    }

    if (/mobile hwy|mobile rd|selma hwy|old selma rd|hyundai|maxwell|day st|west south blvd|w south blvd|airbase|gibbons|base camp|patton ave|wasden ln|industrial school/.test(text)) {
      return 'west-montgomery';
    }

    if (/commerce st|coosa st|tallapoosa|court st|dexter|monroe|union st|ripley|perry st|madison ave|jackson st|adams ave|bibb st|lawrence st|catoma|convention center/.test(text)) {
      return 'downtown';
    }

    if (/cloverdale|fairview ave|e fairview|narrow lane|woodley rd|felder|buckingham|museum dr/.test(text)) {
      return 'cloverdale';
    }

    if (/garden district|norman bridge|federal dr|carter hill|country club|south hull|hall st|ross st|south court st|gardendale/.test(text)) {
      return 'garden-district';
    }

    if (/eastern blvd|eastern bypass|atlanta hwy|zelda rd|perry hill|coliseum blvd|eastdale|ann st|troy hwy|bell rd|burbank/.test(text)) {
      return 'midtown';
    }

    if (Number.isFinite(longitude)) {
      if (longitude >= -86.205) {
        return 'eastchase';
      }
      if (longitude <= -86.33) {
        return 'west-montgomery';
      }
      if (longitude <= -86.295 && latitude >= 32.367) {
        return 'downtown';
      }
      if (longitude <= -86.272 && latitude <= 32.352) {
        return 'cloverdale';
      }
      if (longitude <= -86.258 && latitude < 32.347) {
        return 'garden-district';
      }
      return 'midtown';
    }

    return 'midtown';
  }

  function clampScore(value) {
    return Math.max(0, Math.min(100, Math.round(value)));
  }

  function normalizeRange(valueMap, invert) {
    const keys = Object.keys(valueMap);
    const values = keys.map((key) => Number(valueMap[key] || 0));
    const min = Math.min(...values);
    const max = Math.max(...values);
    const normalized = {};

    keys.forEach((key) => {
      const value = Number(valueMap[key] || 0);
      let score = max === min ? 50 : ((value - min) / (max - min)) * 100;
      if (invert) {
        score = 100 - score;
      }
      normalized[key] = clampScore(score);
    });

    return normalized;
  }

  function buildAreaStats() {
    return Object.keys(AREA_LOCATOR_POINTS).reduce((acc, areaKey) => {
      acc[areaKey] = {
        key: areaKey,
        name: AREA_LOCATOR_POINTS[areaKey].name,
        poiCount: 0,
        totalVisits: 0,
        visitsPerPoi: 0,
        foodCount: 0,
        foodScoreSum: 0,
        recentFoodCount: 0,
        previousFoodCount: 0,
        recentFoodScoreSum: 0,
        previousFoodScoreSum: 0,
        parksCount: 0,
        parkAmenityScore: 0,
        recentViolationCount: 0,
        previousViolationCount: 0,
        openViolationCount: 0,
        totalViolationCount: 0,
        recentNuisanceCount: 0,
        previousNuisanceCount: 0,
        totalNuisanceCount: 0,
        categoryGroups: new Set(),
        topAnchors: [],
        sampleViolations: []
      };
      return acc;
    }, {});
  }

  function createTrendItem(label, delta, period, detail) {
    return { label, delta, period, detail };
  }

  function sourceManifest() {
    return OFFICIAL_SOURCES.map((source) => ({
      local_file: source.local_file,
      dataset_name: source.dataset_name,
      source_url: source.source_url,
      api_url: source.api_url,
      fields_used: source.fields_used.slice(),
      how_it_affects_scoring: source.how_it_affects_scoring
    }));
  }

  function buildAppDataFromDatasets(rawDatasets) {
    const areaStats = buildAreaStats();
    const trafficRecords = rawDatasets.traffic.slice().sort((a, b) => String(a.Month || '').localeCompare(String(b.Month || '')));

    const latestFoodDate = rawDatasets.food.reduce((latest, row) => {
      const value = parseDateValue(row.Date);
      return value && (!latest || value > latest) ? value : latest;
    }, null);
    const latestServiceRequestDate = rawDatasets.received311ServiceRequests.reduce((latest, row) => {
      const value = parseDateValue(row.Create_Date);
      return value && (!latest || value > latest) ? value : latest;
    }, null);
    const latestNuisanceDate = rawDatasets.nuisance.reduce((latest, row) => {
      const value = parseDateValue(row.Source_Date);
      return value && (!latest || value > latest) ? value : latest;
    }, null);
    const referenceDate = [latestFoodDate, latestServiceRequestDate, latestNuisanceDate].filter(Boolean).sort((a, b) => a - b).pop() || new Date();
    const recentWindowStart = new Date(referenceDate.getTime() - (120 * 24 * 60 * 60 * 1000));
    const previousWindowStart = new Date(referenceDate.getTime() - (240 * 24 * 60 * 60 * 1000));

    rawDatasets.visits.forEach((row) => {
      const lat = parseDouble(row.y);
      const lon = parseDouble(row.x);
      const visits = parseDouble(row.F__of_Visits) || 0;
      const areaKey = getAreaKey({
        name: row.Name,
        address: row.Address,
        latitude: lat,
        longitude: lon
      });
      const stats = areaStats[areaKey];
      stats.poiCount += 1;
      stats.totalVisits += visits;
      if (row.Category_Group) {
        stats.categoryGroups.add(row.Category_Group);
      }
      stats.topAnchors.push({
        name: row.Name,
        visits: Math.round(visits),
        category: row.Category
      });
    });

    rawDatasets.food.forEach((row) => {
      const date = parseDateValue(row.Date);
      const score = parseDouble(row.Score_1);
      const areaKey = getAreaKey({
        name: row.Establishment,
        address: row.Address || row.Capital
      });
      const stats = areaStats[areaKey];
      stats.foodCount += 1;
      if (score !== null) {
        stats.foodScoreSum += score;
      }
      if (date && date >= recentWindowStart) {
        stats.recentFoodCount += 1;
        if (score !== null) {
          stats.recentFoodScoreSum += score;
        }
      } else if (date && date >= previousWindowStart) {
        stats.previousFoodCount += 1;
        if (score !== null) {
          stats.previousFoodScoreSum += score;
        }
      }
    });

    rawDatasets.parks.forEach((row) => {
      const lat = parseDouble(row.Y);
      const lon = parseDouble(row.X);
      const areaKey = getAreaKey({
        name: row.FACILITYID,
        address: row.FULLADDR,
        latitude: lat,
        longitude: lon
      });
      const stats = areaStats[areaKey];
      let parkAmenityScore = 0;
      ['RESTROOM', 'PLAYGROUND', 'PICNIC', 'HIKING', 'BASKETBALL', 'TENNIS'].forEach((field) => {
        if (String(row[field] || '').toUpperCase() === 'Y') {
          parkAmenityScore += 1;
        }
      });
      stats.parksCount += 1;
      stats.parkAmenityScore += parkAmenityScore;
    });

    const combinedComplianceEvents = [];

    rawDatasets.received311ServiceRequests.forEach((row) => {
      const date = parseDateValue(row.Create_Date);
      const areaKey = getAreaKey({
        address: row.Address,
        latitude: parseDouble(row.Latitude),
        longitude: parseDouble(row.Longitude)
      });
      const stats = areaStats[areaKey];
      const status = String(row.Status || '').trim().toUpperCase();

      stats.totalViolationCount += 1;
      if (status !== 'CLOSED') {
        stats.openViolationCount += 1;
      }

      if (date && date >= recentWindowStart) {
        stats.recentViolationCount += 1;
      } else if (date && date >= previousWindowStart) {
        stats.previousViolationCount += 1;
      }

      combinedComplianceEvents.push({
        source: 'Received 311 Service Requests',
        offenseNumber: row.Request_ID,
        address: row.Address,
        caseDate: formatIsoDate(date),
        caseType: row.Request_Type,
        caseStatus: row.Status,
        councilDistrict: row.District,
        areaKey
      });
    });

    rawDatasets.nuisance.forEach((row) => {
      const date = parseDateValue(row.Source_Date);
      const areaKey = getAreaKey({ address: row.Address });
      const stats = areaStats[areaKey];

      stats.totalNuisanceCount += 1;
      if (date && date >= recentWindowStart) {
        stats.recentNuisanceCount += 1;
      } else if (date && date >= previousWindowStart) {
        stats.previousNuisanceCount += 1;
      }

      combinedComplianceEvents.push({
        source: 'Environmental Nuisance',
        offenseNumber: row.Offense_No,
        address: row.Address,
        caseDate: formatIsoDate(date),
        caseType: row.Type,
        caseStatus: 'Open',
        councilDistrict: null,
        areaKey
      });
    });

    combinedComplianceEvents
      .slice()
      .sort((a, b) => String(b.caseDate || '').localeCompare(String(a.caseDate || '')))
      .forEach((record) => {
        const stats = areaStats[record.areaKey];
        if (stats.sampleViolations.length < 3) {
          stats.sampleViolations.push(record);
        }
      });

    Object.keys(areaStats).forEach((areaKey) => {
      areaStats[areaKey].topAnchors = areaStats[areaKey].topAnchors
        .slice()
        .sort((a, b) => Number(b.visits || 0) - Number(a.visits || 0))
        .slice(0, 3);
    });

    const latestTraffic = trafficRecords[trafficRecords.length - 1] || {};
    const currentMarkings = parseDouble(latestTraffic.Miles_of_Roadway_Markings_Insta) || 0;
    const previousMarkings = parseDouble(latestTraffic.Previous_Year___Miles_of_Roadwa) || 0;
    const cityTrafficMomentum = previousMarkings > 0
      ? ((currentMarkings - previousMarkings) / previousMarkings) * 100
      : 0;
    const cityTrafficScore = clampScore(50 + (cityTrafficMomentum * 4));

    const businessRaw = {};
    const growthRaw = {};
    const safetyRaw = {};
    const frictionRaw = {};
    const fitRaw = {};

    Object.keys(areaStats).forEach((areaKey) => {
      const stats = areaStats[areaKey];
      stats.visitsPerPoi = stats.poiCount > 0 ? Number((stats.totalVisits / stats.poiCount).toFixed(2)) : 0;
      stats.averageFoodScore = Number(((stats.foodCount > 0 ? stats.foodScoreSum / stats.foodCount : 90)).toFixed(1));
      stats.recentFoodAverage = Number(((stats.recentFoodCount > 0 ? stats.recentFoodScoreSum / stats.recentFoodCount : stats.averageFoodScore)).toFixed(1));
      stats.previousFoodAverage = Number(((stats.previousFoodCount > 0 ? stats.previousFoodScoreSum / stats.previousFoodCount : stats.averageFoodScore)).toFixed(1));
      stats.categoryDiversity = stats.categoryGroups.size;

      businessRaw[areaKey] = (Math.log10(stats.totalVisits + 1) * 0.7) + (stats.poiCount * 0.2) + (stats.categoryDiversity * 0.6);
      growthRaw[areaKey] = (stats.foodCount * 0.45) + (stats.parksCount * 1.2) + (stats.parkAmenityScore * 0.9) + (stats.poiCount * 0.25) + (cityTrafficScore * 0.18);
      safetyRaw[areaKey] = (stats.averageFoodScore * 1.4) - (stats.recentViolationCount * 0.35) - (stats.recentNuisanceCount * 0.8);
      frictionRaw[areaKey] = (stats.openViolationCount * 0.7) + (stats.totalNuisanceCount * 0.5) + (stats.totalViolationCount * 0.04);
      fitRaw[areaKey] = (stats.averageFoodScore * 0.9) + (stats.visitsPerPoi * 0.00022) + (stats.categoryDiversity * 3.2) + (stats.parkAmenityScore * 1.1);
    });

    const businessScores = normalizeRange(businessRaw, false);
    const growthScores = normalizeRange(growthRaw, false);
    const safetyScores = normalizeRange(safetyRaw, false);
    const frictionScores = normalizeRange(frictionRaw, true);
    const fitScores = normalizeRange(fitRaw, false);

    const metricLabels = {
      businessActivity: 'business activity',
      developmentGrowth: 'development growth',
      safetyIndex: 'local conditions',
      regulatoryFriction: 'ease of operating',
      commercialFit: 'business fit'
    };

    const areas = {};
    Object.keys(areaStats).forEach((areaKey) => {
      const stats = areaStats[areaKey];
      const metrics = {
        businessActivity: businessScores[areaKey],
        developmentGrowth: growthScores[areaKey],
        safetyIndex: safetyScores[areaKey],
        regulatoryFriction: frictionScores[areaKey],
        commercialFit: fitScores[areaKey]
      };
      const sortedMetrics = Object.entries(metrics).sort((a, b) => b[1] - a[1]);
      const topMetric = sortedMetrics[0];
      const secondMetric = sortedMetrics[1];
      const bottomMetric = sortedMetrics[sortedMetrics.length - 1];
      const topAnchor = stats.topAnchors[0] || { name: 'No top destination identified', visits: 0, category: 'Not enough live records' };

      areas[areaKey] = {
        key: areaKey,
        name: stats.name,
        tag: `Best on ${metricLabels[topMetric[0]]}`,
        story: `${stats.name} stands out most on ${metricLabels[topMetric[0]]} and ${metricLabels[secondMetric[0]]}, while ${metricLabels[bottomMetric[0]]} is the main drag in the latest city data pull.`,
        metrics,
        rawSignals: {
          poiCount: stats.poiCount,
          totalVisits: Math.round(stats.totalVisits),
          averageFoodScore: stats.averageFoodScore,
          foodCount: stats.foodCount,
          parksCount: stats.parksCount,
          parkAmenityScore: stats.parkAmenityScore,
          recentViolationCount: stats.recentViolationCount,
          openViolationCount: stats.openViolationCount,
          recentNuisanceCount: stats.recentNuisanceCount,
          topAnchor
        },
        trend: [
          createTrendItem('311 requests', stats.recentViolationCount - stats.previousViolationCount, 'last 120 days vs prior 120', `${stats.recentViolationCount} recent vs ${stats.previousViolationCount} prior`),
          createTrendItem('Nuisance reports', stats.recentNuisanceCount - stats.previousNuisanceCount, 'last 120 days vs prior 120', `${stats.recentNuisanceCount} recent vs ${stats.previousNuisanceCount} prior`),
          createTrendItem('Food inspection score', Number((stats.recentFoodAverage - stats.previousFoodAverage).toFixed(1)), 'recent average vs previous window', `${stats.recentFoodAverage} recent avg vs ${stats.previousFoodAverage} prior`)
        ],
        validationNotes: [
          `Top visit anchor: ${topAnchor.name} (${topAnchor.visits} visits)`,
          `${stats.sampleViolations.length} recent service-request or nuisance samples retained for context`,
          `Category diversity: ${stats.categoryDiversity} venue groups`
        ]
      };
    });

    return {
      portalName: 'City of Montgomery Open Data Portal',
      portalUrl: PORTAL_URL,
      referenceDate: formatIsoDate(referenceDate),
      sources: sourceManifest(),
      citywideTrend: {
        latestMonth: latestTraffic.Month || '--',
        roadwayMarkingsMiles: currentMarkings,
        previousYearRoadwayMarkingsMiles: previousMarkings,
        momentumPercent: Number(cityTrafficMomentum.toFixed(1)),
        cityServiceScore: cityTrafficScore
      },
      methodology: [
        'Scores are built from official City of Montgomery open data and recalculated for each business type.',
        'Business type changes the weight of customer movement, growth signals, local conditions, ease of operating, and business fit.',
        'MONTYPICK is a decision-support tool. It helps you compare areas more clearly, but it does not guarantee business success.'
      ],
      areas
    };
  }

  async function loadLiveData() {
    const services = {
      visits: OFFICIAL_SOURCES.find((source) => source.key === 'visits').api_url,
      traffic: OFFICIAL_SOURCES.find((source) => source.key === 'traffic').api_url,
      received311ServiceRequests: OFFICIAL_SOURCES.find((source) => source.key === 'received311ServiceRequests').api_url,
      nuisance: OFFICIAL_SOURCES.find((source) => source.key === 'nuisance').api_url,
      food: OFFICIAL_SOURCES.find((source) => source.key === 'food').api_url,
      parks: OFFICIAL_SOURCES.find((source) => source.key === 'parks').api_url
    };

    const [foodMaxDate, serviceRequestMaxDate, nuisanceMaxDate] = await Promise.all([
      queryMaxDate(services.food, 'Date'),
      queryMaxDate(services.received311ServiceRequests, 'Create_Date'),
      queryMaxDate(services.nuisance, 'Source_Date')
    ]);

    const referenceDate = [foodMaxDate, serviceRequestMaxDate, nuisanceMaxDate].filter(Boolean).sort((a, b) => a - b).pop();
    const previousWindowStart = referenceDate
      ? new Date(referenceDate.getTime() - (240 * 24 * 60 * 60 * 1000))
      : new Date(Date.now() - (240 * 24 * 60 * 60 * 1000));
    const previousWindowDate = formatIsoDate(previousWindowStart) || '2024-01-01';
    const serviceRequestWhere = `(Status IS NULL OR Status <> 'Closed') OR Create_Date >= DATE '${escapeWhereValue(previousWindowDate)}'`;

    const [visits, traffic, food, parks, received311ServiceRequests, nuisance, cityLimit] = await Promise.all([
      queryFeatures(services.visits, {
        outFields: 'Name,Category_Group,Category,Address,F__of_Visits,y,x',
        orderBy: 'ObjectId ASC'
      }),
      queryFeatures(services.traffic, {
        outFields: 'Month,Miles_of_Roadway_Markings_Insta,Previous_Year___Miles_of_Roadwa,New_Traffic_Signs_Installed,Traffic_Signs_Replaced,Traffic_Signs_Repaired,Street_Light_Fixtures_Repaired',
        orderBy: 'FID ASC'
      }),
      queryFeatures(services.food, {
        outFields: 'Establishment,Address,Date,Score_1',
        orderBy: 'OBJECTID ASC'
      }),
      queryFeatures(services.parks, {
        outFields: 'FACILITYID,FULLADDR,PARKURL,PLAYGROUND,RESTROOM,PICNIC,HIKING,BASKETBALL,TENNIS,X,Y',
        orderBy: 'OBJECTID ASC'
      }),
      queryFeatures(services.received311ServiceRequests, {
        where: serviceRequestWhere,
        outFields: 'Request_ID,Create_Date,Department,Request_Type,Address,District,Status,Close_Date,Latitude,Longitude',
        orderBy: 'OBJECTID ASC'
      }),
      queryFeatures(services.nuisance, {
        outFields: 'Offense_No,Address,Source_Date,Type',
        orderBy: 'OBJECTID ASC'
      }),
      querySimplifiedCityLimit()
    ]);

    const appData = buildAppDataFromDatasets({
      visits,
      traffic,
      food,
      parks,
      received311ServiceRequests,
      nuisance
    });

    return {
      appData,
      cityLimit,
      mode: 'live',
      lastUpdated: appData.referenceDate,
      cachedAt: new Date().toISOString()
    };
  }

  function normalizeSnapshot(snapshotAppData) {
    const snapshot = clone(snapshotAppData || window.MONTY_DATA || {});
    if (!snapshot || !snapshot.areas) {
      throw new Error('Missing local snapshot data');
    }
    Object.keys(snapshot.areas).forEach((areaKey) => {
      const area = snapshot.areas[areaKey];
      if (!area) {
        return;
      }
      if (Array.isArray(area.trend)) {
        area.trend = area.trend.map((item) => {
          const legacyLabel = String(item && item.label ? item.label : '').toLowerCase();
          if (legacyLabel.includes('code') && legacyLabel.includes('case')) {
            return {
              ...item,
              label: '311 requests'
            };
          }
          return item;
        });
      }
      if (Array.isArray(area.validationNotes)) {
        area.validationNotes = area.validationNotes.map((note) => String(note)
          .replace(/recent compliance samples retained for (?:UI )?context/ig, 'recent service-request or nuisance samples retained for context')
          .replace(/recent compliance samples retained/ig, 'recent service-request or nuisance samples retained'));
      }
    });
    snapshot.portalName = 'City of Montgomery Open Data Portal';
    snapshot.portalUrl = PORTAL_URL;
    snapshot.sources = sourceManifest();
    snapshot.methodology = [
      'Scores are built from official City of Montgomery open data and recalculated for each business type.',
      'Business type changes the weight of customer movement, growth signals, local conditions, ease of operating, and business fit.',
      'MONTYPICK is a decision-support tool. It helps you compare areas more clearly, but it does not guarantee business success.'
    ];
    return snapshot;
  }

  function readCache() {
    try {
      const cached = window.localStorage.getItem(CACHE_KEY);
      return cached ? JSON.parse(cached) : null;
    } catch (error) {
      return null;
    }
  }

  function writeCache(payload) {
    try {
      window.localStorage.setItem(CACHE_KEY, JSON.stringify(payload));
    } catch (error) {
      // Ignore cache write failures and keep the UI quiet.
    }
  }

  async function loadAppData(snapshotAppData) {
    const snapshot = normalizeSnapshot(snapshotAppData);

    try {
      const livePayload = await loadLiveData();
      writeCache(livePayload);
      return livePayload;
    } catch (error) {
      const cached = readCache();
      if (cached && cached.appData && cached.appData.areas) {
        return {
          appData: normalizeSnapshot(cached.appData),
          cityLimit: cached.cityLimit || null,
          mode: 'snapshot',
          lastUpdated: cached.lastUpdated || cached.cachedAt || snapshot.referenceDate,
          cachedAt: cached.cachedAt || null
        };
      }

      return {
        appData: snapshot,
        cityLimit: null,
        mode: 'snapshot',
        lastUpdated: snapshot.referenceDate,
        cachedAt: null
      };
    }
  }

  window.MONTYPICK_DATA_SERVICE = {
    loadAppData,
    areaLocatorPoints: clone(AREA_LOCATOR_POINTS),
    officialSources: sourceManifest,
    portalUrl: PORTAL_URL
  };
})();
