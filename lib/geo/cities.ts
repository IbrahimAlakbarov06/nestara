import type { CountryCode } from "./countries";

/**
 * Cities students move to (and, for Azerbaijan, mostly come from).
 * `name` is the canonical English value stored on profiles; `az` is the Azerbaijani label.
 * `universities` lists well-known institutions in that city (2–6 for the major ones).
 */
export interface City {
  slug: string;
  country: CountryCode;
  name: string;
  az: string;
  lat: number;
  lng: number;
  universities: readonly string[];
}

const c = (slug: string, country: CountryCode, name: string, az: string, lat: number, lng: number, universities: readonly string[] = []): City => ({
  slug,
  country,
  name,
  az,
  lat,
  lng,
  universities,
});

export const CITIES: readonly City[] = [
  /* ───── Azerbaijan (mostly "from") ───── */
  c("baku", "AZ", "Baku", "Bakı", 40.41, 49.87, ["ADA University", "Baku State University", "Azerbaijan State University of Economics (UNEC)", "Baku Higher Oil School", "Azerbaijan Technical University", "Khazar University"]),
  c("ganja", "AZ", "Ganja", "Gəncə", 40.68, 46.36, ["Ganja State University", "Azerbaijan State Agricultural University"]),
  c("sumgait", "AZ", "Sumgait", "Sumqayıt", 40.59, 49.67, ["Sumgait State University"]),
  c("mingachevir", "AZ", "Mingachevir", "Mingəçevir", 40.76, 47.05, ["Mingachevir State University"]),
  c("lankaran", "AZ", "Lankaran", "Lənkəran", 38.75, 48.85, ["Lankaran State University"]),
  c("shaki", "AZ", "Shaki", "Şəki", 41.19, 47.17),
  c("nakhchivan", "AZ", "Nakhchivan", "Naxçıvan", 39.21, 45.41, ["Nakhchivan State University"]),
  c("shirvan", "AZ", "Shirvan", "Şirvan", 39.93, 48.92),
  c("quba", "AZ", "Quba", "Quba", 41.36, 48.51),
  c("shamakhi", "AZ", "Shamakhi", "Şamaxı", 40.63, 48.64),
  c("khachmaz", "AZ", "Khachmaz", "Xaçmaz", 41.46, 48.8),
  c("yevlakh", "AZ", "Yevlakh", "Yevlax", 40.62, 47.15),
  c("gabala", "AZ", "Gabala", "Qəbələ", 40.98, 47.85),
  c("zaqatala", "AZ", "Zaqatala", "Zaqatala", 41.63, 46.64),
  c("barda", "AZ", "Barda", "Bərdə", 40.37, 47.13),
  c("shusha", "AZ", "Shusha", "Şuşa", 39.76, 46.75),
  c("khankendi", "AZ", "Khankendi", "Xankəndi", 39.82, 46.75),
  c("jalilabad", "AZ", "Jalilabad", "Cəlilabad", 39.21, 48.49),
  c("masally", "AZ", "Masally", "Masallı", 39.03, 48.67),
  c("naftalan", "AZ", "Naftalan", "Naftalan", 40.51, 46.82),

  /* ───── Türkiye ───── */
  c("istanbul", "TR", "Istanbul", "İstanbul", 41.01, 28.98, ["Boğaziçi University", "Istanbul Technical University (ITU)", "Koç University", "Sabancı University", "Istanbul University", "Yıldız Technical University"]),
  c("ankara", "TR", "Ankara", "Ankara", 39.93, 32.86, ["Middle East Technical University (METU)", "Bilkent University", "Hacettepe University", "Ankara University", "Gazi University", "TOBB University of Economics and Technology"]),
  c("izmir", "TR", "Izmir", "İzmir", 38.42, 27.14, ["Ege University", "Dokuz Eylül University", "Izmir Institute of Technology", "Yaşar University"]),
  c("eskisehir", "TR", "Eskişehir", "Eskişehir", 39.78, 30.52, ["Anadolu University", "Eskişehir Osmangazi University", "Eskişehir Technical University"]),
  c("bursa", "TR", "Bursa", "Bursa", 40.19, 29.06, ["Bursa Uludağ University", "Bursa Technical University"]),
  c("antalya", "TR", "Antalya", "Antalya", 36.9, 30.7, ["Akdeniz University", "Antalya Bilim University"]),
  c("kocaeli", "TR", "Kocaeli", "Kocaeli", 40.77, 29.94, ["Kocaeli University", "Gebze Technical University"]),
  c("konya", "TR", "Konya", "Konya", 37.87, 32.48, ["Selçuk University", "Necmettin Erbakan University", "Konya Technical University"]),
  c("kayseri", "TR", "Kayseri", "Kayseri", 38.72, 35.49, ["Erciyes University", "Abdullah Gül University"]),
  c("samsun", "TR", "Samsun", "Samsun", 41.29, 36.33, ["Ondokuz Mayıs University", "Samsun University"]),
  c("trabzon", "TR", "Trabzon", "Trabzon", 41.0, 39.72, ["Karadeniz Technical University", "Trabzon University"]),

  /* ───── Germany ───── */
  c("berlin", "DE", "Berlin", "Berlin", 52.52, 13.4, ["TU Berlin", "Humboldt University of Berlin", "Free University of Berlin", "Berlin University of the Arts"]),
  c("munich", "DE", "Munich", "Münhen", 48.14, 11.58, ["Technical University of Munich (TUM)", "LMU Munich", "Munich University of Applied Sciences"]),
  c("hamburg", "DE", "Hamburg", "Hamburq", 53.55, 9.99, ["University of Hamburg", "Hamburg University of Technology", "HAW Hamburg"]),
  c("frankfurt", "DE", "Frankfurt", "Frankfurt", 50.11, 8.68, ["Goethe University Frankfurt", "Frankfurt School of Finance & Management", "Frankfurt University of Applied Sciences"]),
  c("cologne", "DE", "Cologne", "Köln", 50.94, 6.96, ["University of Cologne", "TH Köln"]),
  c("stuttgart", "DE", "Stuttgart", "Ştutqart", 48.78, 9.18, ["University of Stuttgart", "Stuttgart Media University"]),
  c("dresden", "DE", "Dresden", "Drezden", 51.05, 13.74, ["TU Dresden", "HTW Dresden"]),
  c("leipzig", "DE", "Leipzig", "Leypsiq", 51.34, 12.37, ["Leipzig University", "HTWK Leipzig"]),
  c("heidelberg", "DE", "Heidelberg", "Haydelberq", 49.4, 8.67, ["Heidelberg University"]),
  c("aachen", "DE", "Aachen", "Axen", 50.78, 6.08, ["RWTH Aachen University", "FH Aachen"]),
  c("bonn", "DE", "Bonn", "Bonn", 50.74, 7.1, ["University of Bonn"]),

  /* ───── Poland ───── */
  c("warsaw", "PL", "Warsaw", "Varşava", 52.23, 21.01, ["University of Warsaw", "Warsaw University of Technology", "SGH Warsaw School of Economics", "Medical University of Warsaw", "Kozminski University"]),
  c("krakow", "PL", "Kraków", "Krakov", 50.06, 19.94, ["Jagiellonian University", "AGH University of Krakow", "Cracow University of Technology", "Cracow University of Economics"]),
  c("wroclaw", "PL", "Wrocław", "Vrotslav", 51.11, 17.04, ["University of Wrocław", "Wrocław University of Science and Technology", "Wroclaw Medical University"]),
  c("gdansk", "PL", "Gdańsk", "Qdansk", 54.35, 18.65, ["University of Gdańsk", "Gdańsk University of Technology", "Medical University of Gdańsk"]),
  c("poznan", "PL", "Poznań", "Poznan", 52.41, 16.93, ["Adam Mickiewicz University", "Poznań University of Technology", "Poznan University of Medical Sciences"]),
  c("lodz", "PL", "Łódź", "Lodz", 51.76, 19.46, ["University of Łódź", "Lodz University of Technology", "Medical University of Lodz"]),
  c("lublin", "PL", "Lublin", "Lyublin", 51.25, 22.57, ["Maria Curie-Skłodowska University", "Medical University of Lublin"]),

  /* ───── Hungary ───── */
  c("budapest", "HU", "Budapest", "Budapeşt", 47.5, 19.04, ["Semmelweis University", "Eötvös Loránd University (ELTE)", "Budapest University of Technology and Economics (BME)", "Corvinus University of Budapest", "Central European University"]),
  c("debrecen", "HU", "Debrecen", "Debretsen", 47.53, 21.63, ["University of Debrecen"]),
  c("szeged", "HU", "Szeged", "Seqed", 46.25, 20.15, ["University of Szeged"]),
  c("pecs", "HU", "Pécs", "Peç", 46.07, 18.23, ["University of Pécs"]),

  /* ───── Czechia ───── */
  c("prague", "CZ", "Prague", "Praqa", 50.08, 14.44, ["Charles University", "Czech Technical University in Prague", "Prague University of Economics and Business (VŠE)", "Czech University of Life Sciences Prague"]),
  c("brno", "CZ", "Brno", "Brno", 49.2, 16.61, ["Masaryk University", "Brno University of Technology", "Mendel University in Brno"]),
  c("olomouc", "CZ", "Olomouc", "Olomouts", 49.59, 17.25, ["Palacký University Olomouc"]),

  /* ───── Italy ───── */
  c("rome", "IT", "Rome", "Roma", 41.9, 12.5, ["Sapienza University of Rome", "LUISS Guido Carli", "University of Rome Tor Vergata", "Roma Tre University"]),
  c("milan", "IT", "Milan", "Milan", 45.46, 9.19, ["Politecnico di Milano", "Bocconi University", "University of Milan", "University of Milano-Bicocca"]),
  c("turin", "IT", "Turin", "Turin", 45.07, 7.69, ["Politecnico di Torino", "University of Turin"]),
  c("bologna", "IT", "Bologna", "Bolonya", 44.49, 11.34, ["University of Bologna"]),
  c("florence", "IT", "Florence", "Florensiya", 43.77, 11.26, ["University of Florence"]),
  c("padua", "IT", "Padua", "Padua", 45.41, 11.88, ["University of Padua"]),
  c("naples", "IT", "Naples", "Neapol", 40.85, 14.27, ["University of Naples Federico II"]),
  c("pisa", "IT", "Pisa", "Piza", 43.72, 10.4, ["University of Pisa", "Sant'Anna School of Advanced Studies"]),

  /* ───── Austria ───── */
  c("vienna", "AT", "Vienna", "Vyana", 48.21, 16.37, ["University of Vienna", "TU Wien", "WU Vienna University of Economics and Business", "Medical University of Vienna"]),
  c("graz", "AT", "Graz", "Qrats", 47.07, 15.44, ["University of Graz", "Graz University of Technology", "Medical University of Graz"]),
  c("innsbruck", "AT", "Innsbruck", "İnsbruk", 47.27, 11.39, ["University of Innsbruck", "Medical University of Innsbruck"]),
  c("salzburg", "AT", "Salzburg", "Zaltsburq", 47.8, 13.04, ["University of Salzburg", "Mozarteum University Salzburg"]),

  /* ───── France ───── */
  c("paris", "FR", "Paris", "Paris", 48.86, 2.35, ["Sorbonne University", "Université Paris Cité", "Sciences Po", "Université PSL", "Université Paris-Saclay"]),
  c("lyon", "FR", "Lyon", "Lion", 45.76, 4.84, ["Université Claude Bernard Lyon 1", "Université Lumière Lyon 2", "INSA Lyon", "ENS de Lyon"]),
  c("toulouse", "FR", "Toulouse", "Tuluza", 43.6, 1.44, ["Université Toulouse Capitole", "Université Toulouse III – Paul Sabatier", "ISAE-SUPAERO"]),
  c("lille", "FR", "Lille", "Lill", 50.63, 3.06, ["Université de Lille", "IÉSEG School of Management"]),
  c("strasbourg", "FR", "Strasbourg", "Strasburq", 48.57, 7.75, ["University of Strasbourg"]),
  c("montpellier", "FR", "Montpellier", "Monpelye", 43.61, 3.88, ["University of Montpellier", "Paul Valéry University Montpellier 3"]),
  c("grenoble", "FR", "Grenoble", "Qrenobl", 45.19, 5.72, ["Université Grenoble Alpes", "Grenoble INP"]),
  c("bordeaux", "FR", "Bordeaux", "Bordo", 44.84, -0.58, ["University of Bordeaux", "Bordeaux Montaigne University"]),

  /* ───── Spain ───── */
  c("madrid", "ES", "Madrid", "Madrid", 40.42, -3.7, ["Complutense University of Madrid", "Autonomous University of Madrid", "Technical University of Madrid (UPM)", "IE University", "Carlos III University of Madrid"]),
  c("barcelona", "ES", "Barcelona", "Barselona", 41.39, 2.17, ["University of Barcelona", "Autonomous University of Barcelona", "Pompeu Fabra University", "Polytechnic University of Catalonia"]),
  c("valencia", "ES", "Valencia", "Valensiya", 39.47, -0.38, ["University of Valencia", "Polytechnic University of Valencia"]),
  c("seville", "ES", "Seville", "Sevilya", 37.39, -5.98, ["University of Seville", "Pablo de Olavide University"]),
  c("granada", "ES", "Granada", "Qranada", 37.18, -3.6, ["University of Granada"]),
  c("salamanca", "ES", "Salamanca", "Salamanka", 40.97, -5.66, ["University of Salamanca"]),

  /* ───── Netherlands ───── */
  c("amsterdam", "NL", "Amsterdam", "Amsterdam", 52.37, 4.9, ["University of Amsterdam", "Vrije Universiteit Amsterdam", "Amsterdam University of Applied Sciences"]),
  c("rotterdam", "NL", "Rotterdam", "Rotterdam", 51.92, 4.48, ["Erasmus University Rotterdam", "Rotterdam University of Applied Sciences"]),
  c("utrecht", "NL", "Utrecht", "Utrext", 52.09, 5.12, ["Utrecht University", "HU University of Applied Sciences Utrecht"]),
  c("leiden", "NL", "Leiden", "Leyden", 52.16, 4.49, ["Leiden University"]),
  c("groningen", "NL", "Groningen", "Qroningen", 53.22, 6.57, ["University of Groningen", "Hanze University of Applied Sciences"]),
  c("delft", "NL", "Delft", "Delft", 52.01, 4.36, ["Delft University of Technology"]),
  c("eindhoven", "NL", "Eindhoven", "Eyndhoven", 51.44, 5.48, ["Eindhoven University of Technology", "Fontys University of Applied Sciences"]),
  c("maastricht", "NL", "Maastricht", "Maastrixt", 50.85, 5.69, ["Maastricht University"]),

  /* ───── Belgium ───── */
  c("brussels", "BE", "Brussels", "Brüssel", 50.85, 4.35, ["Université libre de Bruxelles", "Vrije Universiteit Brussel"]),
  c("leuven", "BE", "Leuven", "Lyoven", 50.88, 4.7, ["KU Leuven"]),
  c("ghent", "BE", "Ghent", "Gent", 51.05, 3.72, ["Ghent University"]),
  c("antwerp", "BE", "Antwerp", "Antverpen", 51.22, 4.4, ["University of Antwerp"]),
  c("liege", "BE", "Liège", "Lyej", 50.63, 5.57, ["University of Liège"]),

  /* ───── United Kingdom ───── */
  c("london", "GB", "London", "London", 51.51, -0.13, ["University College London (UCL)", "King's College London", "Imperial College London", "London School of Economics (LSE)", "Queen Mary University of London", "City St George's, University of London"]),
  c("manchester", "GB", "Manchester", "Mançester", 53.48, -2.24, ["University of Manchester", "Manchester Metropolitan University"]),
  c("edinburgh", "GB", "Edinburgh", "Edinburq", 55.95, -3.19, ["University of Edinburgh", "Heriot-Watt University", "Edinburgh Napier University"]),
  c("birmingham", "GB", "Birmingham", "Birmingem", 52.49, -1.89, ["University of Birmingham", "Aston University", "Birmingham City University"]),
  c("glasgow", "GB", "Glasgow", "Qlazqo", 55.86, -4.25, ["University of Glasgow", "University of Strathclyde", "Glasgow Caledonian University"]),
  c("leeds", "GB", "Leeds", "Lids", 53.8, -1.55, ["University of Leeds", "Leeds Beckett University"]),
  c("bristol", "GB", "Bristol", "Bristol", 51.45, -2.59, ["University of Bristol", "University of the West of England"]),
  c("oxford", "GB", "Oxford", "Oksford", 51.75, -1.26, ["University of Oxford", "Oxford Brookes University"]),
  c("cambridge", "GB", "Cambridge", "Kembric", 52.21, 0.12, ["University of Cambridge", "Anglia Ruskin University"]),
  c("nottingham", "GB", "Nottingham", "Nottingem", 52.95, -1.15, ["University of Nottingham", "Nottingham Trent University"]),
  c("sheffield", "GB", "Sheffield", "Şeffild", 53.38, -1.47, ["University of Sheffield", "Sheffield Hallam University"]),

  /* ───── Ireland ───── */
  c("dublin", "IE", "Dublin", "Dublin", 53.35, -6.26, ["Trinity College Dublin", "University College Dublin", "Dublin City University", "Technological University Dublin"]),
  c("cork", "IE", "Cork", "Kork", 51.9, -8.47, ["University College Cork", "Munster Technological University"]),
  c("galway", "IE", "Galway", "Qolvey", 53.27, -9.05, ["University of Galway"]),
  c("limerick", "IE", "Limerick", "Limerik", 52.66, -8.63, ["University of Limerick"]),

  /* ───── Baltics ───── */
  c("riga", "LV", "Riga", "Riqa", 56.95, 24.11, ["University of Latvia", "Riga Technical University", "Riga Stradiņš University", "Stockholm School of Economics in Riga", "RISEBA University"]),
  c("jelgava", "LV", "Jelgava", "Yelqava", 56.65, 23.71, ["Latvia University of Life Sciences and Technologies"]),
  c("daugavpils", "LV", "Daugavpils", "Dauqavpils", 55.87, 26.54, ["Daugavpils University"]),
  c("vilnius", "LT", "Vilnius", "Vilnüs", 54.69, 25.28, ["Vilnius University", "Vilnius Gediminas Technical University (VILNIUS TECH)", "Mykolas Romeris University", "ISM University of Management and Economics"]),
  c("kaunas", "LT", "Kaunas", "Kaunas", 54.9, 23.9, ["Kaunas University of Technology", "Vytautas Magnus University", "Lithuanian University of Health Sciences"]),
  c("klaipeda", "LT", "Klaipėda", "Klaypeda", 55.71, 21.14, ["Klaipėda University"]),
  c("tallinn", "EE", "Tallinn", "Tallin", 59.44, 24.75, ["Tallinn University of Technology (TalTech)", "Tallinn University", "Estonian Academy of Arts"]),
  c("tartu", "EE", "Tartu", "Tartu", 58.38, 26.72, ["University of Tartu", "Estonian University of Life Sciences"]),

  /* ───── Georgia ───── */
  c("tbilisi", "GE", "Tbilisi", "Tbilisi", 41.72, 44.79, ["Tbilisi State University", "Tbilisi State Medical University", "Free University of Tbilisi", "Georgian Technical University", "Ilia State University"]),
  c("batumi", "GE", "Batumi", "Batumi", 41.64, 41.63, ["Batumi Shota Rustaveli State University"]),
  c("kutaisi", "GE", "Kutaisi", "Kutaisi", 42.27, 42.7, ["Akaki Tsereteli State University", "Kutaisi International University"]),

  /* ───── Ukraine ───── */
  c("kyiv", "UA", "Kyiv", "Kiyev", 50.45, 30.52, ["Taras Shevchenko National University of Kyiv", "Igor Sikorsky Kyiv Polytechnic Institute", "Bogomolets National Medical University", "Kyiv-Mohyla Academy"]),
  c("kharkiv", "UA", "Kharkiv", "Xarkov", 49.99, 36.23, ["V. N. Karazin Kharkiv National University", "Kharkiv National Medical University"]),
  c("lviv", "UA", "Lviv", "Lvov", 49.84, 24.03, ["Ivan Franko National University of Lviv", "Lviv Polytechnic National University"]),
  c("odesa", "UA", "Odesa", "Odessa", 46.48, 30.72, ["Odesa I. I. Mechnikov National University", "Odesa National Medical University"]),

  /* ───── Russia ───── */
  c("moscow", "RU", "Moscow", "Moskva", 55.76, 37.62, ["Lomonosov Moscow State University", "HSE University", "Bauman Moscow State Technical University", "MGIMO University", "Moscow Institute of Physics and Technology (MIPT)"]),
  c("saint-petersburg", "RU", "Saint Petersburg", "Sankt-Peterburq", 59.94, 30.31, ["Saint Petersburg State University", "ITMO University", "Peter the Great St. Petersburg Polytechnic University"]),
  c("kazan", "RU", "Kazan", "Kazan", 55.79, 49.12, ["Kazan Federal University"]),
  c("novosibirsk", "RU", "Novosibirsk", "Novosibirsk", 55.03, 82.92, ["Novosibirsk State University"]),

  /* ───── Central Asia ───── */
  c("almaty", "KZ", "Almaty", "Almatı", 43.24, 76.89, ["Al-Farabi Kazakh National University", "Kazakh-British Technical University", "KIMEP University"]),
  c("astana", "KZ", "Astana", "Astana", 51.17, 71.45, ["Nazarbayev University", "L. N. Gumilyov Eurasian National University"]),
  c("tashkent", "UZ", "Tashkent", "Daşkənd", 41.3, 69.24, ["National University of Uzbekistan", "Westminster International University in Tashkent", "Inha University in Tashkent", "Tashkent State Technical University"]),
  c("samarkand", "UZ", "Samarkand", "Səmərqənd", 39.65, 66.96, ["Samarkand State University"]),

  /* ───── United States ───── */
  c("new-york", "US", "New York", "Nyu-York", 40.71, -74.01, ["Columbia University", "New York University (NYU)", "The New School", "City University of New York (CUNY)"]),
  c("boston", "US", "Boston", "Boston", 42.36, -71.06, ["Harvard University", "Massachusetts Institute of Technology (MIT)", "Boston University", "Northeastern University"]),
  c("los-angeles", "US", "Los Angeles", "Los-Anceles", 34.05, -118.24, ["University of California, Los Angeles (UCLA)", "University of Southern California (USC)"]),
  c("san-francisco", "US", "San Francisco", "San-Fransisko", 37.77, -122.42, ["University of California, Berkeley", "Stanford University", "San Francisco State University"]),
  c("chicago", "US", "Chicago", "Çikaqo", 41.88, -87.63, ["University of Chicago", "Northwestern University", "University of Illinois Chicago"]),
  c("washington-dc", "US", "Washington, D.C.", "Vaşinqton", 38.91, -77.04, ["Georgetown University", "George Washington University", "American University"]),

  /* ───── Canada ───── */
  c("toronto", "CA", "Toronto", "Toronto", 43.65, -79.38, ["University of Toronto", "Toronto Metropolitan University", "York University", "OCAD University"]),
  c("montreal", "CA", "Montreal", "Monreal", 45.5, -73.57, ["McGill University", "Concordia University", "Université de Montréal"]),
  c("vancouver", "CA", "Vancouver", "Vankuver", 49.28, -123.12, ["University of British Columbia", "Simon Fraser University"]),
  c("ottawa", "CA", "Ottawa", "Ottava", 45.42, -75.7, ["University of Ottawa", "Carleton University"]),
  c("calgary", "CA", "Calgary", "Kalqari", 51.05, -114.07, ["University of Calgary", "Mount Royal University"]),

  /* ───── East Asia ───── */
  c("seoul", "KR", "Seoul", "Seul", 37.57, 126.98, ["Seoul National University", "Yonsei University", "Korea University", "Hanyang University", "Sungkyunkwan University"]),
  c("busan", "KR", "Busan", "Pusan", 35.18, 129.08, ["Pusan National University", "Dong-A University"]),
  c("daejeon", "KR", "Daejeon", "Tecon", 36.35, 127.38, ["KAIST", "Chungnam National University"]),
  c("tokyo", "JP", "Tokyo", "Tokio", 35.68, 139.69, ["University of Tokyo", "Waseda University", "Keio University", "Tokyo Institute of Technology (Science Tokyo)"]),
  c("osaka", "JP", "Osaka", "Osaka", 34.69, 135.5, ["Osaka University", "Osaka Metropolitan University"]),
  c("kyoto", "JP", "Kyoto", "Kioto", 35.01, 135.77, ["Kyoto University", "Doshisha University", "Ritsumeikan University"]),
  c("beijing", "CN", "Beijing", "Pekin", 39.9, 116.41, ["Peking University", "Tsinghua University", "Beijing Language and Culture University", "Renmin University of China"]),
  c("shanghai", "CN", "Shanghai", "Şanxay", 31.23, 121.47, ["Fudan University", "Shanghai Jiao Tong University", "Tongji University"]),
  c("wuhan", "CN", "Wuhan", "Uxan", 30.59, 114.31, ["Wuhan University", "Huazhong University of Science and Technology"]),

  /* ───── Malaysia & Gulf ───── */
  c("kuala-lumpur", "MY", "Kuala Lumpur", "Kuala-Lumpur", 3.14, 101.69, ["University of Malaya", "Asia Pacific University", "Taylor's University", "Sunway University"]),
  c("penang", "MY", "Penang", "Pinanq", 5.41, 100.33, ["Universiti Sains Malaysia"]),
  c("dubai", "AE", "Dubai", "Dubay", 25.2, 55.27, ["University of Dubai", "Heriot-Watt University Dubai", "University of Wollongong in Dubai", "Middlesex University Dubai"]),
  c("abu-dhabi", "AE", "Abu Dhabi", "Əbu-Dabi", 24.45, 54.38, ["Khalifa University", "New York University Abu Dhabi", "Sorbonne University Abu Dhabi"]),
  c("sharjah", "AE", "Sharjah", "Şarqa", 25.35, 55.39, ["American University of Sharjah", "University of Sharjah"]),
  c("doha", "QA", "Doha", "Doha", 25.29, 51.53, ["Qatar University", "Hamad Bin Khalifa University", "Georgetown University in Qatar"]),
  c("riyadh", "SA", "Riyadh", "Ər-Riyad", 24.71, 46.68, ["King Saud University", "Prince Sultan University"]),
  c("jeddah", "SA", "Jeddah", "Ciddə", 21.49, 39.19, ["King Abdulaziz University", "Effat University"]),

  /* ───── Southeast Europe ───── */
  c("bucharest", "RO", "Bucharest", "Buxarest", 44.43, 26.1, ["University of Bucharest", "Politehnica University of Bucharest", "Bucharest University of Economic Studies", "Carol Davila University of Medicine and Pharmacy"]),
  c("cluj-napoca", "RO", "Cluj-Napoca", "Kluj-Napoka", 46.77, 23.6, ["Babeș-Bolyai University", "Iuliu Hațieganu University of Medicine and Pharmacy", "Technical University of Cluj-Napoca"]),
  c("iasi", "RO", "Iași", "Yaş", 47.16, 27.59, ["Alexandru Ioan Cuza University", "Grigore T. Popa University of Medicine and Pharmacy"]),
  c("sofia", "BG", "Sofia", "Sofiya", 42.7, 23.32, ["Sofia University St. Kliment Ohridski", "Technical University of Sofia", "Medical University of Sofia"]),
  c("plovdiv", "BG", "Plovdiv", "Plovdiv", 42.14, 24.75, ["Plovdiv University Paisii Hilendarski", "Medical University of Plovdiv"]),
  c("varna", "BG", "Varna", "Varna", 43.21, 27.91, ["Medical University of Varna", "University of Economics – Varna"]),
  c("bratislava", "SK", "Bratislava", "Bratislava", 48.15, 17.11, ["Comenius University Bratislava", "Slovak University of Technology in Bratislava"]),
  c("kosice", "SK", "Košice", "Koşitse", 48.72, 21.26, ["Pavol Jozef Šafárik University", "Technical University of Košice"]),
  c("ljubljana", "SI", "Ljubljana", "Lyublyana", 46.06, 14.51, ["University of Ljubljana"]),
  c("maribor", "SI", "Maribor", "Maribor", 46.55, 15.65, ["University of Maribor"]),
  c("zagreb", "HR", "Zagreb", "Zaqreb", 45.81, 15.98, ["University of Zagreb"]),
  c("split", "HR", "Split", "Split", 43.51, 16.44, ["University of Split"]),
  c("rijeka", "HR", "Rijeka", "Riyeka", 45.33, 14.44, ["University of Rijeka"]),
  c("belgrade", "RS", "Belgrade", "Belqrad", 44.79, 20.45, ["University of Belgrade", "Singidunum University"]),
  c("novi-sad", "RS", "Novi Sad", "Novi Sad", 45.27, 19.83, ["University of Novi Sad"]),

  /* ───── Nordics ───── */
  c("helsinki", "FI", "Helsinki", "Helsinki", 60.17, 24.94, ["University of Helsinki", "Aalto University", "Metropolia University of Applied Sciences"]),
  c("tampere", "FI", "Tampere", "Tampere", 61.5, 23.76, ["Tampere University"]),
  c("turku", "FI", "Turku", "Turku", 60.45, 22.27, ["University of Turku", "Åbo Akademi University"]),
  c("stockholm", "SE", "Stockholm", "Stokholm", 59.33, 18.07, ["KTH Royal Institute of Technology", "Stockholm University", "Karolinska Institutet", "Stockholm School of Economics"]),
  c("uppsala", "SE", "Uppsala", "Uppsala", 59.86, 17.64, ["Uppsala University"]),
  c("lund", "SE", "Lund", "Lund", 55.7, 13.19, ["Lund University"]),
  c("gothenburg", "SE", "Gothenburg", "Göteborq", 57.71, 11.97, ["University of Gothenburg", "Chalmers University of Technology"]),
  c("oslo", "NO", "Oslo", "Oslo", 59.91, 10.75, ["University of Oslo", "OsloMet", "BI Norwegian Business School"]),
  c("bergen", "NO", "Bergen", "Bergen", 60.39, 5.32, ["University of Bergen", "Norwegian School of Economics (NHH)"]),
  c("trondheim", "NO", "Trondheim", "Trondheym", 63.43, 10.4, ["Norwegian University of Science and Technology (NTNU)"]),
  c("copenhagen", "DK", "Copenhagen", "Kopenhagen", 55.68, 12.57, ["University of Copenhagen", "Copenhagen Business School", "Technical University of Denmark (DTU)"]),
  c("aarhus", "DK", "Aarhus", "Orhus", 56.16, 10.2, ["Aarhus University"]),

  /* ───── Iberia & Mediterranean ───── */
  c("lisbon", "PT", "Lisbon", "Lissabon", 38.72, -9.14, ["University of Lisbon", "NOVA University Lisbon", "ISCTE – University Institute of Lisbon", "Católica Lisbon"]),
  c("porto", "PT", "Porto", "Porto", 41.16, -8.63, ["University of Porto", "Polytechnic of Porto"]),
  c("coimbra", "PT", "Coimbra", "Koimbra", 40.21, -8.43, ["University of Coimbra"]),
  c("athens", "GR", "Athens", "Afina", 37.98, 23.73, ["National and Kapodistrian University of Athens", "National Technical University of Athens", "Athens University of Economics and Business"]),
  c("thessaloniki", "GR", "Thessaloniki", "Saloniki", 40.64, 22.94, ["Aristotle University of Thessaloniki", "University of Macedonia"]),
  c("nicosia", "CY", "Nicosia", "Nikosiya", 35.19, 33.38, ["University of Cyprus", "University of Nicosia", "Near East University", "European University Cyprus"]),
  c("famagusta", "CY", "Famagusta", "Famaqusta", 35.12, 33.94, ["Eastern Mediterranean University"]),
  c("kyrenia", "CY", "Kyrenia", "Girne", 35.34, 33.32, ["Girne American University", "University of Kyrenia"]),
  c("limassol", "CY", "Limassol", "Limasol", 34.71, 33.02, ["Cyprus University of Technology"]),
];
