# Technical Report (<=1500 words)

## 1. Design Process (maps to rubric "Design Process" 15%)
- Requirements to features table
- Client–Server contract (API spec for `/api/trip`)
- Data flow diagram and caching strategy
- Error handling and edge cases

## 2. Technical Knowledge (20%)
- Vue reactivity (v-model, v-if, v-for, events, moustache)
- No Vue-CLI rationale and bundler-free build
- Server architecture, external API integration, rate-limiting considerations
- Data aggregation: 3-day grouping, metrics computed (avg temp, max wind, total rain)
- AQI interpretation and pollutant rationale with sources (OpenWeather doc)

## 3. Client Program (15%)
- Screenshots, code style, naming, comments
- Innovative client features: saved cities, Compare-Day panel

## 4. Server Program (15%)
- Endpoint spec, sample JSON
- Caching layer (TTL), resilience to API failure
- Innovation: Pack Advisor service and AQ health explanations

## 5. Visual Impact (15%)
- UI choices, color system, accessibility notes
- Screenshots

## 6. Report presentation and writing (5%)
- Structure, clarity, figures (each figure = 100 words)

## 7. Innovation (15%)
- Why caching + health advisor are non-trivial
- How both client and server changed to support features
- Evidence it works (screenshots, JSON excerpt)
