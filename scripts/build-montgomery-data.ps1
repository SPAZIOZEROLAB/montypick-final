param(
  [string]$DownloadRoot = (Join-Path $env:USERPROFILE 'Downloads'),
  [string]$OutputRoot = (Join-Path $PSScriptRoot '..\data')
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

function Read-CsvClean {
  param([string]$Path)

  $lines = Get-Content -Encoding UTF8 $Path | Where-Object { $_.Trim() -ne '' }
  if (-not $lines -or $lines.Count -eq 0) {
    return @()
  }

  $lines[0] = $lines[0].TrimStart([char]0xFEFF)
  return $lines | ConvertFrom-Csv
}

function Parse-Double {
  param([object]$Value)

  if ($null -eq $Value -or "$Value".Trim() -eq '') {
    return $null
  }

  $result = 0.0
  if ([double]::TryParse("$Value", [System.Globalization.NumberStyles]::Float, [System.Globalization.CultureInfo]::InvariantCulture, [ref]$result)) {
    return $result
  }

  return $null
}

function Parse-DateValue {
  param([object]$Value)

  if ($null -eq $Value -or "$Value".Trim() -eq '') {
    return $null
  }

  try {
    return [datetimeoffset]::Parse("$Value", [System.Globalization.CultureInfo]::InvariantCulture)
  } catch {
    try {
      return [datetimeoffset]([datetime]::Parse("$Value", [System.Globalization.CultureInfo]::InvariantCulture))
    } catch {
      return $null
    }
  }
}

function Normalize-Text {
  param([string[]]$Values)

  $joined = ($Values | Where-Object { $_ } | ForEach-Object { $_.ToLowerInvariant() }) -join ' '
  return ($joined -replace '[^a-z0-9]+', ' ').Trim()
}

function Get-AreaKey {
  param(
    [string]$Name,
    [string]$Address,
    [double]$Latitude = [double]::NaN,
    [double]$Longitude = [double]::NaN
  )

  $text = Normalize-Text @($Name, $Address)

  if ($text -match 'eastchase|chantilly|berryhill|taylor rd|east dr|eastchase loop|vaughn rd|vaughn road|chase corner') {
    return 'eastchase'
  }

  if ($text -match 'mobile hwy|mobile rd|selma hwy|old selma rd|hyundai|maxwell|day st|west south blvd|w south blvd|airbase|gibbons|base camp|patton ave|wasden ln|industrial school') {
    return 'west-montgomery'
  }

  if ($text -match 'commerce st|coosa st|tallapoosa|court st|dexter|monroe|union st|ripley|perry st|madison ave|jackson st|adams ave|bibb st|lawrence st|catoma|convention center') {
    return 'downtown'
  }

  if ($text -match 'cloverdale|fairview ave|e fairview|narrow lane|woodley rd|felder|buckingham|museum dr') {
    return 'cloverdale'
  }

  if ($text -match 'garden district|norman bridge|federal dr|carter hill|country club|south hull|hall st|ross st|south court st|gardendale') {
    return 'garden-district'
  }

  if ($text -match 'eastern blvd|eastern bypass|atlanta hwy|zelda rd|perry hill|coliseum blvd|eastdale|ann st|troy hwy|bell rd|burbank') {
    return 'midtown'
  }

  if (-not [double]::IsNaN($Longitude)) {
    if ($Longitude -ge -86.205) {
      return 'eastchase'
    }
    if ($Longitude -le -86.33) {
      return 'west-montgomery'
    }
    if ($Longitude -le -86.295 -and $Latitude -ge 32.367) {
      return 'downtown'
    }
    if ($Longitude -le -86.272 -and $Latitude -le 32.352) {
      return 'cloverdale'
    }
    if ($Longitude -le -86.258 -and $Latitude -lt 32.347) {
      return 'garden-district'
    }
    return 'midtown'
  }

  return 'midtown'
}

function New-Set {
  return [System.Collections.Generic.HashSet[string]]::new([System.StringComparer]::OrdinalIgnoreCase)
}

function Clamp-Score {
  param([double]$Value)

  $rounded = [math]::Round($Value)
  return [math]::Max(0, [math]::Min(100, $rounded))
}

function Normalize-Range {
  param(
    [hashtable]$Map,
    [switch]$Invert
  )

  $values = $Map.Values | ForEach-Object { [double]$_ }
  $min = ($values | Measure-Object -Minimum).Minimum
  $max = ($values | Measure-Object -Maximum).Maximum
  $normalized = @{}

  foreach ($key in $Map.Keys) {
    $value = [double]$Map[$key]
    $score = if ($max -eq $min) { 50 } else { (($value - $min) / ($max - $min)) * 100 }
    if ($Invert) {
      $score = 100 - $score
    }
    $normalized[$key] = Clamp-Score $score
  }

  return $normalized
}

function Write-JsonFile {
  param(
    [string]$Path,
    [object]$Data
  )

  $json = $Data | ConvertTo-Json -Depth 8
  Set-Content -Path $Path -Encoding UTF8 -Value $json
}

$areaDefinitions = [ordered]@{
  'west-montgomery' = @{
    key = 'west-montgomery'
    name = 'West Montgomery'
    polygon = @(@(
      @(-86.395, 32.295),
      @(-86.318, 32.295),
      @(-86.318, 32.379),
      @(-86.395, 32.379),
      @(-86.395, 32.295)
    ))
  }
  'downtown' = @{
    key = 'downtown'
    name = 'Downtown'
    polygon = @(@(
      @(-86.319, 32.359),
      @(-86.287, 32.359),
      @(-86.287, 32.389),
      @(-86.319, 32.389),
      @(-86.319, 32.359)
    ))
  }
  'midtown' = @{
    key = 'midtown'
    name = 'Midtown'
    polygon = @(@(
      @(-86.292, 32.344),
      @(-86.215, 32.344),
      @(-86.215, 32.393),
      @(-86.292, 32.393),
      @(-86.292, 32.344)
    ))
  }
  'eastchase' = @{
    key = 'eastchase'
    name = 'EastChase'
    polygon = @(@(
      @(-86.205, 32.333),
      @(-86.128, 32.333),
      @(-86.128, 32.377),
      @(-86.205, 32.377),
      @(-86.205, 32.333)
    ))
  }
  'cloverdale' = @{
    key = 'cloverdale'
    name = 'Cloverdale'
    polygon = @(@(
      @(-86.301, 32.347),
      @(-86.272, 32.347),
      @(-86.272, 32.366),
      @(-86.301, 32.366),
      @(-86.301, 32.347)
    ))
  }
  'garden-district' = @{
    key = 'garden-district'
    name = 'Garden District'
    polygon = @(@(
      @(-86.304, 32.327),
      @(-86.266, 32.327),
      @(-86.266, 32.352),
      @(-86.304, 32.352),
      @(-86.304, 32.327)
    ))
  }
}

$downloads = @{
  visits = Join-Path $DownloadRoot 'Most_Visited_Locations.csv'
  traffic = Join-Path $DownloadRoot 'Traffic_Engineering_Key_Performance_Indicators.csv'
  violations = Join-Path $DownloadRoot 'SDE.Code_Violations.csv'
  nuisance = Join-Path $DownloadRoot 'Environmental_Nuisance_(Old).csv'
  food = Join-Path $DownloadRoot 'Food_Scores.csv'
  parks = Join-Path $DownloadRoot 'Park_and_Trail.csv'
}

foreach ($path in $downloads.Values) {
  if (-not (Test-Path $path)) {
    throw "Missing required source file: $path"
  }
}

if (-not (Test-Path $OutputRoot)) {
  New-Item -ItemType Directory -Path $OutputRoot | Out-Null
}

$visitsRows = Read-CsvClean $downloads.visits
$trafficRows = Read-CsvClean $downloads.traffic
$violationsRows = Import-Csv $downloads.violations
$nuisanceRows = Read-CsvClean $downloads.nuisance
$foodRows = Read-CsvClean $downloads.food
$parksRows = Read-CsvClean $downloads.parks

$trafficNormalized = foreach ($row in $trafficRows) {
  [ordered]@{
    month = $row.Month
    roadwayMarkingsMiles = Parse-Double $row.Miles_of_Roadway_Markings_Insta
    previousYearRoadwayMarkingsMiles = Parse-Double $row.Previous_Year___Miles_of_Roadwa
    newTrafficSignsInstalled = [int]$row.New_Traffic_Signs_Installed
    trafficSignsReplaced = [int]$row.Traffic_Signs_Replaced
    trafficSignsRepaired = [int]$row.Traffic_Signs_Repaired
    trafficSignalsInspected = [int]$row.Traffic_Signals_Inspected
    streetLightFixturesRepaired = [int]$row.Street_Light_Fixtures_Repaired
    signalTimingsChanged = [int]$row.Signal_Timings_Changed
  }
}

$latestTraffic = $trafficNormalized | Select-Object -Last 1
$cityTrafficMomentum = if ($latestTraffic.previousYearRoadwayMarkingsMiles -and $latestTraffic.previousYearRoadwayMarkingsMiles -gt 0) {
  (($latestTraffic.roadwayMarkingsMiles - $latestTraffic.previousYearRoadwayMarkingsMiles) / $latestTraffic.previousYearRoadwayMarkingsMiles) * 100
} else {
  0
}
$cityTrafficScore = Clamp-Score (50 + ($cityTrafficMomentum * 4))

$latestFoodDate = ($foodRows | ForEach-Object { Parse-DateValue $_.Date } | Sort-Object | Select-Object -Last 1)
$latestViolationDate = ($violationsRows | ForEach-Object { Parse-DateValue $_.CaseDate } | Sort-Object | Select-Object -Last 1)
$latestNuisanceDate = ($nuisanceRows | ForEach-Object { Parse-DateValue $_.Source_Date } | Sort-Object | Select-Object -Last 1)
$referenceDate = @($latestFoodDate, $latestViolationDate, $latestNuisanceDate) | Sort-Object | Select-Object -Last 1
$recentWindowStart = $referenceDate.AddDays(-120)
$previousWindowStart = $referenceDate.AddDays(-240)

$areaStats = @{}
foreach ($areaKey in $areaDefinitions.Keys) {
  $areaStats[$areaKey] = [pscustomobject][ordered]@{
    key = $areaKey
    name = $areaDefinitions[$areaKey].name
    poiCount = 0
    totalVisits = 0.0
    visitsPerPoi = 0.0
    foodCount = 0
    foodScoreSum = 0.0
    recentFoodCount = 0
    previousFoodCount = 0
    recentFoodScoreSum = 0.0
    previousFoodScoreSum = 0.0
    parksCount = 0
    parkAmenityScore = 0
    recentViolationCount = 0
    previousViolationCount = 0
    openViolationCount = 0
    totalViolationCount = 0
    recentNuisanceCount = 0
    previousNuisanceCount = 0
    totalNuisanceCount = 0
    categoryGroups = ([System.Collections.Generic.HashSet[string]]::new())
    topAnchors = ([System.Collections.Generic.List[object]]::new())
    sampleViolations = ([System.Collections.Generic.List[object]]::new())
  }
}

$businessRecords = foreach ($row in $visitsRows) {
  $lat = Parse-Double $row.y
  $lon = Parse-Double $row.x
  $areaKey = Get-AreaKey -Name $row.Name -Address $row.Address -Latitude $lat -Longitude $lon
  $visits = Parse-Double $row.F__of_Visits
  $areaStats[$areaKey].poiCount += 1
  $areaStats[$areaKey].totalVisits += $visits
  [void]$areaStats[$areaKey].categoryGroups.Add($row.Category_Group)
  [void]$areaStats[$areaKey].topAnchors.Add([ordered]@{
    name = $row.Name
    visits = [math]::Round($visits)
    category = $row.Category
  })

  [ordered]@{
    name = $row.Name
    categoryGroup = $row.Category_Group
    category = $row.Category
    subCategory = $row.Sub_Category
    address = $row.Address
    visits = [math]::Round($visits)
    latitude = $lat
    longitude = $lon
    areaKey = $areaKey
    areaName = $areaDefinitions[$areaKey].name
  }
}

foreach ($areaKey in $areaDefinitions.Keys) {
  $areaStats[$areaKey].topAnchors = $areaStats[$areaKey].topAnchors | Sort-Object visits -Descending | Select-Object -First 3
}

$foodRecords = foreach ($row in $foodRows) {
  $date = Parse-DateValue $row.Date
  $score = Parse-Double $row.Score_1
  $areaKey = Get-AreaKey -Name $row.Establishment -Address $row.Capital
  $areaStats[$areaKey].foodCount += 1
  if ($score -ne $null) {
    $areaStats[$areaKey].foodScoreSum += $score
  }

  if ($date -and $date -ge $recentWindowStart) {
    $areaStats[$areaKey].recentFoodCount += 1
    if ($score -ne $null) {
      $areaStats[$areaKey].recentFoodScoreSum += $score
    }
  } elseif ($date -and $date -ge $previousWindowStart) {
    $areaStats[$areaKey].previousFoodCount += 1
    if ($score -ne $null) {
      $areaStats[$areaKey].previousFoodScoreSum += $score
    }
  }

  [ordered]@{
    establishment = $row.Establishment
    address = $row.Capital
    inspectionDate = if ($date) { $date.ToString('yyyy-MM-dd') } else { $null }
    score = if ($score -ne $null) { [math]::Round($score) } else { $null }
    areaKey = $areaKey
    areaName = $areaDefinitions[$areaKey].name
  }
}

$parkRecords = foreach ($row in $parksRows) {
  $lat = Parse-Double $row.Y
  $lon = Parse-Double $row.X
  $areaKey = Get-AreaKey -Name $row.FACILITYID -Address $row.FULLADDR -Latitude $lat -Longitude $lon
  $parkAmenityScore = 0
  foreach ($field in 'RESTROOM', 'PLAYGROUND', 'PICNIC', 'HIKING', 'BASKETBALL', 'TENNIS') {
    if ($row.$field -eq 'Y') {
      $parkAmenityScore += 1
    }
  }

  $areaStats[$areaKey].parksCount += 1
  $areaStats[$areaKey].parkAmenityScore += $parkAmenityScore

  [ordered]@{
    facility = $row.FACILITYID
    address = $row.FULLADDR
    parkUrl = $row.PARKURL
    parkingSpaces = if ((Parse-Double $row.NUMPARKING) -ne $null) { [int](Parse-Double $row.NUMPARKING) } else { 0 }
    playground = $row.PLAYGROUND -eq 'Y'
    restroom = $row.RESTROOM -eq 'Y'
    picnic = $row.PICNIC -eq 'Y'
    latitude = $lat
    longitude = $lon
    areaKey = $areaKey
    areaName = $areaDefinitions[$areaKey].name
  }
}

$violationEvents = foreach ($row in $violationsRows) {
  $date = Parse-DateValue $row.CaseDate
  $areaKey = Get-AreaKey -Address $row.Address1
  $status = if ($row.CaseStatus) { $row.CaseStatus.Trim().ToUpperInvariant() } else { '' }

  $areaStats[$areaKey].totalViolationCount += 1
  if ($status -notin @('CLOSED', 'NA')) {
    $areaStats[$areaKey].openViolationCount += 1
  }

  if ($date -and $date -ge $recentWindowStart) {
    $areaStats[$areaKey].recentViolationCount += 1
  } elseif ($date -and $date -ge $previousWindowStart) {
    $areaStats[$areaKey].previousViolationCount += 1
  }

  [ordered]@{
    source = 'SDE Code Violations'
    offenseNumber = $row.OffenceNum
    address = $row.Address1
    caseDate = if ($date) { $date.ToString('yyyy-MM-dd') } else { $null }
    caseType = $row.CaseType
    caseStatus = $row.CaseStatus
    councilDistrict = $row.CouncilDistrict
    areaKey = $areaKey
    areaName = $areaDefinitions[$areaKey].name
  }
}

$nuisanceEvents = foreach ($row in $nuisanceRows) {
  $date = Parse-DateValue $row.Source_Date
  $areaKey = Get-AreaKey -Address $row.Address
  $areaStats[$areaKey].totalNuisanceCount += 1

  if ($date -and $date -ge $recentWindowStart) {
    $areaStats[$areaKey].recentNuisanceCount += 1
  } elseif ($date -and $date -ge $previousWindowStart) {
    $areaStats[$areaKey].previousNuisanceCount += 1
  }

  [ordered]@{
    source = 'Environmental Nuisance'
    offenseNumber = $row.Offense_No
    address = $row.Address
    caseDate = if ($date) { $date.ToString('yyyy-MM-dd') } else { $null }
    caseType = $row.Type
    caseStatus = 'Open'
    councilDistrict = $null
    areaKey = $areaKey
    areaName = $areaDefinitions[$areaKey].name
  }
}

$violationsSample = @($violationEvents + $nuisanceEvents) |
  Sort-Object caseDate -Descending |
  Select-Object -First 2800

foreach ($record in $violationsSample) {
  if ($areaStats[$record.areaKey].sampleViolations.Count -lt 3) {
    [void]$areaStats[$record.areaKey].sampleViolations.Add($record)
  }
}

$businessRaw = @{}
$growthRaw = @{}
$safetyRaw = @{}
$frictionRaw = @{}
$fitRaw = @{}

foreach ($areaKey in $areaDefinitions.Keys) {
  $stats = $areaStats[$areaKey]
  $stats.visitsPerPoi = if ($stats.poiCount -gt 0) { [math]::Round($stats.totalVisits / $stats.poiCount, 2) } else { 0 }
  $avgFoodScore = if ($stats.foodCount -gt 0) { $stats.foodScoreSum / $stats.foodCount } else { 90 }
  $recentFoodAverage = if ($stats.recentFoodCount -gt 0) { $stats.recentFoodScoreSum / $stats.recentFoodCount } else { $avgFoodScore }
  $previousFoodAverage = if ($stats.previousFoodCount -gt 0) { $stats.previousFoodScoreSum / $stats.previousFoodCount } else { $avgFoodScore }
  $stats | Add-Member -NotePropertyName averageFoodScore -NotePropertyValue ([math]::Round($avgFoodScore, 1))
  $stats | Add-Member -NotePropertyName recentFoodAverage -NotePropertyValue ([math]::Round($recentFoodAverage, 1))
  $stats | Add-Member -NotePropertyName previousFoodAverage -NotePropertyValue ([math]::Round($previousFoodAverage, 1))
  $stats | Add-Member -NotePropertyName categoryDiversity -NotePropertyValue $stats.categoryGroups.Count

  $businessRaw[$areaKey] = ([math]::Log10($stats.totalVisits + 1) * 0.7) + ($stats.poiCount * 0.2) + ($stats.categoryGroups.Count * 0.6)
  $growthRaw[$areaKey] = ($stats.foodCount * 0.45) + ($stats.parksCount * 1.2) + ($stats.parkAmenityScore * 0.9) + ($stats.poiCount * 0.25) + ($cityTrafficScore * 0.18)
  $safetyRaw[$areaKey] = ($avgFoodScore * 1.4) - ($stats.recentViolationCount * 0.35) - ($stats.recentNuisanceCount * 0.8)
  $frictionRaw[$areaKey] = ($stats.openViolationCount * 0.7) + ($stats.totalNuisanceCount * 0.5) + ($stats.totalViolationCount * 0.04)
  $fitRaw[$areaKey] = ($avgFoodScore * 0.9) + ($stats.visitsPerPoi * 0.00022) + ($stats.categoryGroups.Count * 3.2) + ($stats.parkAmenityScore * 1.1)
}

$businessScores = Normalize-Range $businessRaw
$growthScores = Normalize-Range $growthRaw
$safetyScores = Normalize-Range $safetyRaw
$frictionScores = Normalize-Range $frictionRaw -Invert
$fitScores = Normalize-Range $fitRaw

$metricLabels = @{
  businessActivity = 'business activity'
  developmentGrowth = 'development growth'
  safetyIndex = 'safety'
  regulatoryFriction = 'regulatory ease'
  commercialFit = 'commercial fit'
}

$areaProfiles = [ordered]@{}
foreach ($areaKey in $areaDefinitions.Keys) {
  $stats = $areaStats[$areaKey]
  $metrics = [ordered]@{
    businessActivity = $businessScores[$areaKey]
    developmentGrowth = $growthScores[$areaKey]
    safetyIndex = $safetyScores[$areaKey]
    regulatoryFriction = $frictionScores[$areaKey]
    commercialFit = $fitScores[$areaKey]
  }

  $sortedMetrics = $metrics.GetEnumerator() | Sort-Object Value -Descending
  $topMetric = $sortedMetrics[0]
  $secondMetric = $sortedMetrics[1]
  $bottomMetric = $sortedMetrics[-1]
  $topAnchor = $stats.topAnchors | Select-Object -First 1

  $trendItems = @(
    [ordered]@{
      label = 'Code cases'
      delta = $stats.recentViolationCount - $stats.previousViolationCount
      period = 'last 120 days vs prior 120'
      detail = "$($stats.recentViolationCount) recent vs $($stats.previousViolationCount) prior"
    },
    [ordered]@{
      label = 'Nuisance reports'
      delta = $stats.recentNuisanceCount - $stats.previousNuisanceCount
      period = 'last 120 days vs prior 120'
      detail = "$($stats.recentNuisanceCount) recent vs $($stats.previousNuisanceCount) prior"
    },
    [ordered]@{
      label = 'Food inspection score'
      delta = [math]::Round($stats.recentFoodAverage - $stats.previousFoodAverage, 1)
      period = 'recent average vs previous window'
      detail = "$($stats.recentFoodAverage) recent avg vs $($stats.previousFoodAverage) prior"
    }
  )

  $areaProfiles[$areaKey] = [ordered]@{
    key = $areaKey
    name = $stats.name
    tag = "Best on $($metricLabels[$topMetric.Name])"
    story = "$($stats.name) stands out on $($metricLabels[$topMetric.Name]) and $($metricLabels[$secondMetric.Name]), while $($metricLabels[$bottomMetric.Name]) is the main constraint in the current Montgomery portal data."
    metrics = $metrics
    rawSignals = [ordered]@{
      poiCount = $stats.poiCount
      totalVisits = [math]::Round($stats.totalVisits)
      averageFoodScore = $stats.averageFoodScore
      foodCount = $stats.foodCount
      parksCount = $stats.parksCount
      parkAmenityScore = $stats.parkAmenityScore
      recentViolationCount = $stats.recentViolationCount
      openViolationCount = $stats.openViolationCount
      recentNuisanceCount = $stats.recentNuisanceCount
      topAnchor = $topAnchor
    }
    trend = $trendItems
    validationNotes = @(
      "Top visit anchor: $($topAnchor.name) ($($topAnchor.visits) visits)",
      "$($stats.sampleViolations.Count) recent compliance samples retained for UI context",
      "Category diversity: $($stats.categoryDiversity) venue groups"
    )
  }
}

$sourceManifest = @(
  [ordered]@{
    local_file = 'montgomery_business.json'
    dataset_name = 'Most Visited Locations'
    source_url = 'https://opendata.montgomeryal.gov/'
    fields_used = @('Name', 'Category_Group', 'Category', 'Address', 'F__of_Visits', 'y', 'x')
    how_it_affects_scoring = 'Feeds business_activity and commercial_fit through venue count, visit volume, and category diversity.'
  },
  [ordered]@{
    local_file = 'montgomery_permits.json'
    dataset_name = 'Traffic Engineering Key Performance Indicators'
    source_url = 'https://opendata.montgomeryal.gov/'
    fields_used = @('Month', 'Miles_of_Roadway_Markings_Insta', 'Previous_Year___Miles_of_Roadwa', 'New_Traffic_Signs_Installed', 'Street_Light_Fixtures_Repaired')
    how_it_affects_scoring = 'Used as a city-services and development-momentum proxy when a building-permits file is not part of the attached dataset bundle.'
  },
  [ordered]@{
    local_file = 'montgomery_violations.json'
    dataset_name = 'SDE Code Violations + Environmental Nuisance'
    source_url = 'https://opendata.montgomeryal.gov/'
    fields_used = @('OffenceNum', 'CaseDate', 'CaseType', 'CaseStatus', 'Address1', 'CouncilDistrict', 'Offense_No', 'Address', 'Source_Date', 'Type')
    how_it_affects_scoring = 'Drives safety_index and regulatory_friction by measuring recent code pressure, nuisance volume, and unresolved compliance load.'
  },
  [ordered]@{
    local_file = 'montgomery_health.json'
    dataset_name = 'Food Scores'
    source_url = 'https://opendata.montgomeryal.gov/'
    fields_used = @('Establishment', 'Capital', 'Date', 'Score_1')
    how_it_affects_scoring = 'Improves safety_index and commercial_fit via inspection quality and the density of active food-serving establishments.'
  },
  [ordered]@{
    local_file = 'montgomery_parks.json'
    dataset_name = 'Park and Trail'
    source_url = 'https://opendata.montgomeryal.gov/'
    fields_used = @('FACILITYID', 'FULLADDR', 'PARKURL', 'PLAYGROUND', 'RESTROOM', 'PICNIC', 'X', 'Y')
    how_it_affects_scoring = 'Adds neighborhood livability and amenity access signals into development_growth and commercial_fit.'
  },
  [ordered]@{
    local_file = 'montgomery_crime.json'
    dataset_name = 'Crime dataset not provided in current workspace'
    source_url = 'https://opendata.montgomeryal.gov/'
    fields_used = @()
    how_it_affects_scoring = 'Placeholder only. Safety is computed from code violations, nuisance cases, and food inspections because no crime or 911 export was attached.'
  }
)

Write-JsonFile -Path (Join-Path $OutputRoot 'montgomery_business.json') -Data ([ordered]@{
  dataset_name = 'Most Visited Locations'
  source_url = 'https://opendata.montgomeryal.gov/'
  fields_used = @('Name', 'Category_Group', 'Category', 'Address', 'F__of_Visits', 'y', 'x')
  how_it_affects_scoring = 'Feeds business_activity and commercial_fit through venue count, visit volume, and category diversity.'
  records = $businessRecords
})

Write-JsonFile -Path (Join-Path $OutputRoot 'montgomery_permits.json') -Data ([ordered]@{
  dataset_name = 'Traffic Engineering Key Performance Indicators'
  source_url = 'https://opendata.montgomeryal.gov/'
  fields_used = @('Month', 'Miles_of_Roadway_Markings_Insta', 'Previous_Year___Miles_of_Roadwa', 'New_Traffic_Signs_Installed', 'Traffic_Signs_Replaced', 'Traffic_Signs_Repaired', 'Street_Light_Fixtures_Repaired')
  how_it_affects_scoring = 'Used as a city-services and development-momentum proxy when a building-permits file is not part of the attached dataset bundle.'
  records = $trafficNormalized
})

Write-JsonFile -Path (Join-Path $OutputRoot 'montgomery_violations.json') -Data ([ordered]@{
  dataset_name = 'SDE Code Violations + Environmental Nuisance'
  source_url = 'https://opendata.montgomeryal.gov/'
  fields_used = @('OffenceNum', 'CaseDate', 'CaseType', 'CaseStatus', 'Address1', 'CouncilDistrict', 'Offense_No', 'Address', 'Source_Date', 'Type')
  how_it_affects_scoring = 'Drives safety_index and regulatory_friction by measuring recent code pressure, nuisance volume, and unresolved compliance load.'
  sample_note = 'Recent sample retained for the static app. Area scoring was computed from the full local CSV files before simplification.'
  records = $violationsSample
})

Write-JsonFile -Path (Join-Path $OutputRoot 'montgomery_health.json') -Data ([ordered]@{
  dataset_name = 'Food Scores'
  source_url = 'https://opendata.montgomeryal.gov/'
  fields_used = @('Establishment', 'Capital', 'Date', 'Score_1')
  how_it_affects_scoring = 'Improves safety_index and commercial_fit via inspection quality and the density of active food-serving establishments.'
  records = $foodRecords
})

Write-JsonFile -Path (Join-Path $OutputRoot 'montgomery_parks.json') -Data ([ordered]@{
  dataset_name = 'Park and Trail'
  source_url = 'https://opendata.montgomeryal.gov/'
  fields_used = @('FACILITYID', 'FULLADDR', 'PARKURL', 'PLAYGROUND', 'RESTROOM', 'PICNIC', 'X', 'Y')
  how_it_affects_scoring = 'Adds neighborhood livability and amenity access signals into development_growth and commercial_fit.'
  records = $parkRecords
})

Write-JsonFile -Path (Join-Path $OutputRoot 'montgomery_crime.json') -Data ([ordered]@{
  dataset_name = 'Crime dataset not provided in current workspace'
  source_url = 'https://opendata.montgomeryal.gov/'
  fields_used = @()
  how_it_affects_scoring = 'Placeholder only. Safety is computed from code violations, nuisance cases, and food inspections because no crime or 911 export was attached.'
  records = @()
})

Write-JsonFile -Path (Join-Path $OutputRoot 'montgomery_area_profiles.json') -Data ([ordered]@{
  portal_name = 'City of Montgomery Open Data Portal'
  portal_url = 'https://opendata.montgomeryal.gov/'
  reference_date = $referenceDate.ToString('yyyy-MM-dd')
  methodology = @(
    'Business activity uses Most Visited Locations volume, venue count, and category diversity.',
    'Development growth uses traffic engineering momentum plus food-establishment density and park amenities.',
    'Safety index uses recent code violations, nuisance reports, and food inspection quality.',
    'Regulatory friction rewards areas with fewer open cases and fewer cumulative nuisance events.',
    'Commercial fit blends inspection quality, visits-per-anchor, category diversity, and amenity access.'
  )
  citywide_trend = [ordered]@{
    latest_month = $latestTraffic.month
    roadway_markings_miles = $latestTraffic.roadwayMarkingsMiles
    previous_year_markings_miles = $latestTraffic.previousYearRoadwayMarkingsMiles
    momentum_percent = [math]::Round($cityTrafficMomentum, 1)
    city_service_score = $cityTrafficScore
  }
  areas = $areaProfiles
})

$districtFeatures = foreach ($areaKey in $areaDefinitions.Keys) {
  [ordered]@{
    type = 'Feature'
    properties = [ordered]@{
      key = $areaKey
      name = $areaDefinitions[$areaKey].name
      source = 'Simplified district polygons derived for the business comparison UI'
    }
    geometry = [ordered]@{
      type = 'Polygon'
      coordinates = $areaDefinitions[$areaKey].polygon
    }
  }
}

Write-JsonFile -Path (Join-Path $OutputRoot 'montgomery_districts.geojson') -Data ([ordered]@{
  type = 'FeatureCollection'
  name = 'montgomery_districts'
  portal_url = 'https://opendata.montgomeryal.gov/'
  features = $districtFeatures
})

Write-JsonFile -Path (Join-Path $OutputRoot 'source-manifest.json') -Data ([ordered]@{
  portal_name = 'City of Montgomery Open Data Portal'
  portal_url = 'https://opendata.montgomeryal.gov/'
  datasets = $sourceManifest
})

$appData = [ordered]@{
  portalName = 'City of Montgomery Open Data Portal'
  portalUrl = 'https://opendata.montgomeryal.gov/'
  referenceDate = $referenceDate.ToString('yyyy-MM-dd')
  sources = $sourceManifest
  citywideTrend = [ordered]@{
    latestMonth = $latestTraffic.month
    roadwayMarkingsMiles = $latestTraffic.roadwayMarkingsMiles
    previousYearRoadwayMarkingsMiles = $latestTraffic.previousYearRoadwayMarkingsMiles
    momentumPercent = [math]::Round($cityTrafficMomentum, 1)
    cityServiceScore = $cityTrafficScore
  }
  methodology = @(
    'The application integrates real datasets from the City of Montgomery Open Data Portal, including planning and development indicators, public safety signals, and civic infrastructure data to generate neighborhood recommendations for new businesses.',
    'If the official export is too large for a static frontend, the repo stores a simplified JSON derivative while preserving the real schema and field names used in scoring.'
  )
  areas = $areaProfiles
}

$jsPayload = "window.MONTY_DATA = " + ($appData | ConvertTo-Json -Depth 8) + ";"
Set-Content -Path (Join-Path $OutputRoot 'montgomery-data.js') -Encoding UTF8 -Value $jsPayload







