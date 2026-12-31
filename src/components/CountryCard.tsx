import { useState } from 'react';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { CONTINENTS, COUNTRIES, findCountries } from '@/countries';
import type { Continent, Nation } from '@/countries';
import { paperMarks } from '@/paper';
import { spacing, text, useColors } from '@/theme';

import { ContinentRow } from './CountryRows';

type Props = {
  /** What someone typed to find a country. */
  typed: string;
  /** The codes of the countries that are ticked. */
  chosen: string[];
  /** Whether each continent also says how many countries it has. */
  hasTotals: boolean;
  row: (nation: Nation) => ReactNode;
};

/** Every country, folded into its continent, or only the ones that start with what you typed. */
export function CountryCard({ typed, chosen, hasTotals, row }: Props) {
  const colors = useColors();
  const [open, setOpen] = useState<Continent[]>([]);
  const words = typed.trim();
  const found = findCountries(words);

  return (
    <View
      {...paperMarks.card}
      style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}
    >
      {words ? (
        <>
          <Text
            role="status"
            style={[text.footnote, styles.status, { color: colors.secondaryText }]}
          >
            {found.length === 0 && `No country starts with “${words}”.`}
          </Text>
          {found.map(row)}
        </>
      ) : (
        CONTINENTS.map((name) => {
          const all = COUNTRIES.filter(({ continent }) => continent === name);
          const mine = all.filter(({ code }) => chosen.includes(code));
          const isOpen = open.includes(name);
          return (
            <View key={name}>
              <ContinentRow
                name={name}
                chosen={mine}
                amount={hasTotals ? `${mine.length} of ${all.length}` : `${mine.length}`}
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
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 14, overflow: 'hidden' },
  status: { paddingHorizontal: spacing.m },
});
