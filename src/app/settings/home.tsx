import { StyleSheet, Text, View } from 'react-native';

import { BackLink } from '@/components/BackLink';
import { Button } from '@/components/Button';
import { globeWords } from '@/components/countryWords';
import { countryOf, moveHome, useCitySearch } from '@/components/homeCity';
import { ListCard } from '@/components/ListCard';
import { PageTitle } from '@/components/PageTitle';
import { Screen } from '@/components/Screen';
import { SearchField } from '@/components/SearchField';
import { SearchResults } from '@/components/SearchResults';
import { useWayBack } from '@/components/useWayBack';
import { Globe } from '@/globe';
import type { FoundPlace } from '@/search';
import { changeTrips, useTrips } from '@/storage';
import { spacing, text, useColors } from '@/theme';
import { setHome } from '@/trips';

/** Where you live. The globe rests there when you're not on a trip. */
export default function HomeCityScreen() {
  const back = useWayBack('settings');
  const colors = useColors();
  const { profile, countries } = useTrips().data;
  const { home } = profile;
  const { search, words, setWords, isOn, submit, cancel } = useCitySearch();

  function choose(city: FoundPlace) {
    cancel();
    // Undo takes back both.
    const country = countryOf(city);
    const isNew = !countries.some(({ code, list }) => code === country?.code && list === 'visited');
    void changeTrips(
      (data) => moveHome(data, city),
      country && isNew
        ? `Home is ${city.name}, and ${country.name} is on your globe`
        : `Home is ${city.name}`,
    );
  }

  return (
    <Screen left={<BackLink {...back} />}>
      <PageTitle>Home</PageTitle>
      <Text style={[text.body, styles.about, { color: colors.text }]}>
        When you’re not on a trip, the globe rests here. A city is enough, never your address.
      </Text>
      <View style={styles.search}>
        <SearchField
          label={home ? 'Search for another city' : 'Search for your city'}
          value={words}
          onChange={setWords}
          onSubmit={() => submit()}
        />
        {isOn && <Button label="Cancel" onPress={cancel} />}
      </View>

      {isOn && (
        <SearchResults
          title="Where’s home?"
          verb="Choose"
          tip="add the country"
          search={search}
          onChoose={choose}
          onRetry={submit}
        />
      )}
      {/* It stays, out of sight, so it can turn to the city you choose. */}
      <View style={[styles.below, isOn && styles.hidden]}>
        {home && (
          <ListCard title={home.name}>
            <View style={styles.remove}>
              <Button
                label="Remove"
                accessibilityLabel={`Remove ${home.name} as home`}
                onPress={() => void changeTrips((data) => setHome(data, null), 'Home is removed')}
              />
            </View>
          </ListCard>
        )}
        <View style={styles.globe}>
          <Globe
            pins={home ? [{ ...home, id: 'home', name: `Home, ${home.name}`, group: 'home' }] : []}
            countries={countries}
            restOn={home}
            label={globeWords({ home, countries })}
          />
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  about: { marginTop: spacing.s },
  search: { flexDirection: 'row', alignItems: 'center', gap: spacing.m, marginTop: spacing.m },
  below: { gap: spacing.l, marginTop: spacing.m },
  hidden: { display: 'none' },
  remove: { alignItems: 'flex-start', paddingHorizontal: spacing.m },
  globe: { alignItems: 'center' },
});
