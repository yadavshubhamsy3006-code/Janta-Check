export interface BengaluruLocality {
  name: string;
  zone: 'Central' | 'East' | 'South' | 'North' | 'West' | 'South-East' | 'North-East';
  lat: number;
  lng: number;
  pincode?: string;
  aliases?: string[];
}

/**
 * Greater Bengaluru / BBMP metropolitan bounding box (including outskirts & airport corridor).
 */
export const BENGALURU_BOUNDS = {
  minLat: 12.68,
  maxLat: 13.30,
  minLng: 77.30,
  maxLng: 77.90,
  centerLat: 12.9716,
  centerLng: 77.5946,
};

export const BENGALURU_LOCALITIES: BengaluruLocality[] = [
  // Central Bengaluru
  { name: 'MG Road', zone: 'Central', lat: 12.9756, lng: 77.6066, pincode: '560001', aliases: ['mahatma gandhi road', 'mg road metro', 'church street'] },
  { name: 'Brigade Road', zone: 'Central', lat: 12.9719, lng: 77.6070, pincode: '560001', aliases: ['brigade'] },
  { name: 'Shivajinagar', zone: 'Central', lat: 12.9857, lng: 77.6057, pincode: '560051', aliases: ['shivaji nagar', 'russell market'] },
  { name: 'Majestic (Kempegowda)', zone: 'Central', lat: 12.9778, lng: 77.5713, pincode: '560009', aliases: ['majestic', 'gandhinagar', 'ksr bengaluru', 'city railway station'] },
  { name: 'Vidhana Soudha / Cubbon Park', zone: 'Central', lat: 12.9796, lng: 77.5907, pincode: '560001', aliases: ['cubbon park', 'vidhana soudha', 'ambedkar veedhi'] },
  { name: 'Richmond Town', zone: 'Central', lat: 12.9667, lng: 77.6010, pincode: '560025', aliases: ['richmond road', 'langford town'] },
  { name: 'Shanthinagar', zone: 'Central', lat: 12.9570, lng: 77.5975, pincode: '560027', aliases: ['shanti nagar', 'double road'] },
  { name: 'Wilson Garden', zone: 'Central', lat: 12.9482, lng: 77.5960, pincode: '560027', aliases: ['lalbagh road'] },
  { name: 'Residency Road', zone: 'Central', lat: 12.9689, lng: 77.6012, pincode: '560025', aliases: ['residency cross road', 'ashok nagar'] },
  { name: 'Cunningham Road', zone: 'Central', lat: 12.9877, lng: 77.5936, pincode: '560052', aliases: ['vasanth nagar', 'miller road'] },
  { name: 'Ulsoor (Halasuru)', zone: 'Central', lat: 12.9817, lng: 77.6285, pincode: '560008', aliases: ['ulsoor', 'halasuru', 'ulsoor lake'] },
  { name: 'Frazer Town (Pulikeshi Nagar)', zone: 'Central', lat: 12.9977, lng: 77.6139, pincode: '560005', aliases: ['frazer town', 'coles park', 'pulikeshi nagar'] },
  { name: 'Benson Town', zone: 'Central', lat: 12.9963, lng: 77.6018, pincode: '560046', aliases: ['jayamahal'] },
  { name: 'Seshadripuram', zone: 'Central', lat: 12.9896, lng: 77.5754, pincode: '560020', aliases: ['kumara park'] },
  { name: 'Chamrajpet', zone: 'Central', lat: 12.9569, lng: 77.5644, pincode: '560018', aliases: ['chamarajpet', 'kr market', 'kalasipalya'] },
  { name: 'Sadashivanagar', zone: 'Central', lat: 13.0068, lng: 77.5813, pincode: '560080', aliases: ['sankey tank', 'mekhri circle'] },
  { name: 'Cooke Town', zone: 'Central', lat: 13.0029, lng: 77.6266, pincode: '560005', aliases: ['richard town', 'cox town'] },
  { name: 'Austin Town', zone: 'Central', lat: 12.9612, lng: 77.6194, pincode: '560047', aliases: ['neelasandra', 'vivek nagar'] },

  // East Bengaluru
  { name: 'Indiranagar', zone: 'East', lat: 12.9784, lng: 77.6408, pincode: '560038', aliases: ['100 feet road', '12th main', 'cmh road', 'indira nagar'] },
  { name: 'Domlur', zone: 'East', lat: 12.9609, lng: 77.6387, pincode: '560071', aliases: ['egl', 'inner ring road'] },
  { name: 'Old Airport Road (HAL)', zone: 'East', lat: 12.9592, lng: 77.6562, pincode: '560017', aliases: ['hal', 'murugeshpalya', 'kodihalli'] },
  { name: 'CV Raman Nagar', zone: 'East', lat: 12.9854, lng: 77.6631, pincode: '560093', aliases: ['drdo', 'kaggadasapura'] },
  { name: 'Baiyappanahalli', zone: 'East', lat: 12.9906, lng: 77.6524, pincode: '560038', aliases: ['swami vivekananda road', 'benniganahalli'] },
  { name: 'KR Puram (Krishnarajapuram)', zone: 'East', lat: 13.0080, lng: 77.6959, pincode: '560036', aliases: ['kr puram', 'tin factory', 'ramamurthy nagar'] },
  { name: 'Mahadevapura', zone: 'East', lat: 12.9912, lng: 77.6874, pincode: '560048', aliases: ['garudacharpalya', 'singayyanapalya'] },
  { name: 'Whitefield', zone: 'East', lat: 12.9698, lng: 77.7500, pincode: '560066', aliases: ['itpl', 'hope farm', 'whitefield tech hub', 'ecospace'] },
  { name: 'Hoodi', zone: 'East', lat: 12.9918, lng: 77.7163, pincode: '560048', aliases: ['graphite india', 'seetharampalya'] },
  { name: 'Brookefield', zone: 'East', lat: 12.9655, lng: 77.7179, pincode: '560037', aliases: ['aecs layout', 'kundalahalli'] },
  { name: 'Kadugodi', zone: 'East', lat: 12.9985, lng: 77.7604, pincode: '560067', aliases: ['belathur', 'kannamangala'] },
  { name: 'Marathahalli', zone: 'East', lat: 12.9591, lng: 77.6974, pincode: '560037', aliases: ['marathalli', 'munnekolala', 'spice garden'] },
  { name: 'Varthur', zone: 'East', lat: 12.9396, lng: 77.7418, pincode: '560087', aliases: ['gunjur', 'balagere', 'varthur lake'] },
  { name: 'Panathur', zone: 'East', lat: 12.9355, lng: 77.7056, pincode: '560103', aliases: ['kadubeesanahalli', 'devarabeesanahalli'] },
  { name: 'Bellandur', zone: 'East', lat: 12.9260, lng: 77.6762, pincode: '560103', aliases: ['bellandur lake', 'ibblur', 'orr bellandur', 'ecoworld'] },

  // South-East Bengaluru
  { name: 'Koramangala', zone: 'South-East', lat: 12.9352, lng: 77.6245, pincode: '560034', aliases: ['koramangala 4th block', '80 feet road', 'sony world', 'ejipura', 'st johns'] },
  { name: 'Ejipura', zone: 'South-East', lat: 12.9428, lng: 77.6285, pincode: '560047', aliases: ['ejipura signal'] },
  { name: 'HSR Layout', zone: 'South-East', lat: 12.9116, lng: 77.6389, pincode: '560102', aliases: ['hsr', 'agara', '27th main hsr'] },
  { name: 'Silk Board Junction', zone: 'South-East', lat: 12.9177, lng: 77.6238, pincode: '560068', aliases: ['silk board', 'roopena agrahara', 'madiwala'] },
  { name: 'Madiwala', zone: 'South-East', lat: 12.9226, lng: 77.6174, pincode: '560068', aliases: ['tavarekere', 'sg palya'] },
  { name: 'BTM Layout', zone: 'South-East', lat: 12.9166, lng: 77.6101, pincode: '560076', aliases: ['btm', 'btm 1st stage', 'btm 2nd stage', 'udupi garden'] },
  { name: 'Bommanahalli', zone: 'South-East', lat: 12.9006, lng: 77.6241, pincode: '560068', aliases: ['hongasandra', 'garvebhavipalya', 'kudlu gate'] },
  { name: 'Begur', zone: 'South-East', lat: 12.8794, lng: 77.6267, pincode: '560068', aliases: ['akshayanagar', 'begur road'] },
  { name: 'Sarjapur Road', zone: 'South-East', lat: 12.9081, lng: 77.6852, pincode: '560035', aliases: ['kaikondrahalli', 'kasavanahalli', 'haralur', 'carmelaram'] },
  { name: 'Electronic City', zone: 'South-East', lat: 12.8452, lng: 77.6602, pincode: '560100', aliases: ['e-city', 'ecity', 'electronic city phase 1', 'phase 2', 'neeladri road', 'hosur road'] },
  { name: 'Hosur Road / Kudlu', zone: 'South-East', lat: 12.8895, lng: 77.6512, pincode: '560068', aliases: ['kudlu', 'singasandra', 'harlur'] },
  { name: 'Chandapura / Attibele', zone: 'South-East', lat: 12.8012, lng: 77.7058, pincode: '560099', aliases: ['chandapura', 'attibele', 'bommasandra'] },

  // South Bengaluru
  { name: 'Jayanagar', zone: 'South', lat: 12.9279, lng: 77.5831, pincode: '560011', aliases: ['jayanagar 4th block', 'south end circle', 'ashoka pillar'] },
  { name: 'JP Nagar', zone: 'South', lat: 12.9063, lng: 77.5857, pincode: '560078', aliases: ['jaya prakash nagar', 'puttenahalli', 'konanakunte'] },
  { name: 'Basavanagudi', zone: 'South', lat: 12.9406, lng: 77.5738, pincode: '560004', aliases: ['gandhi bazaar', 'bull temple', 'nr colony', 'hanumanthanagar'] },
  { name: 'Banashankari', zone: 'South', lat: 12.9255, lng: 77.5468, pincode: '560070', aliases: ['bsk', 'kathriguppe', 'hosakerehalli'] },
  { name: 'Bannerghatta Road', zone: 'South', lat: 12.8878, lng: 77.5974, pincode: '560076', aliases: ['hulimavu', 'areekere', 'arekere', 'bilekahalli', 'gottigere', 'jp nagar 7th phase'] },
  { name: 'Kumaraswamy Layout', zone: 'South', lat: 12.9044, lng: 77.5625, pincode: '560078', aliases: ['ks layout', 'isro layout'] },
  { name: 'Padmanabhanagar', zone: 'South', lat: 12.9182, lng: 77.5571, pincode: '560070', aliases: ['uttarahalli', 'chikkalasandra'] },
  { name: 'Uttarhalli', zone: 'South', lat: 12.9070, lng: 77.5453, pincode: '560061', aliases: ['uttarahalli', 'subramanyapura'] },
  { name: 'Kanakapura Road / Anjanapura', zone: 'South', lat: 12.8744, lng: 77.5582, pincode: '560062', aliases: ['kanakapura road', 'yelachenahalli', 'thalaghattapura', 'anjanapura'] },
  { name: 'Girinagar', zone: 'South', lat: 12.9396, lng: 77.5459, pincode: '560085', aliases: ['srinagar', 'avalhalli'] },
  { name: 'VV Puram / Lalbagh', zone: 'South', lat: 12.9507, lng: 77.5754, pincode: '560004', aliases: ['lalbagh', 'mavalli', 'vv puram'] },

  // North & North-East Bengaluru
  { name: 'Hebbal', zone: 'North', lat: 13.0358, lng: 77.5970, pincode: '560024', aliases: ['hebbal flyover', 'manyata', 'nagavara', 'esteen mall'] },
  { name: 'RT Nagar', zone: 'North', lat: 13.0213, lng: 77.5970, pincode: '560032', aliases: ['r t nagar', 'ganganagar', 'matadahalli'] },
  { name: 'Sanjaynagar', zone: 'North', lat: 13.0345, lng: 77.5761, pincode: '560094', aliases: ['rmv 2nd stage', 'dollars colony'] },
  { name: 'Mathikere', zone: 'North', lat: 13.0329, lng: 77.5589, pincode: '560054', aliases: ['msrit', 'bel road', 'new bel road'] },
  { name: 'Yeshwanthpur', zone: 'North', lat: 13.0238, lng: 77.5529, pincode: '560022', aliases: ['yeshwantpur', 'goraguntepalya'] },
  { name: 'Vidyaranyapura', zone: 'North', lat: 13.0764, lng: 77.5594, pincode: '560097', aliases: ['ms palya', 'tindlu'] },
  { name: 'Sahakara Nagar', zone: 'North', lat: 13.0623, lng: 77.5871, pincode: '560092', aliases: ['kodigehalli', 'byatarayanapura'] },
  { name: 'Yelahanka', zone: 'North', lat: 13.1007, lng: 77.5963, pincode: '560064', aliases: ['yelahanka new town', 'allalasandra', 'kogilu'] },
  { name: 'Jakkur', zone: 'North', lat: 13.0785, lng: 77.6069, pincode: '560064', aliases: ['jakkur lake', 'amruthahalli'] },
  { name: 'Thanisandra', zone: 'North-East', lat: 13.0596, lng: 77.6305, pincode: '560077', aliases: ['manyata tech park', 'saraipalya', 'hegde nagar'] },
  { name: 'Nagawara', zone: 'North-East', lat: 13.0423, lng: 77.6194, pincode: '560045', aliases: ['hbr layout', 'arabic college'] },
  { name: 'Hennur', zone: 'North-East', lat: 13.0359, lng: 77.6431, pincode: '560043', aliases: ['hennur road', 'kothanur', 'geddalahalli'] },
  { name: 'Kalyan Nagar', zone: 'North-East', lat: 13.0280, lng: 77.6400, pincode: '560043', aliases: ['hrbr layout', 'kammanahalli'] },
  { name: 'Kammanahalli', zone: 'North-East', lat: 13.0159, lng: 77.6380, pincode: '560084', aliases: ['lingarajapuram', 'kacharakanahalli'] },
  { name: 'Banaswadi', zone: 'North-East', lat: 13.0145, lng: 77.6518, pincode: '560043', aliases: ['omv layout', 'horamavu', 'kalyan nagar'] },
  { name: 'Horamavu', zone: 'North-East', lat: 13.0315, lng: 77.6615, pincode: '560043', aliases: ['horamavu agara', 'banaswadi'] },
  { name: 'Devanahalli / KIA Airport', zone: 'North', lat: 13.1986, lng: 77.7066, pincode: '562110', aliases: ['devanahalli', 'airport', 'kempegowda international airport', 'bagalur'] },
  { name: 'Jalahalli', zone: 'North', lat: 13.0454, lng: 77.5471, pincode: '560013', aliases: ['jalahalli cross', 'bagalagunte'] },
  { name: 'Peenya', zone: 'West', lat: 13.0285, lng: 77.5197, pincode: '560058', aliases: ['peenya industrial area', 'dasarahalli', 'hesaraghatta road'] },

  // West Bengaluru
  { name: 'Malleswaram', zone: 'West', lat: 13.0031, lng: 77.5643, pincode: '560003', aliases: ['malleshwaram', 'margosa road', 'sampige road', '8th cross'] },
  { name: 'Rajajinagar', zone: 'West', lat: 12.9982, lng: 77.5530, pincode: '560010', aliases: ['orion mall', 'mahalakshmi layout', 'navrang'] },
  { name: 'Basaveshwaranagar', zone: 'West', lat: 12.9927, lng: 77.5390, pincode: '560079', aliases: ['kamala nagar', 'woc road', 'chord road'] },
  { name: 'Vijayanagar', zone: 'West', lat: 12.9719, lng: 77.5305, pincode: '560040', aliases: ['attiguppe', 'chandra layout', 'rpc layout'] },
  { name: 'Nagarbhavi', zone: 'West', lat: 12.9615, lng: 77.5112, pincode: '560072', aliases: ['papareddypalya', 'kengeri ring road'] },
  { name: 'Magadi Road', zone: 'West', lat: 12.9752, lng: 77.5484, pincode: '560023', aliases: ['hosahalli', 'tolgate', 'agrahara dasarahalli'] },
  { name: 'Nandini Layout', zone: 'West', lat: 13.0124, lng: 77.5345, pincode: '560096', aliases: ['laggere', 'kurubarahalli'] },
  { name: 'Nayandahalli', zone: 'West', lat: 12.9436, lng: 77.5236, pincode: '560039', aliases: ['mysore road', 'deepanjali nagar'] },
  { name: 'RR Nagar (Rajarajeshwari Nagar)', zone: 'West', lat: 12.9271, lng: 77.5179, pincode: '560098', aliases: ['rr nagar', 'rajarajeshwari nagar', 'ideal homes'] },
  { name: 'Kengeri', zone: 'West', lat: 12.9081, lng: 77.4846, pincode: '560060', aliases: ['kengeri satellite town', 'kumbalgodu', 'mysore road'] },
];

