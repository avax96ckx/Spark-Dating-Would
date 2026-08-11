export interface Country {
  code: string;
  name: string;
  flag: string;
  region: string;
}

export const COUNTRIES: Country[] = [
  // Africa
  { code: "TZ", name: "Tanzania", flag: "🇹🇿", region: "Africa" },
  { code: "KE", name: "Kenya", flag: "🇰🇪", region: "Africa" },
  { code: "UG", name: "Uganda", flag: "🇺🇬", region: "Africa" },
  { code: "RW", name: "Rwanda", flag: "🇷🇼", region: "Africa" },
  { code: "BI", name: "Burundi", flag: "🇧🇮", region: "Africa" },
  { code: "NG", name: "Nigeria", flag: "🇳🇬", region: "Africa" },
  { code: "GH", name: "Ghana", flag: "🇬🇭", region: "Africa" },
  { code: "ZA", name: "South Africa", flag: "🇿🇦", region: "Africa" },
  { code: "ET", name: "Ethiopia", flag: "🇪🇹", region: "Africa" },
  { code: "EG", name: "Egypt", flag: "🇪🇬", region: "Africa" },
  { code: "MA", name: "Morocco", flag: "🇲🇦", region: "Africa" },
  { code: "SN", name: "Senegal", flag: "🇸🇳", region: "Africa" },
  { code: "CI", name: "Ivory Coast", flag: "🇨🇮", region: "Africa" },
  { code: "CM", name: "Cameroon", flag: "🇨🇲", region: "Africa" },
  { code: "ZM", name: "Zambia", flag: "🇿🇲", region: "Africa" },
  { code: "ZW", name: "Zimbabwe", flag: "🇿🇼", region: "Africa" },
  { code: "MZ", name: "Mozambique", flag: "🇲🇿", region: "Africa" },
  { code: "AO", name: "Angola", flag: "🇦🇴", region: "Africa" },
  { code: "MW", name: "Malawi", flag: "🇲🇼", region: "Africa" },
  { code: "SD", name: "Sudan", flag: "🇸🇩", region: "Africa" },
  { code: "TN", name: "Tunisia", flag: "🇹🇳", region: "Africa" },
  { code: "LY", name: "Libya", flag: "🇱🇾", region: "Africa" },
  { code: "DZ", name: "Algeria", flag: "🇩🇿", region: "Africa" },
  // Europe
  { code: "GB", name: "United Kingdom", flag: "🇬🇧", region: "Europe" },
  { code: "DE", name: "Germany", flag: "🇩🇪", region: "Europe" },
  { code: "FR", name: "France", flag: "🇫🇷", region: "Europe" },
  { code: "IT", name: "Italy", flag: "🇮🇹", region: "Europe" },
  { code: "ES", name: "Spain", flag: "🇪🇸", region: "Europe" },
  { code: "NL", name: "Netherlands", flag: "🇳🇱", region: "Europe" },
  { code: "SE", name: "Sweden", flag: "🇸🇪", region: "Europe" },
  { code: "NO", name: "Norway", flag: "🇳🇴", region: "Europe" },
  { code: "DK", name: "Denmark", flag: "🇩🇰", region: "Europe" },
  { code: "FI", name: "Finland", flag: "🇫🇮", region: "Europe" },
  { code: "CH", name: "Switzerland", flag: "🇨🇭", region: "Europe" },
  { code: "AT", name: "Austria", flag: "🇦🇹", region: "Europe" },
  { code: "BE", name: "Belgium", flag: "🇧🇪", region: "Europe" },
  { code: "PT", name: "Portugal", flag: "🇵🇹", region: "Europe" },
  { code: "PL", name: "Poland", flag: "🇵🇱", region: "Europe" },
  { code: "RU", name: "Russia", flag: "🇷🇺", region: "Europe" },
  { code: "UA", name: "Ukraine", flag: "🇺🇦", region: "Europe" },
  { code: "GR", name: "Greece", flag: "🇬🇷", region: "Europe" },
  { code: "IE", name: "Ireland", flag: "🇮🇪", region: "Europe" },
  // North America
  { code: "US", name: "United States", flag: "🇺🇸", region: "North America" },
  { code: "CA", name: "Canada", flag: "🇨🇦", region: "North America" },
  { code: "MX", name: "Mexico", flag: "🇲🇽", region: "North America" },
  // South America
  { code: "BR", name: "Brazil", flag: "🇧🇷", region: "South America" },
  { code: "AR", name: "Argentina", flag: "🇦🇷", region: "South America" },
  { code: "CO", name: "Colombia", flag: "🇨🇴", region: "South America" },
  { code: "CL", name: "Chile", flag: "🇨🇱", region: "South America" },
  // Asia
  { code: "IN", name: "India", flag: "🇮🇳", region: "Asia" },
  { code: "PK", name: "Pakistan", flag: "🇵🇰", region: "Asia" },
  { code: "AE", name: "United Arab Emirates", flag: "🇦🇪", region: "Asia" },
  { code: "SA", name: "Saudi Arabia", flag: "🇸🇦", region: "Asia" },
  { code: "QA", name: "Qatar", flag: "🇶🇦", region: "Asia" },
  { code: "JP", name: "Japan", flag: "🇯🇵", region: "Asia" },
  { code: "CN", name: "China", flag: "🇨🇳", region: "Asia" },
  { code: "KR", name: "South Korea", flag: "🇰🇷", region: "Asia" },
  { code: "SG", name: "Singapore", flag: "🇸🇬", region: "Asia" },
  { code: "MY", name: "Malaysia", flag: "🇲🇾", region: "Asia" },
  { code: "ID", name: "Indonesia", flag: "🇮🇩", region: "Asia" },
  { code: "PH", name: "Philippines", flag: "🇵🇭", region: "Asia" },
  { code: "TH", name: "Thailand", flag: "🇹🇭", region: "Asia" },
  { code: "VN", name: "Vietnam", flag: "🇻🇳", region: "Asia" },
  { code: "BD", name: "Bangladesh", flag: "🇧🇩", region: "Asia" },
  { code: "TR", name: "Turkey", flag: "🇹🇷", region: "Asia" },
  // Oceania
  { code: "AU", name: "Australia", flag: "🇦🇺", region: "Oceania" },
  { code: "NZ", name: "New Zealand", flag: "🇳🇿", region: "Oceania" },
];

