// Zone-to-country data: IANA tzdb 2026b zone.tab and backward links.
const flagAccents = new Map<string, string>();
const accentsByCountry: [accent: string, zones: string][] = [
  ["#dc2626", "Europe/Andorra"], // AD
  ["#dc2626", "Asia/Dubai"], // AE
  ["#242424", "Asia/Kabul"], // AF
  ["#f5a623", "America/Antigua"], // AG
  ["#0057b8", "America/Anguilla"], // AI
  ["#dc2626", "Europe/Tirane"], // AL
  ["#a6192e", "Asia/Yerevan"], // AM
  ["#dc2626", "Africa/Luanda"], // AO
  ["#62a6dc", "America/Argentina/Buenos_Aires America/Argentina/Catamarca America/Argentina/ComodRivadavia America/Argentina/Cordoba America/Argentina/Jujuy America/Argentina/La_Rioja America/Argentina/Mendoza America/Argentina/Rio_Gallegos America/Argentina/Salta America/Argentina/San_Juan America/Argentina/San_Luis America/Argentina/Tucuman America/Argentina/Ushuaia America/Buenos_Aires America/Catamarca America/Cordoba America/Jujuy America/Mendoza America/Rosario"], // AR
  ["#0057b8", "Pacific/Pago_Pago Pacific/Samoa US/Samoa"], // AS
  ["#dc2626", "Europe/Vienna"], // AT
  ["#0057b8", "Antarctica/Macquarie Australia/ACT Australia/Adelaide Australia/Brisbane Australia/Broken_Hill Australia/Canberra Australia/Currie Australia/Darwin Australia/Eucla Australia/Hobart Australia/LHI Australia/Lindeman Australia/Lord_Howe Australia/Melbourne Australia/NSW Australia/North Australia/Perth Australia/Queensland Australia/South Australia/Sydney Australia/Tasmania Australia/Victoria Australia/West Australia/Yancowinna"], // AU
  ["#0057b8", "America/Aruba"], // AW
  ["#0057b8", "Europe/Mariehamn"], // AX
  ["#a6192e", "Asia/Baku"], // AZ
  ["#0057b8", "Europe/Sarajevo"], // BA
  ["#0057b8", "America/Barbados"], // BB
  ["#00843d", "Asia/Dacca Asia/Dhaka"], // BD
  ["#a6192e", "Europe/Brussels"], // BE
  ["#a6192e", "Africa/Ouagadougou"], // BF
  ["#078930", "Europe/Sofia"], // BG
  ["#dc2626", "Asia/Bahrain"], // BH
  ["#dc2626", "Africa/Bujumbura"], // BI
  ["#00843d", "Africa/Porto-Novo"], // BJ
  ["#0057b8", "America/St_Barthelemy"], // BL
  ["#dc2626", "Atlantic/Bermuda"], // BM
  ["#f5c400", "Asia/Brunei"], // BN
  ["#078930", "America/La_Paz"], // BO
  ["#0057b8", "America/Kralendijk"], // BQ
  ["#00843d", "America/Araguaina America/Bahia America/Belem America/Boa_Vista America/Campo_Grande America/Cuiaba America/Eirunepe America/Fortaleza America/Maceio America/Manaus America/Noronha America/Porto_Acre America/Porto_Velho America/Recife America/Rio_Branco America/Santarem America/Sao_Paulo Brazil/Acre Brazil/DeNoronha Brazil/East Brazil/West"], // BR
  ["#0057b8", "America/Nassau"], // BS
  ["#f5a623", "Asia/Thimbu Asia/Thimphu"], // BT
  ["#62a6dc", "Africa/Gaborone"], // BW
  ["#dc2626", "Europe/Minsk"], // BY
  ["#62a6dc", "America/Belize"], // BZ
  ["#dc2626", "America/Atikokan America/Blanc-Sablon America/Cambridge_Bay America/Coral_Harbour America/Creston America/Dawson America/Dawson_Creek America/Edmonton America/Fort_Nelson America/Glace_Bay America/Goose_Bay America/Halifax America/Inuvik America/Iqaluit America/Moncton America/Montreal America/Nipigon America/Pangnirtung America/Rainy_River America/Rankin_Inlet America/Regina America/Resolute America/St_Johns America/Swift_Current America/Thunder_Bay America/Toronto America/Vancouver America/Whitehorse America/Winnipeg America/Yellowknife Canada/Atlantic Canada/Central Canada/Eastern Canada/Mountain Canada/Newfoundland Canada/Pacific Canada/Saskatchewan Canada/Yukon"], // CA
  ["#0057b8", "Indian/Cocos"], // CC
  ["#f5a623", "Africa/Kinshasa Africa/Lubumbashi"], // CD
  ["#00843d", "Africa/Bangui"], // CF
  ["#a6192e", "Africa/Brazzaville"], // CG
  ["#dc2626", "Europe/Zurich"], // CH
  ["#00843d", "Africa/Abidjan"], // CI
  ["#0057b8", "Pacific/Rarotonga"], // CK
  ["#a6192e", "America/Coyhaique America/Punta_Arenas America/Santiago Chile/Continental Chile/EasterIsland Pacific/Easter"], // CL
  ["#00843d", "Africa/Douala"], // CM
  ["#dc2626", "Asia/Chongqing Asia/Chungking Asia/Harbin Asia/Kashgar Asia/Shanghai Asia/Urumqi PRC"], // CN
  ["#f5a623", "America/Bogota"], // CO
  ["#a6192e", "America/Costa_Rica"], // CR
  ["#ce1126", "America/Havana Cuba"], // CU
  ["#023f88", "Atlantic/Cape_Verde"], // CV
  ["#dc2626", "America/Curacao"], // CW
  ["#0057b8", "Indian/Christmas"], // CX
  ["#ff6b35", "Asia/Famagusta Asia/Nicosia Europe/Nicosia"], // CY
  ["#023f88", "Europe/Prague"], // CZ
  ["#f5a623", "Europe/Berlin Europe/Busingen"], // DE
  ["#a6192e", "Africa/Djibouti"], // DJ
  ["#dc2626", "Europe/Copenhagen"], // DK
  ["#00843d", "America/Dominica"], // DM
  ["#0057b8", "America/Santo_Domingo"], // DO
  ["#dc2626", "Africa/Algiers"], // DZ
  ["#f5a623", "America/Guayaquil Pacific/Galapagos"], // EC
  ["#0057b8", "Europe/Tallinn"], // EE
  ["#dc2626", "Africa/Cairo Egypt"], // EG
  ["#078930", "Africa/El_Aaiun"], // EH
  ["#00843d", "Africa/Asmara Africa/Asmera"], // ER
  ["#dc2626", "Africa/Ceuta Atlantic/Canary Europe/Madrid"], // ES
  ["#00843d", "Africa/Addis_Ababa"], // ET
  ["#023f88", "Europe/Helsinki"], // FI
  ["#0057b8", "Pacific/Fiji"], // FJ
  ["#0057b8", "Atlantic/Stanley"], // FK
  ["#0057b8", "Pacific/Chuuk Pacific/Kosrae Pacific/Pohnpei Pacific/Ponape Pacific/Truk Pacific/Yap"], // FM
  ["#0057b8", "Atlantic/Faeroe Atlantic/Faroe"], // FO
  ["#0057b8", "Europe/Paris"], // FR
  ["#00843d", "Africa/Libreville"], // GA
  ["#0057b8", "Europe/Belfast Europe/London GB GB-Eire"], // GB
  ["#00843d", "America/Grenada"], // GD
  ["#dc2626", "Asia/Tbilisi"], // GE
  ["#0057b8", "America/Cayenne"], // GF
  ["#0057b8", "Europe/Guernsey"], // GG
  ["#f5a623", "Africa/Accra"], // GH
  ["#0057b8", "Europe/Gibraltar"], // GI
  ["#dc2626", "America/Danmarkshavn America/Godthab America/Nuuk America/Scoresbysund America/Thule"], // GL
  ["#00843d", "Africa/Banjul"], // GM
  ["#00843d", "Africa/Conakry"], // GN
  ["#0057b8", "America/Guadeloupe"], // GP
  ["#00843d", "Africa/Malabo"], // GQ
  ["#0057b8", "Europe/Athens"], // GR
  ["#0057b8", "Atlantic/South_Georgia"], // GS
  ["#62a6dc", "America/Guatemala"], // GT
  ["#0057b8", "Pacific/Guam"], // GU
  ["#00843d", "Africa/Bissau"], // GW
  ["#00843d", "America/Guyana"], // GY
  ["#dc2626", "Asia/Hong_Kong Hongkong"], // HK
  ["#62a6dc", "America/Tegucigalpa"], // HN
  ["#0057b8", "Europe/Zagreb"], // HR
  ["#0057b8", "America/Port-au-Prince"], // HT
  ["#00843d", "Europe/Budapest"], // HU
  ["#dc2626", "Asia/Jakarta Asia/Jayapura Asia/Makassar Asia/Pontianak Asia/Ujung_Pandang"], // ID
  ["#00843d", "Eire Europe/Dublin"], // IE
  ["#62a6dc", "Asia/Jerusalem Asia/Tel_Aviv Israel"], // IL
  ["#dc2626", "Europe/Isle_of_Man"], // IM
  ["#f5a623", "Asia/Calcutta Asia/Kolkata"], // IN
  ["#0057b8", "Indian/Chagos"], // IO
  ["#dc2626", "Asia/Baghdad"], // IQ
  ["#00843d", "Asia/Tehran Iran"], // IR
  ["#0057b8", "Atlantic/Reykjavik Iceland"], // IS
  ["#00843d", "Europe/Rome"], // IT
  ["#dc2626", "Europe/Jersey"], // JE
  ["#00843d", "America/Jamaica Jamaica"], // JM
  ["#a6192e", "Asia/Amman"], // JO
  ["#dc2626", "Asia/Tokyo Japan"], // JP
  ["#00843d", "Africa/Nairobi"], // KE
  ["#dc2626", "Asia/Bishkek"], // KG
  ["#a6192e", "Asia/Phnom_Penh"], // KH
  ["#0057b8", "Pacific/Enderbury Pacific/Kanton Pacific/Kiritimati Pacific/Tarawa"], // KI
  ["#00843d", "Indian/Comoro"], // KM
  ["#a6192e", "America/St_Kitts"], // KN
  ["#dc2626", "Asia/Pyongyang"], // KP
  ["#023f88", "Asia/Seoul ROK"], // KR
  ["#a6192e", "Asia/Kuwait"], // KW
  ["#0057b8", "America/Cayman"], // KY
  ["#0057b8", "Asia/Almaty Asia/Aqtau Asia/Aqtobe Asia/Atyrau Asia/Oral Asia/Qostanay Asia/Qyzylorda"], // KZ
  ["#a6192e", "Asia/Vientiane"], // LA
  ["#a6192e", "Asia/Beirut"], // LB
  ["#0057b8", "America/St_Lucia"], // LC
  ["#dc2626", "Europe/Vaduz"], // LI
  ["#f5a623", "Asia/Colombo"], // LK
  ["#a6192e", "Africa/Monrovia"], // LR
  ["#00843d", "Africa/Maseru"], // LS
  ["#00843d", "Europe/Vilnius"], // LT
  ["#0057b8", "Europe/Luxembourg"], // LU
  ["#741535", "Europe/Riga"], // LV
  ["#a6192e", "Africa/Tripoli Libya"], // LY
  ["#dc2626", "Africa/Casablanca"], // MA
  ["#dc2626", "Europe/Monaco"], // MC
  ["#ce1126", "Europe/Chisinau Europe/Tiraspol"], // MD
  ["#dc2626", "Europe/Podgorica"], // ME
  ["#0057b8", "America/Marigot"], // MF
  ["#a6192e", "Indian/Antananarivo"], // MG
  ["#0057b8", "Kwajalein Pacific/Kwajalein Pacific/Majuro"], // MH
  ["#dc2626", "Europe/Skopje"], // MK
  ["#f5a623", "Africa/Bamako Africa/Timbuktu"], // ML
  ["#00843d", "Asia/Rangoon Asia/Yangon"], // MM
  ["#a6192e", "Asia/Choibalsan Asia/Hovd Asia/Ulaanbaatar Asia/Ulan_Bator"], // MN
  ["#dc2626", "Asia/Macao Asia/Macau"], // MO
  ["#0057b8", "Pacific/Saipan"], // MP
  ["#0057b8", "America/Martinique"], // MQ
  ["#00843d", "Africa/Nouakchott"], // MR
  ["#0057b8", "America/Montserrat"], // MS
  ["#dc2626", "Europe/Malta"], // MT
  ["#00843d", "Indian/Mauritius"], // MU
  ["#dc2626", "Indian/Maldives"], // MV
  ["#dc2626", "Africa/Blantyre"], // MW
  ["#00843d", "America/Bahia_Banderas America/Cancun America/Chihuahua America/Ciudad_Juarez America/Ensenada America/Hermosillo America/Matamoros America/Mazatlan America/Merida America/Mexico_City America/Monterrey America/Ojinaga America/Santa_Isabel America/Tijuana Mexico/BajaNorte Mexico/BajaSur Mexico/General"], // MX
  ["#023f88", "Asia/Kuala_Lumpur Asia/Kuching"], // MY
  ["#00843d", "Africa/Maputo"], // MZ
  ["#62a6dc", "Africa/Windhoek"], // NA
  ["#dc2626", "Pacific/Noumea"], // NC
  ["#00843d", "Africa/Niamey"], // NE
  ["#0057b8", "Pacific/Norfolk"], // NF
  ["#00843d", "Africa/Lagos"], // NG
  ["#62a6dc", "America/Managua"], // NI
  ["#0057b8", "Europe/Amsterdam"], // NL
  ["#dc2626", "Atlantic/Jan_Mayen Europe/Oslo"], // NO
  ["#a6192e", "Asia/Kathmandu Asia/Katmandu"], // NP
  ["#0057b8", "Pacific/Nauru"], // NR
  ["#00843d", "Pacific/Niue"], // NU
  ["#0057b8", "NZ NZ-CHAT Pacific/Auckland Pacific/Chatham"], // NZ
  ["#a6192e", "Asia/Muscat"], // OM
  ["#0057b8", "America/Panama"], // PA
  ["#dc2626", "America/Lima"], // PE
  ["#0057b8", "Pacific/Gambier Pacific/Marquesas Pacific/Tahiti"], // PF
  ["#a6192e", "Pacific/Bougainville Pacific/Port_Moresby"], // PG
  ["#0057b8", "Asia/Manila"], // PH
  ["#00843d", "Asia/Karachi"], // PK
  ["#dc2626", "Europe/Warsaw Poland"], // PL
  ["#0057b8", "America/Miquelon"], // PM
  ["#0057b8", "Pacific/Pitcairn"], // PN
  ["#a6192e", "America/Puerto_Rico"], // PR
  ["#dc2626", "Asia/Gaza Asia/Hebron"], // PS
  ["#a6192e", "Atlantic/Azores Atlantic/Madeira Europe/Lisbon Portugal"], // PT
  ["#0057b8", "Pacific/Palau"], // PW
  ["#023f88", "America/Asuncion"], // PY
  ["#741535", "Asia/Qatar"], // QA
  ["#0057b8", "Indian/Reunion"], // RE
  ["#f5a623", "Europe/Bucharest"], // RO
  ["#a6192e", "Europe/Belgrade"], // RS
  ["#0057b8", "Asia/Anadyr Asia/Barnaul Asia/Chita Asia/Irkutsk Asia/Kamchatka Asia/Khandyga Asia/Krasnoyarsk Asia/Magadan Asia/Novokuznetsk Asia/Novosibirsk Asia/Omsk Asia/Sakhalin Asia/Srednekolymsk Asia/Tomsk Asia/Ust-Nera Asia/Vladivostok Asia/Yakutsk Asia/Yekaterinburg Europe/Astrakhan Europe/Kaliningrad Europe/Kirov Europe/Moscow Europe/Samara Europe/Saratov Europe/Ulyanovsk Europe/Volgograd W-SU"], // RU
  ["#00843d", "Africa/Kigali"], // RW
  ["#00843d", "Asia/Riyadh"], // SA
  ["#0057b8", "Pacific/Guadalcanal"], // SB
  ["#0057b8", "Indian/Mahe"], // SC
  ["#a6192e", "Africa/Khartoum"], // SD
  ["#f5a623", "Europe/Stockholm"], // SE
  ["#dc2626", "Asia/Singapore Singapore"], // SG
  ["#0057b8", "Atlantic/St_Helena"], // SH
  ["#a6192e", "Europe/Ljubljana"], // SI
  ["#dc2626", "Arctic/Longyearbyen"], // SJ
  ["#0057b8", "Europe/Bratislava"], // SK
  ["#0057b8", "Africa/Freetown"], // SL
  ["#0057b8", "Europe/San_Marino"], // SM
  ["#00843d", "Africa/Dakar"], // SN
  ["#0057b8", "Africa/Mogadishu"], // SO
  ["#00843d", "America/Paramaribo"], // SR
  ["#00843d", "Africa/Juba"], // SS
  ["#00843d", "Africa/Sao_Tome"], // ST
  ["#62a6dc", "America/El_Salvador"], // SV
  ["#0057b8", "America/Lower_Princes"], // SX
  ["#a6192e", "Asia/Damascus"], // SY
  ["#f5a623", "Africa/Mbabane"], // SZ
  ["#0057b8", "America/Grand_Turk"], // TC
  ["#f5a623", "Africa/Ndjamena"], // TD
  ["#0057b8", "Indian/Kerguelen"], // TF
  ["#00843d", "Africa/Lome"], // TG
  ["#023f88", "Asia/Bangkok"], // TH
  ["#a6192e", "Asia/Dushanbe"], // TJ
  ["#00843d", "Pacific/Fakaofo"], // TK
  ["#ce1126", "Asia/Dili"], // TL
  ["#a6192e", "Asia/Ashgabat Asia/Ashkhabad"], // TM
  ["#dc2626", "Africa/Tunis"], // TN
  ["#a6192e", "Pacific/Tongatapu"], // TO
  ["#dc2626", "Asia/Istanbul Europe/Istanbul Turkey"], // TR
  ["#dc2626", "America/Port_of_Spain"], // TT
  ["#0057b8", "Pacific/Funafuti"], // TV
  ["#a6192e", "Asia/Taipei ROC"], // TW
  ["#00843d", "Africa/Dar_es_Salaam"], // TZ
  ["#0057b8", "Europe/Kiev Europe/Kyiv Europe/Simferopol Europe/Uzhgorod Europe/Zaporozhye"], // UA
  ["#a6192e", "Africa/Kampala"], // UG
  ["#0057b8", "Pacific/Midway Pacific/Wake"], // UM
  ["#0057b8", "America/Adak America/Anchorage America/Atka America/Boise America/Chicago America/Denver America/Detroit America/Fort_Wayne America/Indiana/Indianapolis America/Indiana/Knox America/Indiana/Marengo America/Indiana/Petersburg America/Indiana/Tell_City America/Indiana/Vevay America/Indiana/Vincennes America/Indiana/Winamac America/Indianapolis America/Juneau America/Kentucky/Louisville America/Kentucky/Monticello America/Knox_IN America/Los_Angeles America/Louisville America/Menominee America/Metlakatla America/New_York America/Nome America/North_Dakota/Beulah America/North_Dakota/Center America/North_Dakota/New_Salem America/Phoenix America/Shiprock America/Sitka America/Yakutat Navajo Pacific/Honolulu Pacific/Johnston US/Alaska US/Aleutian US/Arizona US/Central US/East-Indiana US/Eastern US/Hawaii US/Indiana-Starke US/Michigan US/Mountain US/Pacific"], // US
  ["#0057b8", "America/Montevideo"], // UY
  ["#dc2626", "Asia/Samarkand Asia/Tashkent"], // UZ
  ["#f5a623", "Europe/Vatican"], // VA
  ["#00843d", "America/St_Vincent"], // VC
  ["#a6192e", "America/Caracas"], // VE
  ["#0057b8", "America/Tortola"], // VG
  ["#0057b8", "America/St_Thomas America/Virgin"], // VI
  ["#dc2626", "Asia/Ho_Chi_Minh Asia/Saigon"], // VN
  ["#00843d", "Pacific/Efate"], // VU
  ["#0057b8", "Pacific/Wallis"], // WF
  ["#dc2626", "Pacific/Apia"], // WS
  ["#dc2626", "Asia/Aden"], // YE
  ["#0057b8", "Indian/Mayotte"], // YT
  ["#00843d", "Africa/Johannesburg"], // ZA
  ["#00843d", "Africa/Lusaka"], // ZM
  ["#dc2626", "Africa/Harare"], // ZW
];
for (const [accent, zones] of accentsByCountry) {
  for (const zone of zones.split(" ")) flagAccents.set(zone.toLowerCase(), accent);
}

export function flagAccent(zone: string): string | undefined {
  return flagAccents.get(zone.toLowerCase());
}