export function isWithinBengaluru(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= BENGALURU_BOUNDS.minLat &&
    lat <= BENGALURU_BOUNDS.maxLat &&
    lng >= BENGALURU_BOUNDS.minLng &&
    lng <= BENGALURU_BOUNDS.maxLng
  );
}

function quickDistanceMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function findNearestBengaluruLocality(
  lat: number,
  lng: number
): { locality: BengaluruLocality; distanceMeters: number } {
  let best = BENGALURU_LOCALITIES[0];
  let bestDist = Number.POSITIVE_INFINITY;
  for (const item of BENGALURU_LOCALITIES) {
    const d = quickDistanceMeters(lat, lng, item.lat, item.lng);
    if (d < bestDist) {
      bestDist = d;
      best = item;
    }
  }
  return { locality: best, distanceMeters: Math.round(bestDist) };
}

export function searchBengaluruLocalities(query: string, limit = 8): Array<{
  lat: number;
  lng: number;
  display_name: string;
  locality: string;
  zone: string;
  source: 'local_bengaluru';
}> {
  const q = query.trim().toLowerCase();
  if (!q) {
    return BENGALURU_LOCALITIES.slice(0, limit).map((l) => ({
      lat: l.lat,
      lng: l.lng,
      display_name: `${l.name}, ${l.zone} Bengaluru${l.pincode ? ` (${l.pincode})` : ''}`,
      locality: l.name,
      zone: l.zone,
      source: 'local_bengaluru' as const,
    }));
  }

  const scored: Array<{ score: number; loc: BengaluruLocality }> = [];
  for (const loc of BENGALURU_LOCALITIES) {
    const nameL = loc.name.toLowerCase();
    const zoneL = loc.zone.toLowerCase();
    const pinL = loc.pincode || '';
    const aliases = loc.aliases || [];

    let score = 0;
    if (nameL === q || pinL === q) score = 100;
    else if (nameL.startsWith(q)) score = 90;
    else if (aliases.some((a) => a === q)) score = 85;
    else if (aliases.some((a) => a.startsWith(q))) score = 75;
    else if (nameL.includes(q)) score = 70;
    else if (aliases.some((a) => a.includes(q))) score = 60;
    else if (zoneL.includes(q)) score = 35;
    else if (pinL && pinL.startsWith(q)) score = 50;

    if (score > 0) scored.push({ score, loc });
  }

  return scored
    .sort((a, b) => b.score - a.score || a.loc.name.localeCompare(b.loc.name))
    .slice(0, limit)
    .map(({ loc }) => ({
      lat: loc.lat,
      lng: loc.lng,
      display_name: `${loc.name}, ${loc.zone} Bengaluru${loc.pincode ? ` (${loc.pincode})` : ''}`,
      locality: loc.name,
      zone: loc.zone,
      source: 'local_bengaluru' as const,
    }));
}