export const AFRICAN_COUNTRY_CODES = COUNTRIES
  .filter((c) => c.region === "Africa")
  .map((c) => c.code);

// Cities by country code for dropdown selection
export const CITIES_BY_COUNTRY: Record<string, string[]> = {
  TZ: ["Dar es Salaam", "Arusha", "Mwanza", "Dodoma", "Zanzibar", "Moshi", "Tanga", "Morogoro", "Iringa", "Mbeya", "Tabora", "Kigoma", "Songea", "Lindi", "Mtwara", "Musoma", "Sumbawanga", "Mpanda", "Bukoba", "Shinyanga"],
  KE: ["Nairobi", "Mombasa", "Kisumu", "Nakuru", "Eldoret", "Thika", "Nyeri", "Machakos", "Malindi", "Kitale", "Kericho", "Meru", "Nanyuki", "Isiolo"],
  UG: ["Kampala", "Gulu", "Lira", "Mbarara", "Jinja", "Entebbe", "Masaka", "Kasese", "Fort Portal", "Arua", "Mbale", "Soroti", "Kabale"],
  RW: ["Kigali", "Butare", "Gitarama", "Ruhengeri", "Gisenyi", "Byumba", "Cyangugu", "Kibungo", "Musanze"],
  BI: ["Bujumbura", "Gitega", "Ngozi", "Rumonge", "Muyinga", "Ruyigi"],
  NG: ["Lagos", "Abuja", "Kano", "Ibadan", "Port Harcourt", "Benin City", "Maiduguri", "Zaria", "Aba", "Jos", "Enugu", "Kaduna", "Abeokuta", "Onitsha", "Warri"],
  GH: ["Accra", "Kumasi", "Tamale", "Sekondi-Takoradi", "Cape Coast", "Tema", "Sunyani", "Koforidua", "Ho", "Wa"],
  ZA: ["Johannesburg", "Cape Town", "Durban", "Pretoria", "Port Elizabeth", "Bloemfontein", "Polokwane", "East London", "Nelspruit", "Kimberley"],
  ET: ["Addis Ababa", "Dire Dawa", "Mekelle", "Gondar", "Bahir Dar", "Hawassa", "Jimma", "Adama", "Harar", "Jijiga"],
  EG: ["Cairo", "Alexandria", "Giza", "Shubra El-Kheima", "Port Said", "Suez", "Luxor", "Aswan", "Assiut", "Mansoura"],
  MA: ["Casablanca", "Rabat", "Fez", "Marrakech", "Agadir", "Tangier", "Oujda", "Kenitra", "Tetouan", "Meknes"],
  SN: ["Dakar", "Thiès", "Saint-Louis", "Kaolack", "Ziguinchor", "Diourbel", "Louga", "Tambacounda"],
  CI: ["Abidjan", "Bouaké", "Daloa", "San-Pédro", "Yamoussoukro", "Korhogo", "Man"],
  CM: ["Yaoundé", "Douala", "Bamenda", "Bafoussam", "Garoua", "Maroua", "Ngaoundéré"],
  ZM: ["Lusaka", "Kitwe", "Ndola", "Livingstone", "Kabwe", "Chingola", "Mufulira", "Kasama"],
  ZW: ["Harare", "Bulawayo", "Chitungwiza", "Mutare", "Gweru", "Kwekwe", "Kadoma", "Masvingo"],
  MZ: ["Maputo", "Matola", "Beira", "Nampula", "Chimoio", "Nacala", "Quelimane", "Tete"],
  AO: ["Luanda", "Huambo", "Lobito", "Benguela", "Kuito", "Lubango", "Malanje"],
  MW: ["Lilongwe", "Blantyre", "Mzuzu", "Zomba", "Kasungu", "Mangochi"],
  SD: ["Khartoum", "Omdurman", "Port Sudan", "Kassala", "El Obeid", "Wad Madani", "Gedaref"],
  TN: ["Tunis", "Sfax", "Sousse", "Gabès", "Bizerte", "Ariana", "Gafsa"],
  DZ: ["Algiers", "Oran", "Constantine", "Annaba", "Blida", "Batna", "Djelfa"],
  LY: ["Tripoli", "Benghazi", "Misrata", "Bayda", "Sabha", "Zawiya"],
  GB: ["London", "Manchester", "Birmingham", "Leeds", "Glasgow", "Liverpool", "Edinburgh", "Bristol", "Cardiff", "Sheffield", "Leicester", "Coventry", "Bradford", "Nottingham"],
  DE: ["Berlin", "Hamburg", "Munich", "Cologne", "Frankfurt", "Stuttgart", "Düsseldorf", "Dortmund", "Leipzig", "Bremen", "Dresden", "Hanover"],
  FR: ["Paris", "Marseille", "Lyon", "Toulouse", "Nice", "Nantes", "Strasbourg", "Montpellier", "Bordeaux", "Lille", "Rennes", "Grenoble"],
  IT: ["Rome", "Milan", "Naples", "Turin", "Palermo", "Genoa", "Bologna", "Florence", "Venice", "Catania", "Bari", "Verona"],
  ES: ["Madrid", "Barcelona", "Valencia", "Seville", "Zaragoza", "Málaga", "Murcia", "Palma", "Bilbao", "Alicante", "Córdoba", "Valladolid"],
  NL: ["Amsterdam", "Rotterdam", "The Hague", "Utrecht", "Eindhoven", "Tilburg", "Groningen", "Almere"],
  SE: ["Stockholm", "Gothenburg", "Malmö", "Uppsala", "Västerås", "Örebro", "Linköping"],
  NO: ["Oslo", "Bergen", "Trondheim", "Stavanger", "Drammen", "Kristiansand", "Fredrikstad"],
  DK: ["Copenhagen", "Aarhus", "Odense", "Aalborg", "Esbjerg", "Randers"],
  FI: ["Helsinki", "Espoo", "Tampere", "Vantaa", "Oulu", "Turku", "Jyväskylä"],
  CH: ["Zurich", "Geneva", "Basel", "Bern", "Lausanne", "Winterthur"],
  AT: ["Vienna", "Graz", "Linz", "Salzburg", "Innsbruck", "Klagenfurt"],
  BE: ["Brussels", "Antwerp", "Ghent", "Charleroi", "Liège", "Bruges"],
  PT: ["Lisbon", "Porto", "Braga", "Coimbra", "Funchal", "Setubal"],
  PL: ["Warsaw", "Krakow", "Lodz", "Wroclaw", "Poznan", "Gdansk", "Szczecin"],
  RU: ["Moscow", "Saint Petersburg", "Novosibirsk", "Yekaterinburg", "Kazan", "Nizhny Novgorod"],
  UA: ["Kyiv", "Kharkiv", "Dnipro", "Odessa", "Lviv", "Zaporizhzhia"],
  GR: ["Athens", "Thessaloniki", "Patras", "Heraklion", "Piraeus", "Larissa"],
  IE: ["Dublin", "Cork", "Limerick", "Galway", "Waterford", "Drogheda"],
  US: ["New York", "Los Angeles", "Chicago", "Houston", "Phoenix", "Philadelphia", "San Antonio", "San Diego", "Dallas", "San Jose", "Miami", "Atlanta", "Seattle", "Boston", "Denver", "Washington DC", "Las Vegas", "Portland", "Nashville", "Oklahoma City"],
  CA: ["Toronto", "Montreal", "Vancouver", "Calgary", "Edmonton", "Ottawa", "Winnipeg", "Quebec City", "Hamilton", "Kitchener"],
  MX: ["Mexico City", "Guadalajara", "Monterrey", "Puebla", "Tijuana", "Cancún", "León", "Ciudad Juárez"],
  BR: ["São Paulo", "Rio de Janeiro", "Brasília", "Salvador", "Fortaleza", "Belo Horizonte", "Manaus", "Curitiba", "Recife", "Porto Alegre"],
  AR: ["Buenos Aires", "Córdoba", "Rosario", "Mendoza", "La Plata", "Mar del Plata", "Tucumán"],
  CO: ["Bogotá", "Medellín", "Cali", "Barranquilla", "Cartagena", "Bucaramanga"],
  CL: ["Santiago", "Valparaíso", "Concepción", "Antofagasta", "Temuco", "Viña del Mar"],
  IN: ["Mumbai", "Delhi", "Bangalore", "Hyderabad", "Chennai", "Kolkata", "Pune", "Ahmedabad", "Jaipur", "Surat", "Lucknow", "Kanpur", "Nagpur", "Indore", "Bhopal"],
  PK: ["Karachi", "Lahore", "Faisalabad", "Rawalpindi", "Islamabad", "Peshawar", "Multan", "Quetta", "Hyderabad"],
  AE: ["Dubai", "Abu Dhabi", "Sharjah", "Ajman", "Ras Al Khaimah", "Al Ain", "Fujairah"],
  SA: ["Riyadh", "Jeddah", "Mecca", "Medina", "Dammam", "Khobar", "Tabuk", "Hofuf", "Taif"],
  QA: ["Doha", "Al Wakrah", "Al Khor", "Al Rayyan", "Dukhan", "Mesaieed"],
  JP: ["Tokyo", "Osaka", "Nagoya", "Sapporo", "Fukuoka", "Kobe", "Kyoto", "Yokohama", "Hiroshima", "Sendai"],
  CN: ["Beijing", "Shanghai", "Guangzhou", "Shenzhen", "Chengdu", "Wuhan", "Xi'an", "Hangzhou", "Chongqing", "Tianjin"],
  KR: ["Seoul", "Busan", "Incheon", "Daegu", "Daejeon", "Gwangju", "Suwon"],
  SG: ["Singapore"],
  MY: ["Kuala Lumpur", "George Town", "Ipoh", "Shah Alam", "Petaling Jaya", "Johor Bahru", "Kota Kinabalu"],
  ID: ["Jakarta", "Surabaya", "Bandung", "Medan", "Semarang", "Makassar", "Palembang", "Denpasar"],
  PH: ["Manila", "Quezon City", "Davao", "Caloocan", "Cebu City", "Zamboanga", "Antipolo"],
  TH: ["Bangkok", "Nonthaburi", "Pak Kret", "Hat Yai", "Chiang Mai", "Pattaya"],
  VN: ["Ho Chi Minh City", "Hanoi", "Da Nang", "Hai Phong", "Can Tho", "Bien Hoa"],
  BD: ["Dhaka", "Chittagong", "Sylhet", "Rajshahi", "Khulna", "Comilla"],
  TR: ["Istanbul", "Ankara", "Izmir", "Bursa", "Adana", "Gaziantep", "Konya", "Antalya"],
  AU: ["Sydney", "Melbourne", "Brisbane", "Perth", "Adelaide", "Gold Coast", "Canberra", "Darwin", "Hobart"],
  NZ: ["Auckland", "Wellington", "Christchurch", "Hamilton", "Tauranga", "Napier", "Dunedin"],
};

