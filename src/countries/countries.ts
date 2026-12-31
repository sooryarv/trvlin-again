export type Continent = keyof typeof ROWS;

export type Nation = {
  /** Two capital letters, as saved in the trip format. */
  code: string;
  name: string;
  continent: Continent;
  /** What else people may type to find it. */
  also?: string;
};

type Row = [code: string, name: string, also?: string];

/**
 * The UN's 193 members and its two observers, plus Kosovo and Taiwan. Places that belong to a
 * country are found under it, like Greenland under Denmark.
 */
const ROWS = {
  'Africa': [
    ['DZ', 'Algeria'],
    ['AO', 'Angola'],
    ['BJ', 'Benin'],
    ['BW', 'Botswana'],
    ['BF', 'Burkina Faso'],
    ['BI', 'Burundi'],
    ['CM', 'Cameroon'],
    ['CV', 'Cape Verde', 'cabo verde'],
    ['CF', 'Central African Republic'],
    ['TD', 'Chad'],
    ['KM', 'Comoros'],
    ['CG', 'Congo', 'republic brazzaville'],
    ['DJ', 'Djibouti'],
    ['CD', 'DR Congo', 'democratic republic kinshasa'],
    ['EG', 'Egypt'],
    ['GQ', 'Equatorial Guinea'],
    ['ER', 'Eritrea'],
    ['SZ', 'Eswatini', 'swaziland'],
    ['ET', 'Ethiopia'],
    ['GA', 'Gabon'],
    ['GM', 'Gambia'],
    ['GH', 'Ghana'],
    ['GN', 'Guinea'],
    ['GW', 'Guinea-Bissau'],
    ['CI', 'Ivory Coast', 'cote divoire'],
    ['KE', 'Kenya'],
    ['LS', 'Lesotho'],
    ['LR', 'Liberia'],
    ['LY', 'Libya'],
    ['MG', 'Madagascar'],
    ['MW', 'Malawi'],
    ['ML', 'Mali'],
    ['MR', 'Mauritania'],
    ['MU', 'Mauritius'],
    ['MA', 'Morocco'],
    ['MZ', 'Mozambique'],
    ['NA', 'Namibia'],
    ['NE', 'Niger'],
    ['NG', 'Nigeria'],
    ['RW', 'Rwanda'],
    ['ST', 'São Tomé and Príncipe'],
    ['SN', 'Senegal'],
    ['SC', 'Seychelles'],
    ['SL', 'Sierra Leone'],
    ['SO', 'Somalia'],
    ['ZA', 'South Africa'],
    ['SS', 'South Sudan'],
    ['SD', 'Sudan'],
    ['TZ', 'Tanzania', 'zanzibar'],
    ['TG', 'Togo'],
    ['TN', 'Tunisia'],
    ['UG', 'Uganda'],
    ['ZM', 'Zambia'],
    ['ZW', 'Zimbabwe'],
  ],
  'Asia': [
    ['AF', 'Afghanistan'],
    ['AM', 'Armenia'],
    ['AZ', 'Azerbaijan'],
    ['BH', 'Bahrain'],
    ['BD', 'Bangladesh'],
    ['BT', 'Bhutan'],
    ['BN', 'Brunei'],
    ['KH', 'Cambodia'],
    ['CN', 'China', 'hong kong macau macao'],
    ['GE', 'Georgia'],
    ['IN', 'India'],
    ['ID', 'Indonesia', 'bali'],
    ['IR', 'Iran'],
    ['IQ', 'Iraq'],
    ['IL', 'Israel'],
    ['JP', 'Japan'],
    ['JO', 'Jordan'],
    ['KZ', 'Kazakhstan'],
    ['KW', 'Kuwait'],
    ['KG', 'Kyrgyzstan'],
    ['LA', 'Laos', 'lao'],
    ['LB', 'Lebanon'],
    ['MY', 'Malaysia'],
    ['MV', 'Maldives'],
    ['MN', 'Mongolia'],
    ['MM', 'Myanmar', 'burma'],
    ['NP', 'Nepal'],
    ['KP', 'North Korea', 'korea'],
    ['OM', 'Oman'],
    ['PK', 'Pakistan'],
    ['PS', 'Palestine', 'west bank gaza'],
    ['PH', 'Philippines'],
    ['QA', 'Qatar'],
    ['SA', 'Saudi Arabia'],
    ['SG', 'Singapore'],
    ['KR', 'South Korea', 'korea'],
    ['LK', 'Sri Lanka'],
    ['SY', 'Syria'],
    ['TW', 'Taiwan'],
    ['TJ', 'Tajikistan'],
    ['TH', 'Thailand'],
    ['TL', 'Timor-Leste', 'east timor'],
    ['TR', 'Türkiye', 'turkey'],
    ['TM', 'Turkmenistan'],
    ['AE', 'United Arab Emirates', 'uae emirates dubai abu dhabi'],
    ['UZ', 'Uzbekistan'],
    ['VN', 'Vietnam'],
    ['YE', 'Yemen'],
  ],
  'Europe': [
    ['AL', 'Albania'],
    ['AD', 'Andorra'],
    ['AT', 'Austria'],
    ['BY', 'Belarus'],
    ['BE', 'Belgium'],
    ['BA', 'Bosnia and Herzegovina'],
    ['BG', 'Bulgaria'],
    ['HR', 'Croatia'],
    ['CY', 'Cyprus'],
    ['CZ', 'Czechia', 'czech republic'],
    ['DK', 'Denmark', 'greenland faroe islands'],
    ['EE', 'Estonia'],
    ['FI', 'Finland'],
    ['FR', 'France', 'corsica guiana reunion guadeloupe martinique tahiti polynesia'],
    ['DE', 'Germany'],
    ['GR', 'Greece'],
    ['HU', 'Hungary'],
    ['IS', 'Iceland'],
    ['IE', 'Ireland', 'eire'],
    ['IT', 'Italy'],
    ['XK', 'Kosovo'],
    ['LV', 'Latvia'],
    ['LI', 'Liechtenstein'],
    ['LT', 'Lithuania'],
    ['LU', 'Luxembourg'],
    ['MT', 'Malta'],
    ['MD', 'Moldova'],
    ['MC', 'Monaco'],
    ['ME', 'Montenegro'],
    ['NL', 'Netherlands', 'holland aruba curacao'],
    ['MK', 'North Macedonia', 'macedonia'],
    ['NO', 'Norway'],
    ['PL', 'Poland'],
    ['PT', 'Portugal', 'azores madeira'],
    ['RO', 'Romania'],
    ['RU', 'Russia'],
    ['SM', 'San Marino'],
    ['RS', 'Serbia'],
    ['SK', 'Slovakia'],
    ['SI', 'Slovenia'],
    ['ES', 'Spain', 'canary islands balearic'],
    ['SE', 'Sweden'],
    ['CH', 'Switzerland'],
    ['UA', 'Ukraine'],
    ['GB', 'United Kingdom', 'uk england scotland wales northern ireland great britain'],
    ['VA', 'Vatican City', 'holy see rome'],
  ],
  'North America': [
    ['AG', 'Antigua and Barbuda'],
    ['BS', 'Bahamas'],
    ['BB', 'Barbados'],
    ['BZ', 'Belize'],
    ['CA', 'Canada'],
    ['CR', 'Costa Rica'],
    ['CU', 'Cuba'],
    ['DM', 'Dominica'],
    ['DO', 'Dominican Republic'],
    ['SV', 'El Salvador'],
    ['GD', 'Grenada'],
    ['GT', 'Guatemala'],
    ['HT', 'Haiti'],
    ['HN', 'Honduras'],
    ['JM', 'Jamaica'],
    ['MX', 'Mexico'],
    ['NI', 'Nicaragua'],
    ['PA', 'Panama'],
    ['KN', 'Saint Kitts and Nevis'],
    ['LC', 'Saint Lucia'],
    ['VC', 'Saint Vincent and the Grenadines'],
    ['TT', 'Trinidad and Tobago'],
    ['US', 'United States', 'usa america hawaii alaska puerto rico'],
  ],
  'Oceania': [
    ['AU', 'Australia'],
    ['FJ', 'Fiji'],
    ['KI', 'Kiribati'],
    ['MH', 'Marshall Islands'],
    ['FM', 'Micronesia', 'pohnpei'],
    ['NR', 'Nauru'],
    ['NZ', 'New Zealand'],
    ['PW', 'Palau'],
    ['PG', 'Papua New Guinea'],
    ['WS', 'Samoa'],
    ['SB', 'Solomon Islands'],
    ['TO', 'Tonga'],
    ['TV', 'Tuvalu'],
    ['VU', 'Vanuatu'],
  ],
  'South America': [
    ['AR', 'Argentina'],
    ['BO', 'Bolivia'],
    ['BR', 'Brazil'],
    ['CL', 'Chile'],
    ['CO', 'Colombia'],
    ['EC', 'Ecuador'],
    ['GY', 'Guyana'],
    ['PY', 'Paraguay'],
    ['PE', 'Peru'],
    ['SR', 'Suriname'],
    ['UY', 'Uruguay'],
    ['VE', 'Venezuela'],
  ],
} satisfies Record<string, Row[]>;

export const CONTINENTS = Object.keys(ROWS) as Continent[];

export const COUNTRIES: Nation[] = CONTINENTS.flatMap((continent) =>
  ROWS[continent].map(([code, name, also]: Row) => ({ code, name, continent, also })),
);

/** Lower case and without accents, so "sao tome" finds São Tomé. */
const plain = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

/** Countries with a word that starts like what someone typed. Another name for one counts too. */
export function findCountries(typed: string): Nation[] {
  const words = plain(typed).trim();
  if (!words) return [];
  const isKnownAs = ({ also = '' }: Nation) => also.split(' ').includes(words);
  return (
    COUNTRIES.filter(({ name, also = '' }) => ` ${plain(name)} ${also}`.includes(` ${words}`))
      .sort((a, b) => plain(a.name).localeCompare(plain(b.name)))
      // So "uk" gives the United Kingdom before Ukraine.
      .sort((a, b) => Number(isKnownAs(b)) - Number(isKnownAs(a)))
  );
}
