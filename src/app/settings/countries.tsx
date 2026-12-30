import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { BackLink } from '@/components/BackLink';
import { Button } from '@/components/Button';
import { ContinentRow, CountryRow, TickLine } from '@/components/CountryRows';
import { countCountries, globeWords } from '@/components/countryWords';
import { monthYear } from '@/components/dateRange';
import { MonthField } from '@/components/MonthField';
import { PageTitle } from '@/components/PageTitle';
import { Screen } from '@/components/Screen';
import { SearchField } from '@/components/SearchField';
import { Segments } from '@/components/Segments';
import { useToday } from '@/components/useToday';
import { useWayBack } from '@/components/useWayBack';
import { CONTINENTS, COUNTRIES, findCountries } from '@/countries';
import type { Continent, Nation } from '@/countries';
import { Globe } from '@/globe';
import { paperMarks } from '@/paper';
import { changeTrips, useTrips } from '@/storage';
import { spacing, text, useColors } from '@/theme';
import { addCountry, removeCountry, setLastVisit } from '@/trips';
import type { CountryList } from '@/trips';

/** For a country that's on both lists. */
const GO_BACK = 'I’d go back';

/** Where you've been and where you'd like to go. The globe colours in each country you tick. */
export default function CountriesScreen() {
  const back = useWayBack();
  const colors = useColors();
  const today = useToday();
  const { profile, countries } = useTrips().data;
  const { home } = profile;
  const [list, setList] = useState<CountryList>('visited');
  const [typed, setTyped] = useState('');
  const [open, setOpen] = useState<Continent[]>([]);
  /** The country that shows when you were there. */
  const [openCountry, setOpenCountry] = useState<string | null>(null);
  /** The last country you ticked. The globe turns to it. */
  const [latest, setLatest] = useState<string | null>(null);

  const { visited, wishlist } = countCountries(countries);
  const find = (code: string, on: CountryList) =>
    countries.find((country) => country.code === code && country.list === on);
  const isOn = (code: string, on: CountryList) => find(code, on) !== undefined;
  const lastVisit = (code: string) => find(code, 'visited')?.lastVisit ?? null;
  const isVisited = list === 'visited';
  const newest = latest ?? (home ? null : countries.at(-1)?.code);

  function toggle({ code, name }: Nation) {
    if (!isOn(code, list)) {
      setLatest(code);
      return void changeTrips((data) => addCountry(data, code, list));
    }
    setOpenCountry(null);
    // Only a month you filled in is more than a tap to put back.
    const news = isVisited && lastVisit(code) ? `${name} is off your list` : null;
    void changeTrips((data) => removeCountry(data, code, list), news);
  }

  /** You've been, and you'd go back. That puts it on the wishlist too. */
  function toggleGoBack(code: string) {
    const change = isOn(code, 'wishlist') ? removeCountry : addCountry;
    void changeTrips((data) => change(data, code, 'wishlist'));
  }

  const row = (nation: Nation) => {
    const { code, name } = nation;
    const [hasBeen, isWished] = [isOn(code, 'visited'), isOn(code, 'wishlist')];
    const goBack = hasBeen && isWished && GO_BACK;
    if (!isVisited || !hasBeen) {
      const note = goBack || (hasBeen ? 'Been there' : isWished && isVisited && 'On your wishlist');
      return (
        <CountryRow
          key={code}
          name={name}
          isOn={isOn(code, list)}
          note={note || undefined}
          onPress={() => toggle(nation)}
        />
      );
    }
    const last = lastVisit(code);
    return (
      <CountryRow
        key={code}
        name={name}
        isOn
        note={[last ? monthYear(last) : 'Add when', goBack].filter(Boolean).join(' · ')}
        isAsking={!last}
        onPress={() => toggle(nation)}
        isOpen={openCountry === code}
        onOpen={() => setOpenCountry(openCountry === code ? null : code)}
      >
        <Text style={[text.footnote, styles.ask, { color: colors.secondaryText }]}>
          When were you last there?
        </Text>
        <MonthField
          value={last}
          today={today}
          onChange={(next) => void changeTrips((data) => setLastVisit(data, code, next))}
        />
        <TickLine label={GO_BACK} isOn={isWished} onPress={() => toggleGoBack(code)} />
      </CountryRow>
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
            <Text
              role="status"
              style={[text.footnote, styles.status, { color: colors.secondaryText }]}
            >
              {found.length === 0 && `No country starts with “${typed.trim()}”.`}
            </Text>
            {found.map(row)}
          </>
        ) : (
          CONTINENTS.map((name) => {
            const all = COUNTRIES.filter(({ continent }) => continent === name);
            const chosen = all.filter(({ code }) => isOn(code, list));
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
  ask: { marginBottom: spacing.xs },
});
