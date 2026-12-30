import { CardRow } from './CardRow';
import { ListCard } from './ListCard';

/** Who the maps, the search and the globe's coastlines are from. All of it is free to use. */
export function Credits() {
  return (
    <ListCard title="Thanks to">
      <CardRow
        isFirst
        label="OpenStreetMap"
        detail="Map data and place search"
        href="https://www.openstreetmap.org/copyright"
      />
      <CardRow
        label="OpenMapTiles"
        detail="How the map is put together"
        href="https://openmaptiles.org"
      />
      <CardRow
        label="OpenFreeMap"
        detail="Sends the map to your phone"
        href="https://openfreemap.org"
      />
      <CardRow
        label="Natural Earth"
        detail="Coastlines and borders on the globe"
        href="https://www.naturalearthdata.com"
      />
    </ListCard>
  );
}
