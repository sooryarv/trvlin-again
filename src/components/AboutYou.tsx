import { useTrips } from '@/storage';

import { PageRow } from './CardRow';
import { countCountries } from './countryWords';
import { ListCard } from './ListCard';

/** Where you live and where you've been. Each has its own page. */
export function AboutYou() {
  const { profile, countries } = useTrips().data;
  const { visited, wishlist } = countCountries(countries);
  const lists = [visited > 0 && `${visited} visited`, wishlist > 0 && `${wishlist} to see`];

  return (
    <ListCard title="You">
      <PageRow isFirst label="Home" value={profile.home?.name ?? 'Not set'} to="/settings/home" />
      <PageRow
        label="Countries"
        value={lists.filter(Boolean).join(', ') || 'None yet'}
        to="/settings/countries"
      />
    </ListCard>
  );
}
