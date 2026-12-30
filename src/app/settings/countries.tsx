import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { BackLink } from '@/components/BackLink';
import { Button } from '@/components/Button';
import { ContinentRow, CountryRow } from '@/components/CountryRows';
import { countCountries, globeWords } from '@/components/countryWords';
import { PageTitle } from '@/components/PageTitle';
import { Screen } from '@/components/Screen';
import { SearchField } from '@/components/SearchField';
import { Segments } from '@/components/Segments';
import { useWayBack } from '@/components/useWayBack';
import { CONTINENTS, COUNTRIES, findCountries } from '@/countries';
import type { Continent, Nation } from '@/countries';
import { Globe } from '@/globe';
import { paperMarks } from '@/paper';
import { changeTrips, useTrips } from '@/storage';
import { spacing, text, useColors } from '@/theme';
import { setCountry } from '@/trips';
import type { CountryList } from '@/trips';

/** Where you've been and where you'd like to go. The globe colours in each country you tick. */
export default function CountriesScreen() {
  const back = useWayBack();
  const colors = useColors();
  const { profile, countries } = useTrips().data;
  const { home } = profile;
  const [list, setList] = useState<CountryList>('visited');
  const [typed, setTyped] = useState('');
  const [open, setOpen] = useState<Continent[]>([]);
  /** The last country you ticked. The globe turns to it. */
  const [latest, setLatest] = useState<string | null>(null);

  const { visited, wishlist } = countCountries(countries);
  const listOf = (code: string) => countries.find((country) => country.code === code)?.list;
  const isVisited = list === 'visited';
  const newest = latest ?? (home ? null : countries.at(-1)?.code);

  function toggle({ code, name }: Nation) {
    const before = listOf(code);
    if (before === list) return void changeTrips((data) => setCountry(data, code, null));
    setLatest(code);
    // Been there now, so it's no longer a wish. That's worth saying, and undoing.
    const news = before === 'wishlist' ? `${name} is no longer on your wishlist` : null;
    void changeTrips((data) => setCountry(data, code, list), news);
  }

  const row = (nation: Nation) => {
    const on = listOf(nation.code);
    const note = on && on !== list ? (isVisited ? 'On your wishlist' : 'Been there') : undefined;
    return (
      <CountryRow
        key={nation.code}
        name={nation.name}
        isOn={on === list}
        note={note}
        // Somewhere you've been can't go back to being a wish by accident.
        onPress={!isVisited && on === 'visited' ? undefined : () => toggle(nation)}
      />
    );
  };

  const found = findCountries(typed);

  return (
    <Screen left={<BackLink {...back} />}>
      <PageTitle>Countries</PageTitle>
      <View style={styles.globe}>
        <Globe
          pins={home ? [{ ...home, id: 'home', name: `Home, ${home.name}`, group: 'home' }] : []}
          countries={countries}
          restOn={newest ? { country: newest } : home}
          label={globeWords({ home, countries })}
        />
      </View>
      <Segments
        title="Which list"
        options={[
          { value: 'visited', label: `Been there ${visited || ''}`.trim() },
          { value: 'wishlist', label: `Wishlist ${wishlist || ''}`.trim() },
        ]}
        value={list}
        onPick={setList}
      />
      <View style={styles.search}>
        <SearchField label="Find a country" value={typed} onChange={setTyped} selectTextOnFocus />
        {typed !== '' && <Button label="Clear" onPress={() => setTyped('')} />}
      </View>
      <View
        {...paperMarks.card}
        style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}
      >
        {typed.trim() ? (
          <>
            <Text role="status" style={[text.footnote, styles.status, { color: colors.secondaryText }]}>
              {found.length === 0 && `No country starts with “${typed.trim()}”.`}
            </Text>
            {found.map(row)}
          </>
        ) : (
          CONTINENTS.map((name) => {
            const all = COUNTRIES.filter(({ continent }) => continent === name);
            const chosen = all.filter(({ code }) => listOf(code) === list);
            const isOpen = open.includes(name);
            return (
              <View key={name}>
                <ContinentRow
                  name={name}
                  chosen={chosen}
                  amount={isVisited ? `${chosen.length} of ${all.length}` : `${chosen.length}`}
                  isOpen={isOpen}
                  onPress={() =>
                    setOpen(isOpen ? open.filter((other) => other !== name) : [...open, name])
                  }
                />
                {isOpen && all.map(row)}
              </View>
            );
          })
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  globe: { alignItems: 'center', marginVertical: spacing.m },
  search: { flexDirection: 'row', alignItems: 'center', gap: spacing.m, marginVertical: spacing.m },
  card: { borderWidth: 1, borderRadius: 14, overflow: 'hidden' },
  status: { paddingHorizontal: spacing.m },
});
