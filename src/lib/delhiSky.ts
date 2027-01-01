export type Sky = 'sunrise' | 'morning' | 'day' | 'afternoon' | 'sunset' | 'night';

// Shared by the prerendered head and the live clock.
export function skyPreview(search: string, development = false) {
  const mode = new URLSearchParams(search).get('sky');
  return mode === 'cycle' || development ? mode ?? undefined : undefined;
}

// The static build runs the same self-contained calculation in <head> to
// choose the first background before the stylesheets and React render.
export function updateDelhiSky(timestamp: number, preview?: string) {
  const { acos, asin, atan2, cos, sin, PI } = Math;
  const rad = PI / 180;
  const latitude = 28.614 * rad;
  const longitude = 77.209;
  const offset = 330; // IST minutes east of UTC
  const epoch = Date.UTC(2000, 0, 1, 12);
  const msDay = 86400000;
  const midnight = Math.floor((timestamp + offset * 60000) / msDay) * msDay - offset * 60000;
  const clamp = (x: number) => Math.min(1, Math.max(0, x));

  // Geocentric ecliptic longitude, US Naval Observatory approximation.
  // https://aa.usno.navy.mil/faq/sun_approx
  function solar(d: number) {
    const anomaly = (357.529 + .98560028 * d) * rad;
    const mean = (280.459 + .98564736 * d) * rad;
    return mean + rad * (1.915 * sin(anomaly) + .020 * sin(2 * anomaly));
  }

  // Project a celestial body's local hour angle and altitude into the
  // panorama. Due south is the centre. The true daily culmination maps
  // to the available headroom, independent of screen size and season.
  function position(d: number, lon: number, horizon: number) {
    const tilt = (23.4393 - .000000356 * d) * rad;
    const x = cos(lon);
    const y = sin(lon) * cos(tilt);
    const dec = asin(sin(lon) * sin(tilt));
    const sidereal = (280.46061837 + 360.98564736629 * d + longitude) * rad;
    const angle = sidereal - atan2(y, x);
    const hour = atan2(sin(angle), cos(angle));
    const a = sin(latitude) * sin(dec);
    const b = cos(latitude) * cos(dec);
    const crossing = acos((sin(horizon) - a) / b);
    const altitude = asin(a + b * cos(hour));
    // Map the actual rise, transit and set hour angles to a half ellipse.
    const angleOnScreen = (clamp(.5 + .5 * hour / crossing) - .5) * PI;
    const height = Math.max(0, cos(angleOnScreen));
    return { hour, crossing, altitude, height, x: sin(angleOnScreen) };
  }

  // Refraction and the Sun's radius put first light at -0.833 degrees.
  const noonDay = (midnight + msDay / 2 - epoch) / msDay;
  const midday = position(noonDay, solar(noonDay), -.833 * rad);
  const noon = 720 - midday.hour / rad * 4;
  const rise = noon - midday.crossing / rad * 4;
  const set = noon + midday.crossing / rad * 4;
  const sample: Record<Sky, number> = {
    sunrise: rise + 12, morning: rise + (set - rise) * .2, day: noon,
    afternoon: set - (set - rise) * .2, sunset: set - 14, night: 21 * 60,
  };
  const minute = preview === 'cycle' || preview === 'moon-cycle' ? rise - 65 + (performance.now() / 50) % 1440
    : preview && Object.hasOwnProperty.call(sample, preview) ? sample[preview as Sky] : (timestamp - midnight) / 60000;
  const time = midnight + minute * 60000;
  const d = (time - epoch) / msDay;
  const sun = solar(d);
  const daylight = position(d, sun, -.833 * rad);

  // A daily full moon is always opposite the Sun. The inverted horizon
  // hands off at Delhi sunset and sunrise, including across midnight.
  const moon = position(d, sun + PI, .833 * rad);

  // Twilight depends on the Sun's elevation, including below the skyline.
  const altitude = daylight.altitude / rad;
  const fade = (lo: number, hi: number, value = altitude) => {
    const t = clamp((value - lo) / (hi - lo));
    return t * t * (3 - 2 * t);
  };
  const darkness = 1 - fade(-10, -1);
  const brightness = fade(5, 18);
  const twilight: Sky = daylight.hour < 0 ? 'sunrise' : 'sunset';
  const shoulder = daylight.hour < 0 ? 'morning' : 'afternoon';
  // Use the fraction of the solar arc so the midday scene also appears in winter.
  const middayLight = fade(.58, .86, daylight.height);
  let from: Sky = twilight;
  let to: Sky | '' = '';
  let mix = 0;
  if (darkness === 1) {
    from = 'night';
  } else if (darkness > 0) {
    to = 'night';
    mix = darkness;
  } else if (brightness < 1) {
    if (brightness > 0) to = shoulder;
    mix = brightness;
  } else if (middayLight === 1) {
    from = 'day';
  } else {
    from = shoulder;
    if (middayLight > 0) to = 'day';
    mix = middayLight;
  }
  const phase = to && mix >= .5 ? to : from;
  const root = document.documentElement;
  if (root.dataset.sky !== phase) {
    root.dataset.sky = phase;
    const theme = document.querySelector('meta[name="theme-color"]');
    const colors: Record<Sky, string> = {
      night: '#130015', sunrise: '#e7c2f4', morning: '#ffe7a8',
      day: '#def8db', afternoon: '#ffc18a', sunset: '#ffbe9e',
    };
    if (!location.pathname.startsWith('/projects/')) theme?.setAttribute('content', colors[phase]);
  }
  if (root.dataset.from !== from) root.dataset.from = from;
  if (root.dataset.to !== to) root.dataset.to = to;
  const setVar = (key: string, value: number) => {
    const css = value.toFixed(5);
    if (root.style.getPropertyValue(key) !== css) root.style.setProperty(key, css);
  };
  // Both daylight gradients fade out completely at night.
  const highSun = fade(8, 25) * daylight.height;
  setVar('--zenith', highSun * (.32 + .68 * middayLight));
  setVar('--low-sun', (1 - darkness) * (1 - highSun));
  setVar('--blend', mix);
  setVar('--darkness', darkness);
  const glow = 1 - darkness - brightness;
  setVar('--haze', twilight === 'sunrise' ? glow : 0);
  setVar('--warmth', twilight === 'sunset' ? glow : 0);
  setVar('--sun-path', .5 + .5 * daylight.x);
  setVar('--altitude', daylight.height);
  setVar('--sun-visible', fade(-.833, -.2));
  // Mirror only the Moon’s screen direction, leaving the times unchanged.
  setVar('--lunar-path', .5 - .5 * moon.x);
  setVar('--moon-height', moon.height);
  setVar('--moon-visible', fade(-.833, -2.2));
  return new Date(time);
}