export const RELATIONSHIP_GOALS = [
  "Serious Relationship",
  "Marriage",
  "Long-Term Relationship",
  "Dating With Intention",
  "Open To Relationship",
  "Friendship First",
];

export const GENDER_OPTIONS = [
  { value: "man", label: "Man" },
  { value: "woman", label: "Woman" },
  { value: "non_binary", label: "Non-binary" },
  { value: "other", label: "Other" },
];

export const LOOKING_FOR_OPTIONS = [
  { value: "women", label: "Women" },
  { value: "men", label: "Men" },
  { value: "everyone", label: "Everyone" },
];

export const INTEREST_OPTIONS = [
  "Travel", "Music", "Fitness", "Cooking", "Art", "Photography", "Reading",
  "Movies", "Dancing", "Yoga", "Hiking", "Coffee", "Tech", "Fashion",
  "Nature", "Gaming", "Business", "Languages", "Food", "Sports",
  "Spirituality", "Family", "Faith", "Volunteering", "Science",
];

export const LANGUAGE_OPTIONS = [
  "English", "Swahili", "French", "Arabic", "Portuguese", "Spanish",
  "Hindi", "Mandarin", "Yoruba", "Hausa", "Amharic", "Somali",
  "Zulu", "Afrikaans", "German", "Italian", "Dutch",
];
