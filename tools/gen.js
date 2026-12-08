#!/usr/bin/env node
/* TerraLedger generator: emits module configs (with generated validators / formatters /
   aggregators) and deterministic seed data files into <out>/modules and <out>/data. */
'use strict';
const fs = require('fs');
const path = require('path');

const OUT = process.argv[2] || '/home/claude/terraledger';
const SCALE = parseFloat(process.argv[3] || '1.2');

/* ---------- seeded helpers ---------- */
function rng(seed) { let a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const pick = (r, a) => a[Math.floor(r() * a.length)];
const int = (r, a, b) => a + Math.floor(r() * (b - a + 1));
const num = (r, a, b, d = 1) => +(a + r() * (b - a)).toFixed(d);
const dateBetween = (r, a, b) => { const t0 = Date.parse(a), t1 = Date.parse(b); return new Date(t0 + Math.floor(r() * (t1 - t0))).toISOString().slice(0, 10); };
const addDays = (iso, n) => new Date(Date.parse(iso) + n * 864e5).toISOString().slice(0, 10);
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

/* ---------- pools ---------- */
const FIRST = ['Aarav', 'Vivaan', 'Aditya', 'Arjun', 'Rohan', 'Kabir', 'Ishaan', 'Manoj', 'Suresh', 'Ramesh', 'Mahesh', 'Dinesh', 'Rajesh', 'Anil', 'Sunil', 'Vijay', 'Sanjay', 'Prakash', 'Harish', 'Naveen', 'Ananya', 'Diya', 'Priya', 'Kavita', 'Sunita', 'Lakshmi', 'Meena', 'Radha', 'Sita', 'Geeta', 'Pooja', 'Neha', 'Anjali', 'Savita', 'Usha', 'Bharat', 'Gopal', 'Hari', 'Kiran', 'Mohan'];
const LAST = ['Patil', 'Deshmukh', 'Reddy', 'Naidu', 'Singh', 'Yadav', 'Chauhan', 'Sharma', 'Verma', 'Gupta', 'Kulkarni', 'Jadhav', 'Pawar', 'Shinde', 'More', 'Choudhary', 'Bishnoi', 'Rathore', 'Meena', 'Patel', 'Desai', 'Solanki', 'Thakur', 'Mishra', 'Tiwari', 'Pillai', 'Nair', 'Gowda', 'Rao', 'Iyer', 'Das', 'Mondal', 'Sahu', 'Behera', 'Kaur', 'Gill', 'Sandhu', 'Dhillon', 'Bhat', 'Lone'];
const PLACES = ['Baramati', 'Nashik', 'Satara', 'Latur', 'Ahmednagar', 'Karnal', 'Hisar', 'Sirsa', 'Bathinda', 'Ludhiana', 'Guntur', 'Kurnool', 'Warangal', 'Nizamabad', 'Mandya', 'Hassan', 'Belagavi', 'Thanjavur', 'Erode', 'Salem', 'Palakkad', 'Wayanad', 'Anand', 'Mehsana', 'Junagadh', 'Rajkot', 'Kota', 'Alwar', 'Bikaner', 'Sri Ganganagar', 'Indore', 'Ujjain', 'Sehore', 'Vidisha', 'Raipur', 'Bilaspur', 'Cuttack', 'Sambalpur', 'Bardhaman', 'Nadia', 'Jorhat', 'Nagaon', 'Muzaffarpur', 'Darbhanga', 'Gorakhpur', 'Meerut', 'Bareilly', 'Agra', 'Dehradun', 'Nainital', 'Shimla', 'Kangra'];
const STATES = ['Maharashtra', 'Haryana', 'Punjab', 'Andhra Pradesh', 'Telangana', 'Karnataka', 'Tamil Nadu', 'Kerala', 'Gujarat', 'Rajasthan', 'Madhya Pradesh', 'Chhattisgarh', 'Odisha', 'West Bengal', 'Assam', 'Bihar', 'Uttar Pradesh', 'Uttarakhand', 'Himachal Pradesh'];
const CROP_BASE = ['Wheat', 'Rice', 'Maize', 'Sorghum', 'Pearl Millet', 'Finger Millet', 'Chickpea', 'Pigeon Pea', 'Green Gram', 'Black Gram', 'Lentil', 'Soybean', 'Groundnut', 'Mustard', 'Sunflower', 'Sesame', 'Cotton', 'Sugarcane', 'Jute', 'Tomato', 'Onion', 'Potato', 'Chilli', 'Brinjal', 'Okra', 'Cauliflower', 'Banana', 'Mango', 'Pomegranate', 'Turmeric'];
const CROP_CATS = { Wheat: 'Cereal', Rice: 'Cereal', Maize: 'Cereal', Sorghum: 'Millet', 'Pearl Millet': 'Millet', 'Finger Millet': 'Millet', Chickpea: 'Pulse', 'Pigeon Pea': 'Pulse', 'Green Gram': 'Pulse', 'Black Gram': 'Pulse', Lentil: 'Pulse', Soybean: 'Oilseed', Groundnut: 'Oilseed', Mustard: 'Oilseed', Sunflower: 'Oilseed', Sesame: 'Oilseed', Cotton: 'Fibre', Sugarcane: 'Cash Crop', Jute: 'Fibre', Tomato: 'Vegetable', Onion: 'Vegetable', Potato: 'Vegetable', Chilli: 'Spice', Brinjal: 'Vegetable', Okra: 'Vegetable', Cauliflower: 'Vegetable', Banana: 'Fruit', Mango: 'Fruit', Pomegranate: 'Fruit', Turmeric: 'Spice' };
const PRODUCTS_SPRAY = ['Imidacloprid 17.8 SL', 'Chlorpyrifos 20 EC', 'Emamectin Benzoate 5 SG', 'Lambda-cyhalothrin 5 EC', 'Mancozeb 75 WP', 'Carbendazim 50 WP', 'Azoxystrobin 23 SC', 'Glyphosate 41 SL', 'Pendimethalin 30 EC', 'Neem Oil 1500 ppm', 'Trichoderma viride', 'Beauveria bassiana', 'Propiconazole 25 EC', 'Thiamethoxam 25 WG'];
const PRODUCTS_FERT = ['Urea', 'DAP', 'MOP', 'SSP', 'NPK 19:19:19', 'NPK 10:26:26', 'Ammonium Sulphate', 'Zinc Sulphate', 'Vermicompost', 'Farmyard Manure', 'Boronated SSP', 'Potassium Nitrate'];
const PESTS = ['Fall Armyworm', 'Pink Bollworm', 'Whitefly', 'Aphids', 'Stem Borer', 'Leaf Folder', 'Thrips', 'Brown Plant Hopper', 'Fruit Borer', 'Locust Swarm', 'Mealybug', 'Red Spider Mite', 'Cutworm', 'Gram Pod Borer'];
const DISEASES = ['Wheat Rust', 'Rice Blast', 'Late Blight', 'Powdery Mildew', 'Downy Mildew', 'Bacterial Leaf Blight', 'Yellow Mosaic Virus', 'Fusarium Wilt', 'Anthracnose', 'Sheath Blight', 'Leaf Curl', 'Red Rot'];
const SYMPTOMS = ['Yellowing of lower leaves with brown spots', 'Wilting during midday despite adequate moisture', 'White powdery coating on leaf surface', 'Water-soaked lesions turning dark brown', 'Stunted growth and curled leaf margins', 'Orange pustules on leaves and stems', 'Dark streaks along stem base', 'Premature leaf drop and fruit rot'];
const COMPANY_A = ['Green', 'Agro', 'Kisan', 'Bharat', 'Sun', 'Terra', 'Harvest', 'Krishi', 'Annapurna', 'Gaia', 'Bio', 'Fresh', 'Rural', 'Navjeevan', 'Prakriti', 'Surya'];
const COMPANY_B = ['Seeds', 'Agritech', 'Fertilizers', 'Traders', 'Foods', 'Exports', 'Cooperative', 'Industries', 'Logistics', 'Biotech', 'Farms', 'Enterprises', 'Labs', 'Mills'];
const MANDIS = ['Vashi APMC', 'Azadpur Mandi', 'Lasalgaon', 'Pimpalgaon', 'Karnal Grain Market', 'Khanna Mandi', 'Guntur Yard', 'Bowenpally', 'Yeshwanthpur APMC', 'Koyambedu', 'Unjha Mandi', 'Rajkot Yard', 'Kota Mandi', 'Indore Mandi', 'Gultekdi Pune', 'Siliguri Market', 'Kolkata Posta', 'Lucknow Naka'];
const FARM_PRE = ['Sunrise', 'Green Valley', 'Riverbend', 'Lotus', 'Hilltop', 'Golden Fields', 'Monsoon', 'Banyan', 'Peacock', 'Tulsi', 'Kaveri', 'Godavari', 'Narmada', 'Sahyadri', 'Aravalli', 'Himalaya', 'Neem Grove', 'Mango Orchard'];
const FARM_SUF = ['Farm', 'Agro Estate', 'Orchards', 'Fields', 'Homestead', 'Plantation', 'Acres'];
const TASKS = ['Prepare seedbed', 'Sow seeds', 'Transplant seedlings', 'Weed the plot', 'Apply basal fertilizer', 'Check drip emitters', 'Scout for pests', 'Spray bio-pesticide', 'Irrigate block', 'Harvest produce', 'Grade and pack', 'Calibrate sensors', 'Clean storage', 'Repair fencing', 'Collect soil samples', 'Mulch rows', 'Prune orchard', 'Service pump', 'Load truck', 'Update field log'];
const NOTES = ['Follow standard operating procedure.', 'Weather permitting; reschedule if rain.', 'Verified by supervisor.', 'Needs follow-up next week.', 'Completed without issues.', 'Quantity adjusted after weighing.', 'Coordinate with warehouse team.', 'Customer requested priority handling.', 'Photos uploaded to field log.', 'Pending approval from farm manager.'];
const INV_ITEMS = ['Hybrid Maize Seed', 'Wheat Seed HD-2967', 'Paddy Seed Swarna', 'Urea 45kg Bag', 'DAP 50kg Bag', 'Drip Lateral 16mm', 'Mulch Film 25 micron', 'Knapsack Sprayer', 'Neem Cake', 'Vermicompost', 'HDPE Crate', 'Gunny Bag', 'Shade Net 50%', 'Sprinkler Nozzle', 'PVC Pipe 63mm', 'Tractor Diesel Filter', 'Pesticide Gloves', 'Soil Test Kit', 'Pheromone Trap', 'Cold Chain Ice Pack'];
const EQUIP = ['Mahindra 575 DI Tractor', 'John Deere 5050D', 'Sonalika Rotavator', 'Kubota Combine', 'Power Tiller', 'Boom Sprayer', 'Seed Drill', 'Paddy Transplanter', 'Drone Sprayer', 'Submersible Pump 5HP', 'Thresher', 'Trolley 4-wheel', 'Cultivator 9-tyne', 'Baler', 'Chaff Cutter'];
const MAKES = ['Mahindra', 'John Deere', 'Sonalika', 'Kubota', 'Escorts', 'TAFE', 'Swaraj', 'New Holland', 'Shaktiman', 'Kirloskar'];
const VET_DIAG = ['Mastitis', 'Foot and Mouth Disease', 'Bloat', 'Tick Fever', 'Milk Fever', 'Parasitic Worms', 'Respiratory Infection', 'Lameness', 'Routine Check-up', 'Vaccination Booster', 'Anaemia', 'Skin Infection'];
const BREEDS = { Cattle: ['Gir', 'Sahiwal', 'HF Cross', 'Jersey Cross', 'Red Sindhi'], Buffalo: ['Murrah', 'Jaffarabadi', 'Mehsana', 'Nili-Ravi'], Goat: ['Jamunapari', 'Beetal', 'Sirohi', 'Osmanabadi'], Sheep: ['Deccani', 'Marwari', 'Nellore'], Poultry: ['Kadaknath', 'Vanaraja', 'Leghorn'] };
const MODELS = ['X-200', 'Pro 45', 'Classic', 'Plus', 'Max', 'Elite', 'S-Series', 'DX'];
const PHONE_PRE = ['98', '97', '99', '94', '93', '90', '88', '70', '62'];
const AUDITORS = ['Bureau Veritas', 'SGS India', 'Control Union', 'Ecocert India', 'TUV Nord', 'NCML Audits'];
const LABS = ['AgriTest Labs', 'SoilCare Analytics', 'Krishi Vigyan Lab', 'Bharat Soil Lab', 'GreenCheck Diagnostics', 'NABL Agro Lab'];

/* ---------- field builders ---------- */
const norm = g => typeof g === 'function' ? g : Array.isArray(g) ? (r) => pick(r, g) : (r) => g;
const F = {
  text: (k, l, g, o = {}) => ({ k, l, t: 'text', g: norm(g), ...o }),
  area: (k, l, g, o = {}) => ({ k, l, t: 'textarea', g: norm(g), tbl: false, ...o }),
  sel: (k, l, list, o = {}) => ({ k, l, t: 'select', v: list, g: o.g || ((r) => pick(r, list)), ...o }),
  num: (k, l, min, max, d = 0, o = {}) => ({ k, l, t: 'number', min, max, dec: d, g: (r) => num(r, min, max, d), ...o }),
  money: (k, l, min, max, o = {}) => ({ k, l, t: 'money', min, max, g: (r) => Math.round(num(r, min, max, 0)), ...o }),
  pct: (k, l, min = 0, max = 100, d = 0, o = {}) => ({ k, l, t: 'number', min, max, dec: d, unit: '%', g: (r) => num(r, min, max, d), ...o }),
  date: (k, l, a, b, o = {}) => ({ k, l, t: 'date', g: (r) => dateBetween(r, a, b), ...o }),
  dateAfter: (k, l, from, minD, maxD, o = {}) => ({ k, l, t: 'date', g: (r, i, rec) => addDays(rec[from], int(r, minD, maxD)), ...o }),
  ref: (k, l, m, o = {}) => ({ k, l, t: 'select', t2: 'ref', ref: m, req: true, g: (r, i, rec, ctx) => ctx.refId(r, m), ...o }),
  bool: (k, l, p = 0.5, o = {}) => ({ k, l, t: 'bool', g: (r) => r() < p, ...o }),
  phone: (k = 'phone', l = 'Phone') => ({ k, l, t: 'phone', g: (r) => pick(r, PHONE_PRE) + String(int(r, 10000000, 99999999)) }),
  email: (k = 'email', l = 'Email', from) => ({ k, l, t: 'email', g: (r, i, rec) => String((rec[from] || 'user')).toLowerCase().replace(/[^a-z]+/g, '.').replace(/\.+$/, '') + int(r, 1, 99) + '@' + pick(r, ['mail.in', 'agromail.in', 'kisanmail.in', 'farmnet.in']) }),
  rating: (k = 'rating', l = 'Rating') => ({ k, l, t: 'number', min: 1, max: 5, dec: 1, unit: '★', g: (r) => num(r, 2.5, 5, 1) }),
};
F.ref = (k, l, m, o = {}) => ({ k, l, t: 'ref', ref: m, req: true, g: (r, i, rec, ctx) => ctx.refId(r, m), ...o });
const person = (r) => pick(r, FIRST) + ' ' + pick(r, LAST);
const company = (r) => pick(r, COMPANY_A) + ' ' + pick(r, COMPANY_B);
const place = (r) => pick(r, PLACES);
const code = (pre, a = 100000, b = 999999) => (r) => pre + int(r, a, b);
const regNo = (r) => pick(r, ['MH', 'KA', 'TN', 'GJ', 'PB', 'HR', 'AP', 'TS', 'UP', 'MP']) + String(int(r, 1, 49)).padStart(2, '0') + pick(r, ['AB', 'CD', 'EF', 'GH', 'JK', 'LM']) + int(r, 1000, 9999);
const D0 = '2024-01-01', D1 = '2026-11-30', DF = '2027-06-30';
const STATUS_GEN = (list, weights) => (r) => { const x = r(); let acc = 0; for (let i = 0; i < list.length; i++) { acc += weights[i]; if (x < acc) return list[i]; } return list[list.length - 1]; };

/* ---------- modules ---------- */
const MODS = [];
function M(id, title, singular, group, icon, prefix, n, titleField, fields, o = {}) { MODS.push({ id, title, singular, group, icon, prefix, n: o.fixed ? n : Math.round(n * SCALE), titleField, fields, desc: o.desc || '' }); }

const GROUPS = ['Land & Farms', 'Crops & Production', 'People & Equipment', 'Supply Chain', 'Market & Sales', 'Compliance & Risk', 'Finance', 'Livestock'];

/* ===== Land & Farms ===== */
M('farms', 'Farms', 'Farm', 'Land & Farms', '🌾', 'FRM', 120, 'name', [
  F.text('name', 'Farm Name', (r) => pick(r, FARM_PRE) + ' ' + pick(r, FARM_SUF), { req: true }),
  F.text('owner', 'Owner', person, { req: true }),
  F.sel('state', 'State', STATES, { filter: true }),
  F.text('district', 'District', place),
  F.num('area_ha', 'Area (ha)', 0.5, 80, 1, { unit: 'ha', req: true }),
  F.sel('soil_type', 'Soil Type', ['Alluvial', 'Black Cotton', 'Red Loam', 'Laterite', 'Sandy', 'Clay Loam', 'Saline'], { filter: true }),
  F.sel('water_source', 'Water Source', ['Borewell', 'Canal', 'River Lift', 'Farm Pond', 'Rain-fed', 'Open Well']),
  F.sel('ownership', 'Ownership', ['Owned', 'Leased', 'Co-operative', 'Family Trust']),
  F.num('lat', 'Latitude', 8, 32, 4, { tbl: false }),
  F.num('lng', 'Longitude', 69, 96, 4, { tbl: false }),
  F.phone(),
  F.sel('status', 'Status', ['Active', 'Fallow', 'Leased Out', 'Under Review'], { filter: true, g: STATUS_GEN(['Active', 'Fallow', 'Leased Out', 'Under Review'], [0.7, 0.12, 0.1, 0.08]) }),
  F.date('registered_on', 'Registered On', '2019-01-01', '2025-12-31', { tbl: false }),
], { fixed: false });

M('fields', 'Fields & Plots', 'Field', 'Land & Farms', '🟫', 'FLD', 600, 'name', [
  F.text('name', 'Plot Name', (r) => 'Plot ' + pick(r, 'ABCDEFGH'.split('')) + '-' + int(r, 1, 60), { req: true }),
  F.ref('farm', 'Farm', 'farms'),
  F.num('area_ha', 'Area (ha)', 0.2, 12, 2, { unit: 'ha', req: true }),
  F.sel('soil_type', 'Soil Type', ['Alluvial', 'Black Cotton', 'Red Loam', 'Laterite', 'Sandy', 'Clay Loam'], { filter: true }),
  F.sel('irrigation', 'Irrigation', ['Drip', 'Sprinkler', 'Flood', 'Furrow', 'Rain-fed'], { filter: true }),
  F.sel('slope', 'Slope', ['Flat', 'Gentle', 'Moderate', 'Steep']),
  F.num('ph', 'Soil pH', 4.5, 9, 1),
  F.ref('current_crop', 'Current Crop', 'crops'),
  F.sel('status', 'Status', ['Sown', 'Growing', 'Fallow', 'Harvested', 'Preparing'], { filter: true }),
  F.num('elevation_m', 'Elevation (m)', 5, 1800, 0, { tbl: false, unit: 'm' }),
]);

M('soil_tests', 'Soil Tests', 'Soil Test', 'Land & Farms', '🧪', 'SOL', 900, 'id', [
  F.ref('field', 'Field', 'fields'),
  F.date('tested_on', 'Tested On', D0, D1, { req: true }),
  F.text('lab', 'Lab', LABS),
  F.num('ph', 'pH', 4.5, 9, 1),
  F.num('nitrogen', 'Nitrogen (kg/ha)', 80, 420, 0),
  F.num('phosphorus', 'Phosphorus (kg/ha)', 8, 90, 0),
  F.num('potassium', 'Potassium (kg/ha)', 80, 520, 0),
  F.num('organic_carbon', 'Organic Carbon (%)', 0.1, 1.8, 2, { unit: '%' }),
  F.num('ec', 'EC (dS/m)', 0.1, 4, 2, { tbl: false }),
  F.sel('recommendation', 'Recommendation', ['Add Nitrogen', 'Add Phosphorus', 'Lime Application', 'Gypsum Application', 'Organic Matter', 'No Action'], { filter: true }),
  F.sel('status', 'Status', ['Pending', 'Completed', 'Reviewed'], { filter: true, g: STATUS_GEN(['Pending', 'Completed', 'Reviewed'], [0.1, 0.5, 0.4]) }),
]);

M('irrigation_zones', 'Irrigation Zones', 'Irrigation Zone', 'Land & Farms', '💧', 'IRZ', 300, 'name', [
  F.text('name', 'Zone', (r) => 'Zone ' + pick(r, ['N', 'S', 'E', 'W', 'C']) + int(r, 1, 30), { req: true }),
  F.ref('farm', 'Farm', 'farms'),
  F.sel('method', 'Method', ['Drip', 'Sprinkler', 'Flood', 'Centre Pivot', 'Furrow'], { filter: true }),
  F.num('area_ha', 'Area (ha)', 0.5, 20, 1, { unit: 'ha' }),
  F.num('pump_kw', 'Pump (kW)', 1.5, 22, 1),
  F.num('flow_lpm', 'Flow (L/min)', 60, 900, 0),
  F.sel('schedule', 'Schedule', ['Daily 6am', 'Alternate Days', 'Twice Weekly', 'Sensor-driven', 'Manual']),
  F.date('last_service', 'Last Service', D0, D1),
  F.sel('status', 'Status', ['Running', 'Idle', 'Fault', 'Maintenance'], { filter: true, g: STATUS_GEN(['Running', 'Idle', 'Fault', 'Maintenance'], [0.45, 0.35, 0.08, 0.12]) }),
]);

M('sensors', 'IoT Sensors', 'Sensor', 'Land & Farms', '📡', 'SNS', 700, 'device_id', [
  F.text('device_id', 'Device ID', code('SN-', 100000, 999999), { req: true }),
  F.sel('type', 'Type', ['Soil Moisture', 'Temperature', 'Humidity', 'Rain Gauge', 'EC / Salinity', 'Leaf Wetness', 'Water Flow', 'Light PAR'], { filter: true }),
  F.ref('field', 'Field', 'fields'),
  F.num('battery', 'Battery (%)', 3, 100, 0, { unit: '%' }),
  F.text('firmware', 'Firmware', (r) => 'v' + int(r, 1, 4) + '.' + int(r, 0, 9) + '.' + int(r, 0, 9)),
  F.text('vendor', 'Vendor', company),
  F.date('installed_on', 'Installed On', '2022-01-01', D1),
  F.date('last_seen', 'Last Seen', '2026-09-01', D1),
  F.sel('status', 'Status', ['Online', 'Offline', 'Low Battery', 'Maintenance'], { filter: true, g: STATUS_GEN(['Online', 'Offline', 'Low Battery', 'Maintenance'], [0.72, 0.1, 0.12, 0.06]) }),
]);

M('workers', 'Workers', 'Worker', 'People & Equipment', '👷', 'WRK', 400, 'name', [
  F.text('name', 'Name', person, { req: true }),
  F.sel('role', 'Role', ['Farm Manager', 'Supervisor', 'Tractor Operator', 'Irrigation Technician', 'Field Labourer', 'Drone Pilot', 'Agronomist', 'Storekeeper', 'Driver'], { filter: true }),
  F.phone(),
  F.email('email', 'Email', 'name'),
  F.ref('farm', 'Farm', 'farms'),
  F.date('joined_on', 'Joined On', '2016-01-01', D1),
  F.money('daily_wage', 'Daily Wage (₹)', 350, 2200),
  F.sel('skill', 'Skill Level', ['Beginner', 'Intermediate', 'Advanced', 'Expert']),
  F.text('village', 'Village', place, { tbl: false }),
  F.sel('status', 'Status', ['Active', 'On Leave', 'Resigned'], { filter: true, g: STATUS_GEN(['Active', 'On Leave', 'Resigned'], [0.82, 0.1, 0.08]) }),
]);

M('sensor_alerts', 'Sensor Alerts', 'Alert', 'Land & Farms', '🚨', 'ALT', 1200, 'id', [
  F.ref('sensor', 'Sensor', 'sensors'),
  F.sel('severity', 'Severity', ['Low', 'Medium', 'High', 'Critical'], { filter: true, g: STATUS_GEN(['Low', 'Medium', 'High', 'Critical'], [0.35, 0.35, 0.22, 0.08]) }),
  F.sel('type', 'Alert Type', ['Moisture Low', 'Moisture High', 'Frost Risk', 'Heat Stress', 'Battery Low', 'Signal Lost', 'Flow Anomaly', 'Salinity Spike'], { filter: true }),
  F.text('message', 'Message', (r, i, rec) => rec.type + ' threshold crossed', { tbl: true }),
  F.num('reading', 'Reading', 0, 100, 1),
  F.date('raised_on', 'Raised On', D0, D1, { req: true }),
  F.ref('assigned_to', 'Assigned To', 'workers'),
  F.sel('status', 'Status', ['Open', 'Acknowledged', 'Resolved'], { filter: true, g: STATUS_GEN(['Open', 'Acknowledged', 'Resolved'], [0.18, 0.17, 0.65]) }),
]);

M('weather_logs', 'Weather Logs', 'Weather Log', 'Land & Farms', '⛅', 'WTH', 1200, 'id', [
  F.ref('farm', 'Farm', 'farms'),
  F.date('date', 'Date', D0, D1, { req: true }),
  F.num('temp_max', 'Max Temp (°C)', 18, 47, 1, { unit: '°C' }),
  F.num('temp_min', 'Min Temp (°C)', 2, 30, 1, { unit: '°C' }),
  F.num('rainfall_mm', 'Rainfall (mm)', 0, 140, 1, { unit: 'mm' }),
  F.pct('humidity', 'Humidity (%)', 15, 98, 0),
  F.num('wind_kmph', 'Wind (km/h)', 1, 55, 0),
  F.num('uv_index', 'UV Index', 1, 12, 0, { tbl: false }),
  F.sel('condition', 'Condition', ['Clear', 'Cloudy', 'Rain', 'Thunderstorm', 'Fog', 'Heatwave', 'Cold Wave'], { filter: true }),
  F.sel('source', 'Source', ['On-farm Station', 'IMD', 'Satellite']),
]);

M('drone_surveys', 'Drone Surveys', 'Drone Survey', 'Land & Farms', '🛩️', 'DRN', 400, 'id', [
  F.ref('field', 'Field', 'fields'),
  F.date('flown_on', 'Flown On', D0, D1, { req: true }),
  F.ref('pilot', 'Pilot', 'workers'),
  F.num('altitude_m', 'Altitude (m)', 30, 120, 0, { unit: 'm' }),
  F.pct('coverage', 'Coverage (%)', 70, 100, 0),
  F.num('ndvi_avg', 'Avg NDVI', 0.1, 0.95, 2),
  F.num('issues_found', 'Issues Found', 0, 14, 0),
  F.sel('status', 'Status', ['Scheduled', 'Flown', 'Processed', 'Reported'], { filter: true }),
  F.area('report_note', 'Report Note', NOTES),
]);

M('satellite_readings', 'Satellite Readings', 'Satellite Reading', 'Land & Farms', '🛰️', 'SAT', 1000, 'id', [
  F.ref('field', 'Field', 'fields'),
  F.date('captured_on', 'Captured On', D0, D1, { req: true }),
  F.num('ndvi', 'NDVI', 0.05, 0.92, 2),
  F.num('evi', 'EVI', 0.05, 0.85, 2),
  F.num('moisture_index', 'Moisture Index', 0.05, 0.9, 2),
  F.pct('cloud_cover', 'Cloud Cover (%)', 0, 90, 0),
  F.sel('provider', 'Provider', ['Sentinel-2', 'Landsat 9', 'Resourcesat-2', 'PlanetScope'], { filter: true }),
  F.sel('anomaly', 'Anomaly', ['None', 'Water Stress', 'Nutrient Deficiency', 'Pest Pressure', 'Waterlogging'], { filter: true, g: STATUS_GEN(['None', 'Water Stress', 'Nutrient Deficiency', 'Pest Pressure', 'Waterlogging'], [0.6, 0.15, 0.1, 0.1, 0.05]) }),
]);

/* ===== Crops & Production ===== */
M('crops', 'Crop Catalogue', 'Crop', 'Crops & Production', '🌱', 'CRP', 60, 'name', [
  F.text('name', 'Crop / Variety', (r, i) => CROP_BASE[i % CROP_BASE.length] + (i >= CROP_BASE.length ? ' (Hybrid)' : ' (Local)'), { req: true }),
  F.sel('category', 'Category', ['Cereal', 'Millet', 'Pulse', 'Oilseed', 'Fibre', 'Cash Crop', 'Vegetable', 'Spice', 'Fruit'], { filter: true, g: (r, i) => CROP_CATS[CROP_BASE[i % CROP_BASE.length]] }),
  F.sel('season', 'Season', ['Kharif', 'Rabi', 'Zaid', 'Perennial'], { filter: true }),
  F.num('duration_days', 'Duration (days)', 60, 330, 0),
  F.num('water_need_mm', 'Water Need (mm)', 250, 2200, 0),
  F.num('seed_rate', 'Seed Rate (kg/ha)', 2, 120, 1),
  F.num('yield_t_ha', 'Typical Yield (t/ha)', 0.6, 80, 1),
  F.money('msp', 'MSP (₹/quintal)', 1200, 9000),
  F.sel('status', 'Status', ['Recommended', 'Allowed', 'Discouraged'], { filter: true }),
], { fixed: true });

M('crop_cycles', 'Crop Cycles', 'Crop Cycle', 'Crops & Production', '🔄', 'CYC', 800, 'id', [
  F.ref('field', 'Field', 'fields'),
  F.ref('crop', 'Crop', 'crops'),
  F.date('sowing_date', 'Sowing Date', D0, D1, { req: true }),
  F.dateAfter('expected_harvest', 'Expected Harvest', 'sowing_date', 70, 260),
  F.text('seed_variety', 'Seed Variety', (r) => pick(r, ['HD-2967', 'Pusa-44', 'MH-2', 'JS-335', 'PB-1509', 'Co-86032', 'DHM-117', 'RCH-659']), { tbl: false }),
  F.num('area_ha', 'Area (ha)', 0.2, 12, 2, { unit: 'ha' }),
  F.sel('stage', 'Stage', ['Sowing', 'Vegetative', 'Flowering', 'Grain Fill', 'Harvest Ready', 'Harvested'], { filter: true }),
  F.num('expected_yield_t', 'Expected Yield (t)', 0.5, 90, 1),
  F.sel('health', 'Crop Health', ['Excellent', 'Good', 'Fair', 'Poor'], { filter: true, g: STATUS_GEN(['Excellent', 'Good', 'Fair', 'Poor'], [0.2, 0.5, 0.22, 0.08]) }),
  F.sel('status', 'Status', ['Planned', 'Active', 'Completed', 'Abandoned'], { filter: true, g: STATUS_GEN(['Planned', 'Active', 'Completed', 'Abandoned'], [0.1, 0.45, 0.4, 0.05]) }),
]);

M('warehouses', 'Warehouses', 'Warehouse', 'Supply Chain', '🏬', 'WHS', 60, 'name', [
  F.text('name', 'Warehouse', (r) => place(r) + ' ' + pick(r, ['Grain Store', 'Cold Hub', 'Silo', 'Storage Yard', 'Agri Depot']), { req: true }),
  F.ref('farm', 'Farm', 'farms'),
  F.sel('type', 'Type', ['Dry Store', 'Cold Storage', 'Silo', 'Open Yard', 'Controlled Atmosphere'], { filter: true }),
  F.num('capacity_t', 'Capacity (t)', 50, 5000, 0),
  F.num('used_t', 'Used (t)', 0, 4200, 0),
  F.sel('state', 'State', STATES),
  F.ref('manager', 'Manager', 'workers'),
  F.num('temp_c', 'Temp (°C)', 2, 32, 1, { unit: '°C' }),
  F.sel('status', 'Status', ['Operational', 'Near Full', 'Under Maintenance'], { filter: true }),
], { fixed: true });

M('harvests', 'Harvest Records', 'Harvest', 'Crops & Production', '🧺', 'HRV', 1000, 'id', [
  F.ref('cycle', 'Crop Cycle', 'crop_cycles'),
  F.date('harvested_on', 'Harvested On', D0, D1, { req: true }),
  F.num('quantity_t', 'Quantity (t)', 0.3, 85, 1, { unit: 't', req: true }),
  F.pct('moisture', 'Moisture (%)', 8, 24, 1),
  F.sel('grade', 'Grade', ['A', 'B', 'C'], { filter: true, g: STATUS_GEN(['A', 'B', 'C'], [0.45, 0.4, 0.15]) }),
  F.ref('storage', 'Storage', 'warehouses'),
  F.num('crew_size', 'Crew Size', 2, 40, 0),
  F.money('labor_cost', 'Labour Cost (₹)', 2000, 90000),
  F.text('quality_note', 'Quality Note', NOTES, { tbl: false }),
  F.sel('status', 'Status', ['Recorded', 'Verified', 'Dispatched'], { filter: true }),
]);

M('spray_records', 'Spray Records', 'Spray Record', 'Crops & Production', '🧴', 'SPR', 800, 'id', [
  F.ref('field', 'Field', 'fields'),
  F.text('product', 'Product', PRODUCTS_SPRAY, { req: true }),
  F.sel('type', 'Type', ['Insecticide', 'Herbicide', 'Fungicide', 'Bio-agent'], { filter: true }),
  F.num('dose', 'Dose (L/ha)', 0.2, 4, 2),
  F.date('applied_on', 'Applied On', D0, D1, { req: true }),
  F.ref('applicator', 'Applicator', 'workers'),
  F.bool('weather_ok', 'Weather OK', 0.85),
  F.num('phi_days', 'PHI (days)', 0, 30, 0),
  F.sel('status', 'Status', ['Planned', 'Applied', 'Verified'], { filter: true }),
]);

M('fertilizer_applications', 'Fertilizer Applications', 'Fertilizer Application', 'Crops & Production', '🧂', 'FRT', 800, 'id', [
  F.ref('field', 'Field', 'fields'),
  F.text('product', 'Product', PRODUCTS_FERT, { req: true }),
  F.num('qty_kg', 'Quantity (kg)', 10, 1200, 0),
  F.date('applied_on', 'Applied On', D0, D1, { req: true }),
  F.sel('method', 'Method', ['Broadcast', 'Band Placement', 'Fertigation', 'Foliar', 'Top Dressing'], { filter: true }),
  F.money('cost', 'Cost (₹)', 300, 60000),
  F.ref('applicator', 'Applicator', 'workers'),
  F.sel('status', 'Status', ['Planned', 'Applied', 'Verified'], { filter: true }),
]);

M('pest_incidents', 'Pest Incidents', 'Pest Incident', 'Crops & Production', '🐛', 'PST', 600, 'id', [
  F.ref('field', 'Field', 'fields'),
  F.text('pest', 'Pest', PESTS, { req: true }),
  F.sel('severity', 'Severity', ['Low', 'Moderate', 'Severe', 'Outbreak'], { filter: true }),
  F.date('reported_on', 'Reported On', D0, D1, { req: true }),
  F.num('affected_ha', 'Affected Area (ha)', 0.1, 10, 1),
  F.sel('treatment', 'Treatment', ['Bio-control', 'Chemical Spray', 'Trap Crop', 'Manual Removal', 'Monitoring Only']),
  F.ref('reported_by', 'Reported By', 'workers'),
  F.sel('status', 'Status', ['Reported', 'Under Treatment', 'Controlled', 'Closed'], { filter: true }),
]);

M('disease_reports', 'Disease Reports', 'Disease Report', 'Crops & Production', '🦠', 'DIS', 400, 'disease', [
  F.text('disease', 'Disease', DISEASES, { req: true }),
  F.ref('crop', 'Crop', 'crops'),
  F.ref('field', 'Field', 'fields'),
  F.area('symptoms', 'Symptoms', SYMPTOMS),
  F.date('reported_on', 'Reported On', D0, D1),
  F.sel('severity', 'Severity', ['Mild', 'Moderate', 'Severe'], { filter: true }),
  F.bool('confirmed', 'Lab Confirmed', 0.6),
  F.text('lab', 'Lab', LABS),
  F.sel('status', 'Status', ['Open', 'Treating', 'Resolved'], { filter: true }),
]);

M('experiments', 'Field Experiments', 'Experiment', 'Crops & Production', '🔬', 'EXP', 150, 'title', [
  F.text('title', 'Title', (r) => pick(r, ['Drip vs Flood', 'Bio-stimulant trial', 'Cover crop effect', 'Seed priming', 'Intercropping layout', 'Mulch types', 'Zero-till comparison', 'Foliar nutrition']) + ' #' + int(r, 1, 99), { req: true }),
  F.ref('field', 'Field', 'fields'),
  F.area('hypothesis', 'Hypothesis', ['Treatment improves yield by at least 8%.', 'Water use drops without yield penalty.', 'Soil organic carbon increases over two seasons.']),
  F.date('start_date', 'Start Date', '2024-01-01', '2026-06-30'),
  F.dateAfter('end_date', 'End Date', 'start_date', 60, 300),
  F.ref('lead', 'Lead', 'workers'),
  F.num('treatments', 'Treatments', 2, 8, 0),
  F.num('replicates', 'Replicates', 2, 6, 0),
  F.sel('outcome', 'Outcome', ['Pending', 'Positive', 'Neutral', 'Negative'], { filter: true }),
  F.sel('status', 'Status', ['Planned', 'Running', 'Analysis', 'Published'], { filter: true }),
]);

/* ===== People & Equipment ===== */
M('attendance', 'Attendance', 'Attendance', 'People & Equipment', '🗓️', 'ATT', 1200, 'id', [
  F.ref('worker', 'Worker', 'workers'),
  F.date('date', 'Date', D0, D1, { req: true }),
  F.text('check_in', 'Check-in', (r) => String(int(r, 5, 9)).padStart(2, '0') + ':' + pick(r, ['00', '10', '15', '30', '45'])),
  F.num('hours', 'Hours', 0, 12, 1),
  F.sel('task_type', 'Task Type', ['Sowing', 'Weeding', 'Irrigation', 'Harvesting', 'Spraying', 'Packing', 'Machine Work', 'Maintenance'], { filter: true }),
  F.num('overtime', 'Overtime (h)', 0, 4, 1),
  F.ref('supervisor', 'Supervisor', 'workers'),
  F.sel('status', 'Status', ['Present', 'Absent', 'Half Day', 'Leave'], { filter: true, g: STATUS_GEN(['Present', 'Absent', 'Half Day', 'Leave'], [0.78, 0.08, 0.1, 0.04]) }),
]);

M('tasks', 'Farm Tasks', 'Task', 'People & Equipment', '✅', 'TSK', 1200, 'title', [
  F.text('title', 'Task', TASKS, { req: true }),
  F.ref('field', 'Field', 'fields'),
  F.ref('assigned_to', 'Assigned To', 'workers'),
  F.sel('priority', 'Priority', ['Low', 'Medium', 'High', 'Urgent'], { filter: true }),
  F.date('due_date', 'Due Date', D0, DF, { req: true }),
  F.sel('category', 'Category', ['Cultivation', 'Irrigation', 'Protection', 'Harvest', 'Maintenance', 'Logistics'], { filter: true }),
  F.num('est_hours', 'Est. Hours', 0.5, 16, 1),
  F.area('notes', 'Notes', NOTES),
  F.sel('status', 'Status', ['To Do', 'In Progress', 'Blocked', 'Done'], { filter: true, g: STATUS_GEN(['To Do', 'In Progress', 'Blocked', 'Done'], [0.2, 0.2, 0.06, 0.54]) }),
]);

M('equipment', 'Equipment', 'Equipment', 'People & Equipment', '🚜', 'EQP', 250, 'name', [
  F.text('name', 'Equipment', EQUIP, { req: true }),
  F.sel('type', 'Type', ['Tractor', 'Harvester', 'Sprayer', 'Pump', 'Tillage', 'Drone', 'Trailer', 'Processing'], { filter: true }),
  F.text('make', 'Make', MAKES),
  F.text('model', 'Model', MODELS),
  F.date('purchased_on', 'Purchased On', '2015-01-01', '2026-06-30'),
  F.money('cost', 'Cost (₹)', 40000, 2500000),
  F.ref('farm', 'Farm', 'farms'),
  F.num('hours_used', 'Hours Used', 10, 9000, 0),
  F.sel('status', 'Status', ['Available', 'In Use', 'Under Repair', 'Retired'], { filter: true, g: STATUS_GEN(['Available', 'In Use', 'Under Repair', 'Retired'], [0.45, 0.35, 0.12, 0.08]) }),
]);

M('maintenance_logs', 'Maintenance Logs', 'Maintenance Log', 'People & Equipment', '🛠️', 'MNT', 800, 'id', [
  F.ref('equipment', 'Equipment', 'equipment'),
  F.date('serviced_on', 'Serviced On', D0, D1, { req: true }),
  F.sel('type', 'Type', ['Routine Service', 'Repair', 'Oil Change', 'Tyre Replacement', 'Calibration', 'Overhaul'], { filter: true }),
  F.money('cost', 'Cost (₹)', 500, 120000),
  F.text('technician', 'Technician', person),
  F.dateAfter('next_due', 'Next Due', 'serviced_on', 60, 200),
  F.area('notes', 'Notes', NOTES),
  F.sel('status', 'Status', ['Scheduled', 'Completed', 'Overdue'], { filter: true }),
]);

M('fuel_logs', 'Fuel Logs', 'Fuel Log', 'People & Equipment', '⛽', 'FUL', 900, 'id', [
  F.ref('equipment', 'Equipment', 'equipment'),
  F.date('date', 'Date', D0, D1, { req: true }),
  F.num('litres', 'Litres', 5, 220, 1),
  F.num('rate', 'Rate (₹/L)', 84, 110, 2),
  F.money('amount', 'Amount (₹)', 400, 24000, { g: (r, i, rec) => Math.round(rec.litres * rec.rate) }),
  F.num('meter_hours', 'Meter (h)', 10, 9000, 0),
  F.ref('filled_by', 'Filled By', 'workers'),
  F.text('station', 'Station', company, { tbl: false }),
  F.sel('payment_mode', 'Payment', ['Cash', 'Fleet Card', 'UPI', 'Credit']),
]);

M('vehicles', 'Vehicles', 'Vehicle', 'Supply Chain', '🚚', 'VEH', 120, 'reg_no', [
  F.text('reg_no', 'Reg. No', regNo, { req: true }),
  F.sel('type', 'Type', ['Mini Truck', 'Pickup', 'Truck 10T', 'Reefer Van', 'Tractor Trolley', 'Tanker'], { filter: true }),
  F.num('capacity_t', 'Capacity (t)', 0.5, 25, 1),
  F.text('make', 'Make', ['Tata', 'Ashok Leyland', 'Mahindra', 'Eicher', 'Bharat Benz']),
  F.date('insurance_expiry', 'Insurance Expiry', '2026-01-01', '2027-12-31'),
  F.date('last_service', 'Last Service', D0, D1),
  F.ref('farm', 'Base Farm', 'farms'),
  F.sel('status', 'Status', ['Available', 'On Trip', 'Maintenance'], { filter: true }),
], { fixed: false });

M('drivers', 'Drivers', 'Driver', 'Supply Chain', '🧑‍✈️', 'DRV', 120, 'name', [
  F.text('name', 'Name', person, { req: true }),
  F.text('license_no', 'License No', (r) => pick(r, ['MH', 'KA', 'GJ', 'PB', 'TN']) + int(r, 10, 99) + int(r, 2010, 2024) + int(r, 1000000, 9999999)),
  F.phone(),
  F.num('experience', 'Experience (yrs)', 1, 30, 0),
  F.ref('vehicle', 'Assigned Vehicle', 'vehicles'),
  F.date('license_expiry', 'License Expiry', '2026-06-01', '2031-12-31'),
  F.rating(),
  F.sel('status', 'Status', ['Available', 'On Trip', 'On Leave'], { filter: true }),
]);

/* ===== Supply Chain ===== */
M('suppliers', 'Suppliers', 'Supplier', 'Supply Chain', '🏭', 'SUP', 150, 'name', [
  F.text('name', 'Supplier', company, { req: true }),
  F.sel('category', 'Category', ['Seeds', 'Fertilizer', 'Pesticide', 'Irrigation', 'Machinery', 'Packaging', 'Feed', 'Veterinary'], { filter: true }),
  F.text('contact', 'Contact Person', person),
  F.phone(),
  F.email('email', 'Email', 'name'),
  F.sel('state', 'State', STATES),
  F.rating(),
  F.sel('payment_terms', 'Payment Terms', ['Advance', 'Net 15', 'Net 30', 'Net 45', 'COD']),
  F.date('since', 'Supplier Since', '2012-01-01', '2026-06-30', { tbl: false }),
  F.sel('status', 'Status', ['Approved', 'Probation', 'Blacklisted'], { filter: true, g: STATUS_GEN(['Approved', 'Probation', 'Blacklisted'], [0.8, 0.15, 0.05]) }),
]);

M('inventory', 'Inventory', 'Inventory Item', 'Supply Chain', '📦', 'INV', 500, 'item', [
  F.text('item', 'Item', INV_ITEMS, { req: true }),
  F.sel('category', 'Category', ['Seeds', 'Fertilizer', 'Pesticide', 'Irrigation', 'Packaging', 'Spare Parts', 'Safety', 'Tools'], { filter: true }),
  F.text('sku', 'SKU', code('SKU-', 10000, 99999)),
  F.sel('unit', 'Unit', ['kg', 'bag', 'litre', 'piece', 'metre', 'roll', 'box']),
  F.num('qty', 'Qty on Hand', 0, 2500, 0, { req: true }),
  F.num('reorder_level', 'Reorder Level', 10, 400, 0),
  F.money('unit_cost', 'Unit Cost (₹)', 20, 6500),
  F.ref('warehouse', 'Warehouse', 'warehouses'),
  F.ref('supplier', 'Supplier', 'suppliers'),
  F.date('expiry', 'Expiry', '2026-06-01', '2028-12-31', { tbl: false }),
  F.sel('status', 'Status', ['In Stock', 'Low Stock', 'Out of Stock', 'Expired'], { filter: true, g: STATUS_GEN(['In Stock', 'Low Stock', 'Out of Stock', 'Expired'], [0.6, 0.22, 0.12, 0.06]) }),
]);

M('purchase_orders', 'Purchase Orders', 'Purchase Order', 'Supply Chain', '🧾', 'PO', 700, 'id', [
  F.ref('supplier', 'Supplier', 'suppliers'),
  F.date('ordered_on', 'Ordered On', D0, D1, { req: true }),
  F.dateAfter('expected_on', 'Expected On', 'ordered_on', 3, 30),
  F.num('items', 'Line Items', 1, 24, 0),
  F.money('amount', 'Amount (₹)', 2000, 900000, { req: true }),
  F.sel('payment_status', 'Payment', ['Unpaid', 'Partial', 'Paid'], { filter: true }),
  F.ref('approver', 'Approver', 'workers'),
  F.area('notes', 'Notes', NOTES),
  F.sel('status', 'Status', ['Draft', 'Approved', 'Ordered', 'Received', 'Cancelled'], { filter: true, g: STATUS_GEN(['Draft', 'Approved', 'Ordered', 'Received', 'Cancelled'], [0.08, 0.12, 0.2, 0.55, 0.05]) }),
]);

M('cold_storage_logs', 'Cold Storage Logs', 'Cold Storage Log', 'Supply Chain', '❄️', 'CLD', 1000, 'id', [
  F.ref('warehouse', 'Warehouse', 'warehouses'),
  F.date('logged_on', 'Logged On', D0, D1, { req: true }),
  F.num('temp_c', 'Temp (°C)', -2, 14, 1, { unit: '°C' }),
  F.pct('humidity', 'Humidity (%)', 55, 98, 0),
  F.sel('power', 'Power', ['Grid', 'Generator', 'Solar', 'Outage'], { filter: true }),
  F.num('door_open_min', 'Door Open (min)', 0, 90, 0),
  F.sel('alert', 'Alert', ['None', 'Temp High', 'Humidity High', 'Power Fail', 'Door Open'], { filter: true, g: STATUS_GEN(['None', 'Temp High', 'Humidity High', 'Power Fail', 'Door Open'], [0.75, 0.08, 0.07, 0.04, 0.06]) }),
]);

M('shipments', 'Shipments', 'Shipment', 'Supply Chain', '🛣️', 'SHP', 800, 'id', [
  F.ref('order', 'Sales Order', 'sales_orders'),
  F.ref('vehicle', 'Vehicle', 'vehicles'),
  F.ref('driver', 'Driver', 'drivers'),
  F.text('origin', 'Origin', place),
  F.text('destination', 'Destination', place),
  F.date('dispatched_on', 'Dispatched On', D0, D1, { req: true }),
  F.dateAfter('eta', 'ETA', 'dispatched_on', 1, 6),
  F.num('distance_km', 'Distance (km)', 20, 2400, 0),
  F.num('load_t', 'Load (t)', 0.5, 24, 1),
  F.money('freight', 'Freight (₹)', 1500, 160000),
  F.sel('status', 'Status', ['Scheduled', 'In Transit', 'Delivered', 'Delayed', 'Cancelled'], { filter: true, g: STATUS_GEN(['Scheduled', 'In Transit', 'Delivered', 'Delayed', 'Cancelled'], [0.08, 0.1, 0.72, 0.07, 0.03]) }),
]);

/* ===== Market & Sales ===== */
M('buyers', 'Buyers', 'Buyer', 'Market & Sales', '🤝', 'BUY', 200, 'name', [
  F.text('name', 'Buyer', company, { req: true }),
  F.sel('type', 'Type', ['Mandi Trader', 'Processor', 'Retailer', 'Exporter', 'Co-operative', 'Government Agency'], { filter: true }),
  F.text('contact', 'Contact', person),
  F.phone(),
  F.email('email', 'Email', 'name'),
  F.sel('state', 'State', STATES),
  F.money('credit_limit', 'Credit Limit (₹)', 50000, 20000000),
  F.rating(),
  F.date('since', 'Customer Since', '2014-01-01', '2026-06-30', { tbl: false }),
  F.sel('status', 'Status', ['Active', 'On Hold', 'Closed'], { filter: true, g: STATUS_GEN(['Active', 'On Hold', 'Closed'], [0.82, 0.12, 0.06]) }),
]);

M('sales_orders', 'Sales Orders', 'Sales Order', 'Market & Sales', '💰', 'SAL', 1200, 'id', [
  F.ref('buyer', 'Buyer', 'buyers'),
  F.ref('crop', 'Crop', 'crops'),
  F.num('quantity_t', 'Quantity (t)', 0.5, 120, 1, { req: true }),
  F.money('price_per_t', 'Price (₹/t)', 9000, 120000),
  F.money('total', 'Total (₹)', 5000, 9000000, { g: (r, i, rec) => Math.round(rec.quantity_t * rec.price_per_t) }),
  F.date('ordered_on', 'Ordered On', D0, D1, { req: true }),
  F.dateAfter('delivery_on', 'Delivery On', 'ordered_on', 2, 30),
  F.sel('channel', 'Channel', ['Mandi', 'Direct', 'Contract', 'Export', 'e-NAM'], { filter: true }),
  F.sel('payment_status', 'Payment', ['Pending', 'Partial', 'Paid'], { filter: true }),
  F.sel('status', 'Status', ['Draft', 'Confirmed', 'Dispatched', 'Delivered', 'Cancelled'], { filter: true, g: STATUS_GEN(['Draft', 'Confirmed', 'Dispatched', 'Delivered', 'Cancelled'], [0.05, 0.1, 0.1, 0.7, 0.05]) }),
]);

M('invoices', 'Invoices', 'Invoice', 'Market & Sales', '🧮', 'INVC', 1000, 'invoice_no', [
  F.text('invoice_no', 'Invoice No', (r, i) => 'INV/' + (i % 3 === 0 ? '24-25' : i % 3 === 1 ? '25-26' : '26-27') + '/' + String(i + 1).padStart(5, '0'), { req: true }),
  F.ref('order', 'Sales Order', 'sales_orders'),
  F.date('issued_on', 'Issued On', D0, D1),
  F.dateAfter('due_on', 'Due On', 'issued_on', 7, 45),
  F.money('amount', 'Amount (₹)', 5000, 9000000, { req: true }),
  F.sel('gst_pct', 'GST %', ['0', '5', '12', '18']),
  F.money('paid_amount', 'Paid (₹)', 0, 9000000, { g: (r, i, rec) => pick(r, [0, Math.round(rec.amount * 0.5), rec.amount]) }),
  F.sel('mode', 'Mode', ['UPI', 'NEFT', 'RTGS', 'Cheque', 'Cash'], { tbl: false }),
  F.sel('status', 'Status', ['Draft', 'Sent', 'Part Paid', 'Paid', 'Overdue'], { filter: true, g: STATUS_GEN(['Draft', 'Sent', 'Part Paid', 'Paid', 'Overdue'], [0.05, 0.15, 0.15, 0.55, 0.1]) }),
]);

M('payments', 'Payments', 'Payment', 'Market & Sales', '💳', 'PAY', 1000, 'reference', [
  F.text('reference', 'Reference', code('TXN', 10000000, 99999999), { req: true }),
  F.ref('invoice', 'Invoice', 'invoices'),
  F.date('paid_on', 'Paid On', D0, D1),
  F.money('amount', 'Amount (₹)', 2000, 4000000, { req: true }),
  F.sel('mode', 'Mode', ['UPI', 'NEFT', 'RTGS', 'Cheque', 'Cash'], { filter: true }),
  F.ref('received_by', 'Received By', 'workers'),
  F.text('note', 'Note', NOTES, { tbl: false }),
  F.sel('status', 'Status', ['Cleared', 'Pending', 'Bounced'], { filter: true, g: STATUS_GEN(['Cleared', 'Pending', 'Bounced'], [0.88, 0.09, 0.03]) }),
]);

M('market_prices', 'Mandi Prices', 'Mandi Price', 'Market & Sales', '📈', 'MKT', 1500, 'id', [
  F.ref('crop', 'Crop', 'crops'),
  F.text('mandi', 'Mandi', MANDIS),
  F.sel('state', 'State', STATES, { filter: true }),
  F.date('date', 'Date', D0, D1, { req: true }),
  F.money('min_price', 'Min (₹/q)', 900, 6000),
  F.money('max_price', 'Max (₹/q)', 1400, 9500, { g: (r, i, rec) => Math.round(rec.min_price * num(r, 1.05, 1.6, 2)) }),
  F.money('modal_price', 'Modal (₹/q)', 1000, 8000, { g: (r, i, rec) => Math.round((rec.min_price + rec.max_price) / 2) }),
  F.num('arrivals_t', 'Arrivals (t)', 5, 4500, 0),
  F.sel('trend', 'Trend', ['Rising', 'Stable', 'Falling'], { filter: true }),
]);

M('contracts', 'Contracts', 'Contract', 'Market & Sales', '📜', 'CTR', 250, 'id', [
  F.ref('buyer', 'Buyer', 'buyers'),
  F.ref('crop', 'Crop', 'crops'),
  F.date('start_date', 'Start Date', '2024-01-01', '2026-10-30', { req: true }),
  F.dateAfter('end_date', 'End Date', 'start_date', 90, 540),
  F.num('quantity_t', 'Quantity (t)', 10, 2000, 0),
  F.money('price_per_t', 'Price (₹/t)', 9000, 120000),
  F.sel('terms', 'Terms', ['Fixed Price', 'Floor Price', 'Market-linked', 'Assured Offtake']),
  F.pct('penalty', 'Penalty (%)', 0, 12, 1),
  F.bool('signed', 'Signed', 0.85),
  F.sel('status', 'Status', ['Draft', 'Active', 'Fulfilled', 'Terminated'], { filter: true }),
]);

/* ===== Compliance & Risk ===== */
M('certifications', 'Certifications', 'Certification', 'Compliance & Risk', '🏅', 'CRT', 200, 'cert_no', [
  F.text('cert_no', 'Certificate No', code('CERT-', 100000, 999999), { req: true }),
  F.ref('farm', 'Farm', 'farms'),
  F.sel('scheme', 'Scheme', ['India Organic (NPOP)', 'GlobalG.A.P.', 'Fairtrade', 'FSSAI', 'PGS-India', 'Rainforest Alliance'], { filter: true }),
  F.date('issued_on', 'Issued On', '2022-01-01', D1),
  F.dateAfter('expires_on', 'Expires On', 'issued_on', 365, 1100),
  F.text('auditor', 'Auditor', AUDITORS),
  F.area('scope', 'Scope', ['All crop blocks', 'Vegetable section only', 'Orchard and packhouse', 'Cereal fields']),
  F.sel('status', 'Status', ['Valid', 'Expiring Soon', 'Expired', 'Suspended'], { filter: true }),
]);

M('audits', 'Audits', 'Audit', 'Compliance & Risk', '🔍', 'AUD', 300, 'id', [
  F.ref('farm', 'Farm', 'farms'),
  F.sel('audit_type', 'Audit Type', ['Internal', 'Organic', 'Food Safety', 'Labour', 'Environmental', 'Water Use'], { filter: true }),
  F.date('audited_on', 'Audited On', D0, D1, { req: true }),
  F.text('auditor', 'Auditor', AUDITORS),
  F.num('score', 'Score', 40, 100, 0),
  F.num('findings', 'Findings', 0, 18, 0),
  F.date('follow_up_by', 'Follow-up By', D0, DF),
  F.area('note', 'Note', NOTES),
  F.sel('status', 'Status', ['Scheduled', 'Completed', 'Action Pending', 'Closed'], { filter: true }),
]);

M('insurance_claims', 'Insurance Claims', 'Insurance Claim', 'Compliance & Risk', '🛡️', 'INS', 400, 'policy_no', [
  F.text('policy_no', 'Policy No', code('PMFBY', 1000000, 9999999), { req: true }),
  F.ref('farm', 'Farm', 'farms'),
  F.sel('peril', 'Peril', ['Drought', 'Flood', 'Hailstorm', 'Pest Attack', 'Fire', 'Cyclone', 'Unseasonal Rain'], { filter: true }),
  F.date('filed_on', 'Filed On', D0, D1),
  F.num('loss_ha', 'Loss Area (ha)', 0.2, 30, 1),
  F.money('claim_amount', 'Claim (₹)', 10000, 1500000),
  F.money('settled_amount', 'Settled (₹)', 0, 1500000, { g: (r, i, rec) => Math.round(rec.claim_amount * pick(r, [0, 0.6, 0.85, 1])) }),
  F.text('surveyor', 'Surveyor', person, { tbl: false }),
  F.sel('status', 'Status', ['Filed', 'Surveyed', 'Approved', 'Settled', 'Rejected'], { filter: true }),
]);

M('subsidies', 'Subsidies & Schemes', 'Subsidy', 'Compliance & Risk', '🏛️', 'SUB', 300, 'ref_no', [
  F.text('ref_no', 'Reference No', code('GOV', 1000000, 9999999), { req: true }),
  F.ref('farm', 'Farm', 'farms'),
  F.sel('scheme', 'Scheme', ['PM-KISAN', 'PMFBY', 'PKVY', 'RKVY', 'NMSA', 'KCC Interest Subvention', 'Micro Irrigation Fund'], { filter: true }),
  F.date('applied_on', 'Applied On', D0, D1),
  F.money('amount', 'Amount (₹)', 2000, 800000),
  F.text('officer', 'Officer', person, { tbl: false }),
  F.area('remarks', 'Remarks', NOTES),
  F.sel('status', 'Status', ['Applied', 'Under Review', 'Approved', 'Disbursed', 'Rejected'], { filter: true }),
]);

M('compliance_tasks', 'Compliance Tasks', 'Compliance Task', 'Compliance & Risk', '📋', 'CMP', 500, 'title', [
  F.text('title', 'Requirement', ['Renew organic certificate', 'Pesticide residue test', 'Water usage report', 'Labour register update', 'Waste disposal log', 'GST return filing', 'Soil health card update', 'Mandi licence renewal'], { req: true }),
  F.ref('farm', 'Farm', 'farms'),
  F.sel('authority', 'Authority', ['APEDA', 'FSSAI', 'State Agri Dept', 'Pollution Board', 'GST Dept', 'Labour Dept'], { filter: true }),
  F.date('due_on', 'Due On', D0, DF, { req: true }),
  F.ref('assignee', 'Assignee', 'workers'),
  F.sel('severity', 'Severity', ['Low', 'Medium', 'High'], { filter: true }),
  F.area('note', 'Note', NOTES),
  F.sel('status', 'Status', ['Open', 'In Progress', 'Submitted', 'Closed'], { filter: true }),
]);

/* ===== Finance ===== */
M('expenses', 'Expenses', 'Expense', 'Finance', '🧾', 'EXPN', 1500, 'id', [
  F.ref('farm', 'Farm', 'farms'),
  F.sel('category', 'Category', ['Seeds', 'Fertilizer', 'Labour', 'Fuel', 'Irrigation', 'Equipment', 'Transport', 'Packaging', 'Repairs', 'Utilities'], { filter: true }),
  F.money('amount', 'Amount (₹)', 200, 400000, { req: true }),
  F.date('date', 'Date', D0, D1, { req: true }),
  F.text('vendor', 'Vendor', company),
  F.sel('payment_mode', 'Mode', ['UPI', 'Cash', 'Card', 'Bank Transfer', 'Cheque']),
  F.ref('approved_by', 'Approved By', 'workers'),
  F.text('note', 'Note', NOTES, { tbl: false }),
  F.sel('status', 'Status', ['Pending', 'Approved', 'Reimbursed', 'Rejected'], { filter: true, g: STATUS_GEN(['Pending', 'Approved', 'Reimbursed', 'Rejected'], [0.1, 0.5, 0.35, 0.05]) }),
]);

M('loans', 'Loans', 'Loan', 'Finance', '🏦', 'LON', 250, 'id', [
  F.ref('farm', 'Farm', 'farms'),
  F.sel('lender', 'Lender', ['SBI', 'NABARD', 'HDFC Bank', 'Cooperative Bank', 'ICICI Bank', 'Bank of Baroda', 'Axis Bank'], { filter: true }),
  F.sel('type', 'Type', ['Kisan Credit Card', 'Term Loan', 'Equipment Loan', 'Working Capital', 'Gold Loan']),
  F.money('principal', 'Principal (₹)', 50000, 8000000, { req: true }),
  F.num('interest', 'Interest (%)', 4, 14, 2, { unit: '%' }),
  F.num('tenure_months', 'Tenure (months)', 6, 120, 0),
  F.date('disbursed_on', 'Disbursed On', '2021-01-01', D1),
  F.money('emi', 'EMI (₹)', 1500, 160000, { g: (r, i, rec) => Math.round(rec.principal / rec.tenure_months * (1 + rec.interest / 100)) }),
  F.money('outstanding', 'Outstanding (₹)', 0, 8000000, { g: (r, i, rec) => Math.round(rec.principal * num(r, 0, 1, 2)) }),
  F.sel('status', 'Status', ['Active', 'Closed', 'Overdue', 'Restructured'], { filter: true }),
]);

M('budgets', 'Budgets', 'Budget', 'Finance', '📊', 'BDG', 300, 'id', [
  F.ref('farm', 'Farm', 'farms'),
  F.sel('season', 'Season', ['Kharif 2025', 'Rabi 2025-26', 'Zaid 2026', 'Kharif 2026', 'Rabi 2026-27'], { filter: true }),
  F.sel('category', 'Category', ['Inputs', 'Labour', 'Machinery', 'Irrigation', 'Marketing', 'Overheads'], { filter: true }),
  F.money('planned', 'Planned (₹)', 10000, 3000000, { req: true }),
  F.money('actual', 'Actual (₹)', 5000, 3300000, { g: (r, i, rec) => Math.round(rec.planned * num(r, 0.6, 1.25, 2)) }),
  F.ref('owner', 'Owner', 'workers'),
  F.area('note', 'Note', NOTES),
  F.sel('status', 'Status', ['Draft', 'Approved', 'Closed'], { filter: true }),
]);

/* ===== Livestock ===== */
M('animals', 'Animals', 'Animal', 'Livestock', '🐄', 'ANM', 600, 'tag', [
  F.text('tag', 'Ear Tag', code('IN', 10000000, 99999999), { req: true }),
  F.sel('species', 'Species', ['Cattle', 'Buffalo', 'Goat', 'Sheep', 'Poultry'], { filter: true }),
  F.text('breed', 'Breed', (r, i, rec) => pick(r, BREEDS[rec.species])),
  F.sel('sex', 'Sex', ['Female', 'Male']),
  F.date('dob', 'Date of Birth', '2015-01-01', '2026-06-30'),
  F.num('weight_kg', 'Weight (kg)', 2, 720, 0),
  F.ref('farm', 'Farm', 'farms'),
  F.bool('vaccinated', 'Vaccinated', 0.8),
  F.sel('status', 'Status', ['Healthy', 'Under Treatment', 'Dry', 'Sold', 'Deceased'], { filter: true, g: STATUS_GEN(['Healthy', 'Under Treatment', 'Dry', 'Sold', 'Deceased'], [0.7, 0.08, 0.1, 0.09, 0.03]) }),
]);

M('vet_visits', 'Vet Visits', 'Vet Visit', 'Livestock', '🩺', 'VET', 600, 'id', [
  F.ref('animal', 'Animal', 'animals'),
  F.date('visited_on', 'Visited On', D0, D1, { req: true }),
  F.text('vet', 'Veterinarian', (r) => 'Dr. ' + person(r)),
  F.text('diagnosis', 'Diagnosis', VET_DIAG),
  F.sel('treatment', 'Treatment', ['Antibiotics', 'Vaccination', 'Deworming', 'Supportive Care', 'Surgery', 'None']),
  F.money('cost', 'Cost (₹)', 100, 25000),
  F.dateAfter('follow_up', 'Follow-up', 'visited_on', 5, 40),
  F.sel('status', 'Status', ['Scheduled', 'Completed', 'Follow-up Due'], { filter: true }),
]);

M('feed_plans', 'Feed Plans', 'Feed Plan', 'Livestock', '🌽', 'FED', 300, 'name', [
  F.text('name', 'Plan', (r) => pick(r, ['Lactation Ration', 'Growth Ration', 'Maintenance Ration', 'Layer Mash', 'Finisher Feed', 'Dry Period Ration']) + ' ' + int(r, 1, 30), { req: true }),
  F.sel('species', 'Species', ['Cattle', 'Buffalo', 'Goat', 'Sheep', 'Poultry'], { filter: true }),
  F.num('ration_kg_day', 'Ration (kg/day)', 0.1, 28, 1),
  F.pct('protein', 'Protein (%)', 12, 24, 1),
  F.money('cost_per_day', 'Cost (₹/day)', 8, 420),
  F.ref('farm', 'Farm', 'farms'),
  F.date('start_date', 'Start Date', D0, D1),
  F.sel('status', 'Status', ['Active', 'Paused', 'Archived'], { filter: true }),
]);

M('milk_yield', 'Milk Yield', 'Milk Record', 'Livestock', '🥛', 'MLK', 1500, 'id', [
  F.ref('animal', 'Animal', 'animals'),
  F.date('date', 'Date', D0, D1, { req: true }),
  F.num('morning_l', 'Morning (L)', 0, 14, 1),
  F.num('evening_l', 'Evening (L)', 0, 12, 1),
  F.num('fat_pct', 'Fat (%)', 2.8, 8, 1, { unit: '%' }),
  F.num('snf_pct', 'SNF (%)', 7.5, 9.5, 1, { unit: '%' }),
  F.sel('quality', 'Quality', ['A', 'B', 'C'], { filter: true }),
  F.ref('recorded_by', 'Recorded By', 'workers'),
]);

/* ---------- id lookups ---------- */
const COUNT = {}; MODS.forEach(m => COUNT[m.id] = m.n);
const PREFIX = {}; MODS.forEach(m => PREFIX[m.id] = m.prefix);
const pad = (p, i) => p + '-' + String(i).padStart(5, '0');
const MODIDS = new Set(MODS.map(m => m.id));
MODS.forEach(m => m.fields.forEach(f => { if (f.ref && !MODIDS.has(f.ref)) throw new Error('bad ref ' + m.id + '.' + f.k + ' -> ' + f.ref); }));

/* ---------- emit ---------- */
function rmrf(p) { fs.rmSync(p, { recursive: true, force: true }); }
rmrf(path.join(OUT, 'data')); rmrf(path.join(OUT, 'modules'));
fs.mkdirSync(path.join(OUT, 'data'), { recursive: true });
fs.mkdirSync(path.join(OUT, 'modules'), { recursive: true });

function genRecords(m) {
  const r = rng(hash(m.id) ^ 0x9E3779B9);
  const ctx = { refId: (rr, mid) => pad(PREFIX[mid], 1 + Math.floor(rr() * COUNT[mid])) };
  const out = [];
  for (let i = 0; i < m.n; i++) {
    const rec = { id: pad(m.prefix, i + 1) };
    for (const f of m.fields) rec[f.k] = f.g(r, i, rec, ctx);
    rec.createdAt = dateBetween(r, D0, D1);
    out.push(rec);
  }
  return out;
}

function publicField(f) {
  const o = { k: f.k, l: f.l, t: f.t };
  if (f.v) o.v = f.v;
  if (f.ref) o.ref = f.ref;
  if (f.min !== undefined) o.min = f.min;
  if (f.max !== undefined) o.max = f.max;
  if (f.dec !== undefined) o.dec = f.dec;
  if (f.unit) o.unit = f.unit;
  if (f.req) o.req = true;
  if (f.filter) o.filter = true;
  if (f.tbl === false) o.tbl = false;
  return o;
}

function moduleJs(m) {
  const fields = m.fields.map(publicField);
  const cfg = { id: m.id, title: m.title, singular: m.singular, group: m.group, icon: m.icon, prefix: m.prefix, titleField: m.titleField, baseCount: m.n, fields };
  const L = [];
  L.push('/* AUTO-GENERATED by tools/gen.js - module: ' + m.id + ' */');
  L.push("(function () {");
  L.push("  'use strict';");
  L.push('  var CFG = ' + JSON.stringify(cfg, null, 2).split('\n').join('\n  ') + ';');
  L.push('');
  L.push('  /* ---- per-field formatters ---- */');
  L.push('  var FORMAT = {');
  fields.forEach((f, ix) => {
    const comma = ix < fields.length - 1 ? ',' : '';
    L.push('    ' + JSON.stringify(f.k) + ': function (v, rec) {');
    L.push('      if (v === null || v === undefined || v === "") return "—";');
    if (f.t === 'money') L.push('      return AGRO.U.inr(v);');
    else if (f.t === 'number') { L.push('      var n = Number(v);'); L.push('      if (isNaN(n)) return String(v);'); L.push('      return AGRO.U.num(n, ' + (f.dec || 0) + ')' + (f.unit ? ' + " ' + f.unit + '"' : '') + ';'); }
    else if (f.t === 'date') L.push('      return AGRO.U.date(v);');
    else if (f.t === 'bool') L.push('      return v ? "Yes" : "No";');
    else L.push('      return String(v);');
    L.push('    }' + comma);
  });
  L.push('  };');
  L.push('');
  L.push('  /* ---- per-field validators: return an error message or empty string ---- */');
  L.push('  var VALIDATORS = {');
  fields.forEach((f, ix) => {
    const comma = ix < fields.length - 1 ? ',' : '';
    L.push('    ' + JSON.stringify(f.k) + ': function (v, rec) {');
    const empty = 'v === undefined || v === null || v === ""';
    if (f.req) L.push('      if (' + empty + ') return ' + JSON.stringify(f.l + ' is required') + ';');
    else L.push('      if (' + empty + ') return "";');
    if (f.t === 'number' || f.t === 'money') {
      L.push('      var n = Number(v);');
      L.push('      if (isNaN(n)) return ' + JSON.stringify(f.l + ' must be a number') + ';');
      if (f.min !== undefined) L.push('      if (n < ' + (f.t === 'money' ? 0 : Math.min(f.min, 0)) + ') return ' + JSON.stringify(f.l + ' cannot be below ' + (f.t === 'money' ? 0 : Math.min(f.min, 0))) + ';');
      if (f.max !== undefined && f.t === 'number') L.push('      if (n > ' + f.max * 5 + ') return ' + JSON.stringify(f.l + ' looks too large (max ' + f.max * 5 + ')') + ';');
    } else if (f.t === 'date') {
      L.push('      if (isNaN(Date.parse(v))) return "Enter a valid date";');
    } else if (f.t === 'email') {
      L.push('      if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(v)) return "Enter a valid email address";');
    } else if (f.t === 'phone') {
      L.push('      if (!/^[0-9]{10}$/.test(String(v))) return "Enter a 10-digit phone number";');
    } else if (f.t === 'select') {
      L.push('      if (' + JSON.stringify(f.v) + '.indexOf(String(v)) < 0) return "Choose a valid option";');
    } else if (f.t === 'text' || f.t === 'textarea') {
      L.push('      if (String(v).length > 400) return "Keep it under 400 characters";');
    }
    L.push('      return "";');
    L.push('    }' + comma);
  });
  L.push('  };');
  L.push('');
  L.push('  /* ---- aggregators for numeric fields ---- */');
  L.push('  var AGG = {');
  const numeric = fields.filter(f => f.t === 'number' || f.t === 'money');
  numeric.forEach((f, ix) => {
    const comma = ix < numeric.length - 1 ? ',' : '';
    const k = JSON.stringify(f.k);
    L.push('    ' + k + ': {');
    L.push('      sum: function (rows) { var s = 0; for (var i = 0; i < rows.length; i++) { var x = Number(rows[i][' + k + ']); if (!isNaN(x)) s += x; } return s; },');
    L.push('      avg: function (rows) { var s = 0, c = 0; for (var i = 0; i < rows.length; i++) { var x = Number(rows[i][' + k + ']); if (!isNaN(x)) { s += x; c++; } } return c ? s / c : 0; },');
    L.push('      min: function (rows) { var m = Infinity; for (var i = 0; i < rows.length; i++) { var x = Number(rows[i][' + k + ']); if (!isNaN(x) && x < m) m = x; } return m === Infinity ? 0 : m; },');
    L.push('      max: function (rows) { var m = -Infinity; for (var i = 0; i < rows.length; i++) { var x = Number(rows[i][' + k + ']); if (!isNaN(x) && x > m) m = x; } return m === -Infinity ? 0 : m; }');
    L.push('    }' + comma);
  });
  L.push('  };');
  L.push('');
  L.push('  /* ---- group-by helpers for categorical fields ---- */');
  L.push('  var GROUP = {');
  const cats = fields.filter(f => f.t === 'select' || f.t === 'bool');
  cats.forEach((f, ix) => {
    const comma = ix < cats.length - 1 ? ',' : '';
    const k = JSON.stringify(f.k);
    L.push('    ' + k + ': function (rows) {');
    L.push('      var out = {};');
    L.push('      for (var i = 0; i < rows.length; i++) { var key = String(rows[i][' + k + ']); out[key] = (out[key] || 0) + 1; }');
    L.push('      return out;');
    L.push('    }' + comma);
  });
  L.push('  };');
  L.push('');
  const stat = fields.find(f => f.k === 'status');
  const mainNum = numeric[0];
  const monthField = fields.find(f => f.t === 'date');
  L.push('  function validate(rec) {');
  L.push('    var errors = {};');
  L.push('    CFG.fields.forEach(function (f) {');
  L.push('      var fn = VALIDATORS[f.k];');
  L.push('      var msg = fn ? fn(rec[f.k], rec) : "";');
  L.push('      if (msg) errors[f.k] = msg;');
  L.push('    });');
  const dates = fields.filter(f => f.t === 'date');
  if (m.id === 'crop_cycles') L.push('    if (rec.sowing_date && rec.expected_harvest && rec.expected_harvest < rec.sowing_date) errors.expected_harvest = "Harvest cannot be before sowing";');
  if (m.id === 'contracts') L.push('    if (rec.start_date && rec.end_date && rec.end_date < rec.start_date) errors.end_date = "End date must be after start date";');
  if (m.id === 'invoices') L.push('    if (rec.issued_on && rec.due_on && rec.due_on < rec.issued_on) errors.due_on = "Due date must be after issue date";');
  if (m.id === 'sales_orders') L.push('    if (rec.ordered_on && rec.delivery_on && rec.delivery_on < rec.ordered_on) errors.delivery_on = "Delivery cannot precede the order";');
  if (m.id === 'warehouses') L.push('    if (Number(rec.used_t) > Number(rec.capacity_t)) errors.used_t = "Used capacity exceeds total capacity";');
  if (m.id === 'market_prices') L.push('    if (Number(rec.min_price) > Number(rec.max_price)) errors.max_price = "Max price must be at least the min price";');
  L.push('    return errors;');
  L.push('  }');
  L.push('');
  L.push('  function summarize(rows) {');
  L.push('    var out = [];');
  L.push('    out.push({ label: "Total records", value: AGRO.U.num(rows.length, 0) });');
  if (mainNum) {
    const kk = JSON.stringify(mainNum.k);
    const lbl = mainNum.l;
    if (mainNum.t === 'money') {
      L.push('    out.push({ label: ' + JSON.stringify('Total ' + lbl) + ', value: AGRO.U.inrShort(AGG[' + kk + '].sum(rows)) });');
      L.push('    out.push({ label: ' + JSON.stringify('Average ' + lbl) + ', value: AGRO.U.inrShort(AGG[' + kk + '].avg(rows)) });');
    } else {
      L.push('    out.push({ label: ' + JSON.stringify('Average ' + lbl) + ', value: AGRO.U.num(AGG[' + kk + '].avg(rows), 1) });');
      L.push('    out.push({ label: ' + JSON.stringify('Max ' + lbl) + ', value: AGRO.U.num(AGG[' + kk + '].max(rows), 1) });');
    }
  }
  if (stat) {
    L.push('    var st = GROUP.status(rows);');
    L.push('    var top = Object.keys(st).sort(function (a, b) { return st[b] - st[a]; })[0];');
    L.push('    out.push({ label: "Most common status", value: top || "—" });');
  }
  L.push('    return out;');
  L.push('  }');
  L.push('');
  L.push('  AGRO.registerModule(Object.assign(CFG, {');
  L.push('    format: FORMAT,');
  L.push('    validators: VALIDATORS,');
  L.push('    agg: AGG,');
  L.push('    groupBy: GROUP,');
  L.push('    validate: validate,');
  L.push('    summarize: summarize,');
  L.push('    primaryDate: ' + JSON.stringify(monthField ? monthField.k : null) + ',');
  L.push('    primaryNumber: ' + JSON.stringify(mainNum ? mainNum.k : null));
  L.push('  }));');
  L.push('})();');
  return L.join('\n') + '\n';
}

let totalRecs = 0;
for (const m of MODS) {
  const recs = genRecords(m);
  totalRecs += recs.length;
  const body = recs.map(r => JSON.stringify(r, null, 2)).join(',\n');
  fs.writeFileSync(path.join(OUT, 'data', m.id + '.data.js'),
    '/* TerraLedger seed data: ' + m.id + ' (' + recs.length + ' records, deterministic) */\nwindow.AGRO_DATA = window.AGRO_DATA || {};\nwindow.AGRO_DATA[' + JSON.stringify(m.id) + '] = [\n' + body + '\n];\n');
  fs.writeFileSync(path.join(OUT, 'modules', m.id + '.js'), moduleJs(m));
}
fs.writeFileSync(path.join(OUT, 'modules', '_groups.js'),
  '/* AUTO-GENERATED: navigation group order */\nwindow.AGRO = window.AGRO || { modules: {}, order: [] };\nAGRO.groups = ' + JSON.stringify(GROUPS, null, 2) + ';\n');
const scripts = MODS.map(m => '<script src="modules/' + m.id + '.js"></script>').join('\n');
fs.writeFileSync(path.join(OUT, 'modules', '_scripts.html.txt'), scripts + '\n');
console.log('modules:', MODS.length, 'records:', totalRecs);
