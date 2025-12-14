// Rules for Cold/Mild/Hot and packing checklist + AQ health notes

// Determine general temperature band based on average daily temperature (°C)
export function tempBand(avgC) {
  if (avgC < 8) return "Cold";      // Below 8°C → Cold
  if (avgC <= 24) return "Mild";    // Between 8°C and 24°C → Mild
  return "Hot";                     // Above 24°C → Hot
}

// Translate numeric AQI level (1–5) into a readable label
// According to OpenWeather: 1=Good, 2=Fair, 3=Moderate, 4=Poor, 5=Very Poor
export function aqiMessage(aqi) {
  const map = { 1: "Good", 2: "Fair", 3: "Moderate", 4: "Poor", 5: "Very Poor" };
  return map[aqi] || "Unknown";     // Return label or "Unknown" if invalid value
}

// Compare measured pollutant concentrations to WHO-like baseline values
// and return details for pollutants above safe thresholds
export function pollutantAdvice(components) {
  // Baseline safe limits for each pollutant (µg/m³)
  const baselines = { pm2_5: 10, pm10: 20, no2: 40, o3: 60, so2: 20, co: 400, nh3: 20 };
  const elevated = []; // List to hold pollutants found above baseline

  // Iterate through all pollutant measurements returned by API
  Object.entries(components || {}).forEach(([k, v]) => {
    const base = baselines[k];
    // If pollutant exists in baselines and exceeds safe limit
    if (base && v > base) {
      elevated.push({
        pollutant: k.toUpperCase(),      // pollutant name (uppercase)
        measured: v,                     // measured concentration
        baseline: base,                  // baseline threshold
        multiple: (v / base).toFixed(1), // how many times above baseline
        // Custom risk message based on pollutant type
        risk: k.includes("pm")
          ? "May irritate lungs and worsen asthma."
          : k === "no2"
          ? "May affect respiratory function with prolonged exposure."
          : k === "o3"
          ? "Can cause throat irritation and chest discomfort outdoors."
          : k === "so2"
          ? "Irritant to eyes and airways, especially for asthmatics."
          : k === "co"
          ? "High levels reduce oxygen delivery; avoid strenuous activity."
          : k === "nh3"
          ? "Irritant to eyes and mucous membranes."
          : "General caution.",
      });
    }
  });
  return elevated; // Return array of elevated pollutant objects (if any)
}

// Build a dynamic packing checklist based on weather + air quality
export function packingChecklist(dayAgg, anyRain3d, aqiLevel, elevatedPollutants) {
  const items = new Set(); // Use Set to prevent duplicate items

  // Temperature-dependent clothing recommendations
  const band = tempBand(dayAgg.avgTempC);
  if (band === "Cold") {
    items.add("Warm jacket");
    items.add("Thermal layer");
    items.add("Beanie or scarf");
  } else if (band === "Mild") {
    items.add("Light jacket or hoodie");
    items.add("Layerable tees");
  } else {
    items.add("Breathable clothing");
    items.add("Hat");
    items.add("Electrolyte bottle");
  }

  // Add wind protection if strong wind predicted
  if (dayAgg.maxWindMs >= 8) items.add("Windproof outer layer");

  // Add rain protection if rain expected in next 3 days
  if (anyRain3d || dayAgg.totalRainMm > 0) {
    items.add("Umbrella");
    items.add("Waterproof jacket");
  }

  // Add health precautions for poor air quality (AQI > 1)
  if (aqiLevel > 1) {
    items.add("Mask for sensitive individuals");
    items.add("Avoid strenuous outdoor activity at peak hours");
  }

  // Add sunscreen for warm/sunny conditions
  if (dayAgg.maxTempC >= 18) items.add("Sunscreen SPF 30+");

  // Convert Set back to array and return final checklist
  return Array.from(items);
}