/**
 * Lightweight dependency-free JPEG EXIF GPS extractor.
 * Returns decimal WGS84 coordinates if a user uploads a phone photo containing GPS metadata.
 */
export async function extractExifGps(file: File): Promise<{ lat: number; lng: number } | null> {
  try {
    if (!file.type.includes('jpeg') && !file.type.includes('jpg')) return null;
    const buffer = await file.slice(0, 128 * 1024).arrayBuffer();
    const view = new DataView(buffer);
    if (view.byteLength < 12 || view.getUint16(0, false) !== 0xffd8) return null;

    let offset = 2;
    while (offset + 4 < view.byteLength) {
      const marker = view.getUint16(offset, false);
      offset += 2;
      if (marker === 0xffe1) {
        const length = view.getUint16(offset, false);
        const exifHeaderOffset = offset + 2;
        if (exifHeaderOffset + 14 > view.byteLength) return null;
        const isExif =
          view.getUint32(exifHeaderOffset, false) === 0x45786966 &&
          view.getUint16(exifHeaderOffset + 4, false) === 0x0000;
        if (!isExif) return null;

        const tiffStart = exifHeaderOffset + 6;
        const endianMark = view.getUint16(tiffStart, false);
        const little = endianMark === 0x4949;
        const firstIfdOffset = view.getUint32(tiffStart + 4, little);
        const ifdStart = tiffStart + firstIfdOffset;
        if (ifdStart + 2 > view.byteLength) return null;

        const entries = view.getUint16(ifdStart, little);
        let gpsIfdOffset = 0;
        for (let i = 0; i < entries; i++) {
          const entryPos = ifdStart + 2 + i * 12;
          if (entryPos + 12 > view.byteLength) break;
          if (view.getUint16(entryPos, little) === 0x8825) {
            gpsIfdOffset = view.getUint32(entryPos + 8, little);
            break;
          }
        }
        if (!gpsIfdOffset) return null;

        const gpsStart = tiffStart + gpsIfdOffset;
        if (gpsStart + 2 > view.byteLength) return null;
        const gpsEntries = view.getUint16(gpsStart, little);

        let latRef = 'N';
        let lngRef = 'E';
        let latVals: number[] | null = null;
        let lngVals: number[] | null = null;

        const readRationals = (valOffset: number): number[] | null => {
          const abs = tiffStart + valOffset;
          if (abs + 24 > view.byteLength) return null;
          const out: number[] = [];
          for (let j = 0; j < 3; j++) {
            const num = view.getUint32(abs + j * 8, little);
            const den = view.getUint32(abs + j * 8 + 4, little);
            if (!den) return null;
            out.push(num / den);
          }
          return out;
        };

        for (let i = 0; i < gpsEntries; i++) {
          const pos = gpsStart + 2 + i * 12;
          if (pos + 12 > view.byteLength) break;
          const tag = view.getUint16(pos, little);
          if (tag === 1) {
            latRef = String.fromCharCode(view.getUint8(pos + 8));
          } else if (tag === 2) {
            latVals = readRationals(view.getUint32(pos + 8, little));
          } else if (tag === 3) {
            lngRef = String.fromCharCode(view.getUint8(pos + 8));
          } else if (tag === 4) {
            lngVals = readRationals(view.getUint32(pos + 8, little));
          }
        }

        if (!latVals || !lngVals) return null;
        let lat = latVals[0] + latVals[1] / 60 + latVals[2] / 3600;
        let lng = lngVals[0] + lngVals[1] / 60 + lngVals[2] / 3600;
        if (latRef === 'S') lat = -lat;
        if (lngRef === 'W') lng = -lng;
        if (!Number.isFinite(lat) || !Number.isFinite(lng) || (lat === 0 && lng === 0)) return null;
        return {
          lat: Math.round(lat * 1_000_000) / 1_000_000,
          lng: Math.round(lng * 1_000_000) / 1_000_000,
        };
      }
      if ((marker & 0xff00) !== 0xff00) break;
      const segLen = view.getUint16(offset, false);
      offset += segLen;
    }
    return null;
  } catch {
    return null;
  }
}
