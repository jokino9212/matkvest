const CACHE_NAME = "matkvest-iphone-v30637";
const APP_BUILD_HASH = "c38768a65a0c5c8abd748f8c8056bd95abb10f120de585757ee0ba495f8e98d3";
// Identify the actual controlling worker, not merely a downloaded cache snapshot.
self.addEventListener('message', event => {
  if (event.data?.type !== 'MK306_QUOTA_BUILD' || !event.ports?.[0]) return;
  event.ports[0].postMessage({type:'MK306_QUOTA_BUILD',hash:APP_BUILD_HASH});
});
const SQUARE_AVATAR_HASHES = {"./assets/source/avatars/av_mq_ivy_cartographer-v3.webp":"4f3f5e05d883906acf262bf0456b6e2d964668ad67011127ccc095e8c41594d1","./assets/source/avatars/av_mq_moss_gardener-v3.webp":"c28956e81d961a47d63367cc05e80a26163a9289c0f3b2376e139b1259d8c226","./assets/source/avatars/av_mq_cloud_pilot-v3.webp":"d261e792a0c058163fce3202fe83c629aabd942a60c513e015ed2c4a1c2a1bd1","./assets/source/avatars/av_mq_dune_courier-v3.webp":"3d3d5cde4992680ec322433eb4c62b331e21a26ed25f66ba052936380f0fb7b5"};
const AVATAR_FILES = [
  "./assets/source/avatars/avatar_clash_king.svg",
  "./assets/source/avatars/av_mq_ivy_cartographer-v3.webp",
  "./assets/source/avatars/av_mq_moss_gardener-v3.webp",
  "./assets/source/avatars/av_mq_cloud_pilot-v3.webp",
  "./assets/source/avatars/av_mq_amber_beetle-v3.webp",
  "./assets/source/avatars/av_mq_dune_courier-v3.webp",
  "./assets/source/avatars/av_mq_snow_lamplighter-v3.webp",
  "./assets/source/avatars/av_mq_lighthouse_keeper-v3.webp",
  "./assets/source/avatars/av_mq_stellar_engineer-v3.webp",
  "./assets/source/avatars/av_mq_crystal_artisan-v3.webp"
];
const PET_PICKLE_FILE = "./assets/source/pets/pet_pickle.webp";
const PET_PICKLE_HASH = "c6e5bf0cda8b902e75082317b2ff55e8c77277378d2f06374e878b240855b6b6";
const APP_FILES = ["./g6-quality-v30632.js", ...AVATAR_FILES, PET_PICKLE_FILE, "./assets/source/pets/pet_cosmic_whale.webp", "./assets/source/pets/pet_griffin.webp", "./assets/source/pets/pet_rocket_snail.webp", "./assets/source/pets/pet_moon_rabbit.webp", "./assets/source/pets/pet_mole.webp", "./assets/source/pets/pet_chameleon.webp", "./assets/source/pets/pet_raccoon.webp", "./assets/source/pets/pet_squirrel.webp", "./assets/source/pets/pet_capybara.webp", "./assets/source/pets/pet_axolotl.webp", "./", "./index.html", "./g5-conversion-ux.js", "./g5-textbook-topics.js", "./g5-textbook-core.js", "./g5-textbook-v111.js", "./g5-textbook-v112.js", "./g5-pedagogy-v113.js", "./g5-fractions-v114.js", "./g5-fraction-arithmetic-v115.js", "./g5-decimals-v116.js", "./g1-textbook.js", "./g2-textbook.js", "./g3-textbook.js", "./g4-textbook.js", "./g7-textbook.js", "./g8-textbook.js", "./g5-textbook-navigation-v121.js", "./g5-live-pedagogy-v122.js", "./g5-arithmetic-tiers-v123.js", "./g5-textbook-tiers-v124.js", "./g5-natural-units-v125.js", "./g5-remaining-core-v126.js", "./g5-decimal-tiers-v127.js", "./g5-decimal-percent-v128.js", "./g5-fraction-concepts-v129.js", "./g5-fraction-applications-v130.js", "./manifest.webmanifest", "./assets/source/badges/prototypes/bd_star.svg", "./assets/source/badges/prototypes/bd_diamond.svg", "./assets/source/badges/prototypes/bd_pi.svg", "./assets/source/badges/prototypes/bd_root.svg", "./assets/source/badges/prototypes/bd_sigma.svg", "./assets/source/badges/prototypes/bd_fraction.svg", "./assets/source/badges/prototypes/bd_infinity.svg", "./assets/source/badges/prototypes/bd_div_master.svg", "./assets/source/badges/prototypes/bd_fraction_master.svg", "./assets/source/badges/prototypes/bd_perfect.svg", "./assets/source/badges/prototypes/bd_control.svg", "./assets/source/badges/prototypes/bd_errors.svg", "./assets/source/badges/prototypes/bd_grade4.svg", "./assets/source/badges/prototypes/bd_grade5.svg", "./assets/source/badges/prototypes/bd_thousand.svg", "./assets/source/badges/prototypes/bd_equations.svg", "./assets/source/badges/prototypes/bd_comet.svg", "./assets/source/badges/prototypes/bd_geometry.svg", "./assets/source/badges/prototypes/bd_logic.svg", "./assets/source/badges/prototypes/bd_sprint.svg", "./assets/source/badges/prototypes/bd_orbit.svg", "./assets/source/badges/prototypes/bd_compass.svg", "./assets/source/badges/prototypes/bd_clock.svg", "./assets/source/badges/prototypes/bd_puzzle.svg", "./assets/source/badges/prototypes/bd_crown.svg", "./assets/source/badges/prototypes/bd_prism.svg", "./assets/source/badges/prototypes/bd_rocket.svg", "./assets/source/badges/prototypes/bd_chess.svg", "./assets/source/badges/prototypes/bd_spiral.svg", "./assets/source/badges/prototypes/bd_telescope.svg", "./assets/source/badges/prototypes/bd_abacus.svg", "./assets/source/badges/prototypes/bd_hourglass.svg", "./assets/source/badges/prototypes/bd_atom.svg", "./assets/source/badges/prototypes/bd_matrix.svg", "./assets/source/badges/prototypes/bd_phoenix.svg", "./assets/source/badges/prototypes/bd_magnet.svg", "./assets/source/badges/prototypes/bd_gear.svg", "./assets/source/badges/prototypes/bd_mountain.svg", "./assets/source/badges/prototypes/bd_key.svg", "./assets/source/badges/prototypes/bd_dragonfly.svg", "./assets/source/badges/prototypes/bd_lighthouse.svg", "./assets/source/badges/prototypes/bd_book.svg", "./assets/source/badges/prototypes/bd_owl.svg", "./assets/source/badges/prototypes/bd_sundial.svg", "./assets/source/badges/prototypes/bd_rune.svg", "./assets/source/badges/prototypes/bd_crystal.svg", "./assets/source/badges/prototypes/bd_satellite.svg", "./assets/source/badges/prototypes/bd_archimedes.svg", "./assets/source/badges/prototypes/bd_galaxy.svg", "./assets/source/badges/prototypes/bd_aurora.svg", "./assets/source/stickers/st_pi.svg", "./assets/source/stickers/st_star.svg", "./assets/source/stickers/st_rocket.svg", "./assets/source/stickers/st_lightning.svg", "./assets/source/stickers/st_cube.svg", "./assets/source/stickers/st_planet.svg", "./assets/source/stickers/st_trophy.svg", "./assets/source/stickers/st_crown.svg", "./assets/source/stickers/st_sigma.svg", "./assets/source/stickers/st_root.svg", "./assets/source/stickers/st_percent.svg", "./assets/source/stickers/st_divide.svg", "./assets/source/stickers/st_times.svg", "./assets/source/stickers/st_equals.svg", "./assets/source/stickers/st_delta.svg", "./assets/source/stickers/st_pi2.svg", "./assets/source/stickers/st_x2.svg", "./assets/source/stickers/st_approx.svg", "./assets/source/stickers/st_fraction.svg", "./assets/source/stickers/st_degree.svg", "./assets/source/stickers/st_orbit.svg", "./assets/source/stickers/st_fire.svg", "./assets/source/stickers/st_crystal.svg", "./assets/source/stickers/st_bolt2.svg", "./assets/source/stickers/st_star2.svg", "./assets/source/stickers/st_royal.svg", "./assets/source/stickers/st_infinity.svg", "./assets/source/stickers/st_golden_pi.svg", "./assets/source/stickers/st_master10.svg", "./assets/source/stickers/st_grade4.svg", "./assets/source/stickers/st_control_perfect.svg", "./assets/source/stickers/st_pencil.svg", "./assets/source/stickers/st_heart.svg", "./assets/source/stickers/st_target.svg", "./assets/source/stickers/st_hourglass.svg", "./assets/source/stickers/st_magnifier.svg", "./assets/source/stickers/st_joystick.svg", "./assets/source/stickers/st_robot.svg", "./assets/source/stickers/st_portal.svg", "./assets/source/stickers/st_phoenix.svg", "./assets/source/pets/pet_phoenix.webp", "./assets/source/pets/pet_orb.webp", "./assets/source/pets/pet_ghost.webp", "./assets/source/pets/pet_bot.webp", "./assets/source/pets/pet_owl.webp", "./assets/source/pets/pet_penguin.webp", "./assets/source/pets/pet_dino.webp", "./assets/source/pets/pet_cat.webp", "./assets/source/pets/pet_dragon.webp", "./assets/source/pets/pet_fox.webp", "./assets/source/pets/pet_turtle.webp", "./assets/source/pets/pet_tiger.webp", "./assets/source/pets/pet_astronaut.webp"];

// The installed worker and its cached HTML/scripts form one verified build.
const SCRIPT_HASHES = {"g5-conversion-ux.js": "67c20d25e5b723e981b547b734d63e426c7b31c165bd0132b92db72f8c956b4a", "g5-textbook-topics.js": "04883fcb53c4983ddb05a04507f3b2e3c24677410948106a5fa5a7d4b4642e01", "g5-textbook-core.js": "4bb3987e5420d591f96fc68025ab0e04930b87277ccadc23ea17d961cd2febe1", "g5-textbook-v111.js": "befed3e6d8525799b603a0e7cc8526e55136413e9f4189496f6c5593e2aaaa86", "g5-textbook-v112.js": "a73dec89158b53053658d30c3493f595a5f0dc45d32b2361ad2228b7bb8fea22", "g5-pedagogy-v113.js": "fa2b358463ce8cbd4ab69f27f38814c8e4c34e4d6e91f41d1918a1cdf8e46182", "g5-fractions-v114.js": "63af484f9fe9a41f05074ea287866f4a37b69bc6b06eb65897663ad638f0451f", "g5-fraction-arithmetic-v115.js": "17ea4401154b90fe4395ffbf1ab544d55b967c0465ef5f4702280807742d806f", "g5-decimals-v116.js": "076c8cb8e2eaecb8dd1cc801312004ec513c6f4ca8d215ee5f53646bd85e6c60", "g7-textbook.js": "8e33c722299d0dd3367b523d3ce183785d3014705d4c19c9faf4c226fdf75a96", "g8-textbook.js": "89cd2cccc98f0b5c9ce57f0d82f1a6141589105e2a2eaf932f08d5c7eb42af92", "g1-textbook.js": "38efddd8d7877a089625af0954dc9f924809537f02ba477a6f8724a1e699ce98", "g2-textbook.js": "f16f6ee0233490f532cc898e08ec539d58ad04d7e4b9cc6fd1b1c4ab1b0ac8d3", "g3-textbook.js": "8434fcf87a14f438c28fe035dd5987db68f8c4509d034652d1a0c6c2a7f1e18b", "g4-textbook.js": "0c5ca052856b379e54874227048c56abfc1956fa54053d7e837383fb18e05bdd", "g5-textbook-navigation-v121.js": "446ea89bea43504535b7710c0681ed6589df1b001f7f3cf957387c38197b9d5c", "g5-live-pedagogy-v122.js": "1b3dff651e0b1091601e96ef26ecba07e1b72fb3b6160a2f2c1a4a41db0867f6", "g5-arithmetic-tiers-v123.js": "681914639cf718ffb7b1c4b91ae62472c0a4e4f925666b67f417c17331ef8f20", "g5-textbook-tiers-v124.js": "d30a7b552c4245afe706d45144cfb9576501fdfb76e9df7ca02dc60077e1ad0d", "g5-natural-units-v125.js": "4b43fae4ad8ae106474a7dc0d7e0cf513b66c2919a3738ddd173f4228ff0132d", "g5-remaining-core-v126.js": "ee1f493ab5b06e52ad58f7bae238c6830985cddae9dce2a60b37d2a7549466b0", "g5-decimal-tiers-v127.js": "c69c360934398a2f681752bbe0236909d9736a2a64820abb2ce7743ae57518b3", "g5-decimal-percent-v128.js": "9e3a9dbc6cd20812e1aafd9ff11c654e9ff525d3cd98b9e06b8e4a8cb21e0716", "g5-fraction-concepts-v129.js": "20af41b6231f5ee5cdd46a57c097b5557704bbf8a0f1486160fba24fb7f25e01", "g5-fraction-applications-v130.js": "b8625e07da2a78538bc291871e355014c8d72ded7f4a2d725136662fc65b399e", "assets/ui/knowledge-map.js": "3c79d4b27c395ffaaafd52e8d4ff5cb097edc9ba0f2ff026f36d87250f629c4b", "g9-bank-review.js": "3b278382dc895374f44833c0112ee8cc4a38bf35c7a3edab07a1319cc9029329", "g9-runtime-review.js": "6d9c54240a5541954b76d36e1eea87d40d464c5b45a231fab340a8e737783b8f", "g10-bank-preview.js": "0c8762cdf6fe3954ef6ed4438fac5cc7ccc094756e04569a868bdc3cee4775f7", "g10-runtime-preview.js": "6fe69e2e57fd6bcc17a99340552cfcf93dde7eec06ad4db575a9a7db5a127550", "g11-bank-preview.js": "6c5b4a7c7ff508893c0863a0028f8a51e90f51493acf3937dd5c2733e402d99e", "g11-runtime-preview.js": "12dc79359e54c1251b6de090bb56a5cb63caba969fd3e03992bd1c425084ddb5", "g6-quality-v30632.js": "a4eb0abd4e1f82ec09d252eb3ea337fe926424abe92c8a5a368bc20121a4cb5b"};
const BUILD_VERSION = CACHE_NAME.slice(CACHE_NAME.lastIndexOf('-v') + 2);
const scope = new URL(self.registration.scope);
const entry = new URL('index.html', scope);
const snapshotRoot = new URL('__matkvest_snapshot__/', scope);
const snapshot = new URL(APP_BUILD_HASH + '/', snapshotRoot);

function snapshotKey(file) {
  return new URL(file, snapshot).href;
}

async function checkedResponse(url, digest) {
  for (const fresh of [false, true]) {
    const target = new URL(url);
    if (fresh) target.searchParams.set('mk-build', digest);
    let response;
    try {
      response = await fetch(target, {cache: 'no-store', redirect: 'error'});
    } catch (error) {
      if (fresh) throw error;
      continue;
    }
    if (response.ok && response.type !== 'opaque') {
      const hash = await crypto.subtle.digest('SHA-256', await response.clone().arrayBuffer());
      const actual = Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('');
      if (actual === digest) return response;
    }
  }
  throw new Error('MatKvest: response does not match this build: ' + url);
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    const files = [
      ['index.html', entry, APP_BUILD_HASH],
      ...Object.entries(SCRIPT_HASHES).map(([file, digest]) =>
        [file, new URL(file + '?v=' + BUILD_VERSION, scope), digest])
    ];
    const responses = await Promise.all(files.map(([, url, digest]) => checkedResponse(url, digest)));
    await Promise.all(files.map(([file], index) => cache.put(snapshotKey(file), responses[index])));
    const manifest = new URL('manifest.webmanifest', scope);
    await cache.add(manifest).catch(() => {});
    await Promise.allSettled(AVATAR_FILES.filter(file => !Object.hasOwn(SQUARE_AVATAR_HASHES, file)).map(file => cache.add(file)));
    // Do not activate with old circular artwork still in the CDN/browser cache.
    await Promise.all(Object.entries(SQUARE_AVATAR_HASHES).map(async ([file, digest]) => {
      const url = new URL(file, scope);
      await cache.put(url, await checkedResponse(url, digest));
    }));
    const pickle = new URL(PET_PICKLE_FILE, scope);
    await cache.put(pickle, await checkedResponse(pickle, PET_PICKLE_HASH));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    const previousVersions = names.map(name => {
      const match = /^matkvest-iphone-v(\d+)$/.exec(name);
      return match ? Number(match[1]) : null;
    }).filter(version => version !== null && version < Number(BUILD_VERSION));
    const previous = Math.max(-1, ...previousVersions);
    await Promise.all(previousVersions.filter(version => version !== previous)
      .map(version => caches.delete('matkvest-iphone-v' + version)));
    await self.clients.claim();
  })());
});

async function currentFile(file, url, digest) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(snapshotKey(file));
  if (cached) return cached;
  const response = await checkedResponse(url, digest);
  await cache.put(snapshotKey(file), response.clone());
  return response;
}

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;

  if (request.mode === 'navigate' && (url.pathname === scope.pathname || url.pathname === entry.pathname)) {
    // Even a successful revalidation can be stale at the CDN. Serve the installed
    // snapshot until a fully verified replacement worker is ready to claim us.
    event.respondWith(currentFile('index.html', entry, APP_BUILD_HASH));
    return;
  }

  const file = url.pathname.slice(scope.pathname.length);
  if (Object.hasOwn(SCRIPT_HASHES, file)) {
    const version = url.searchParams.get('v');
    if (version === BUILD_VERSION) {
      event.respondWith(currentFile(file, url, SCRIPT_HASHES[file]));
    } else if (version && /^\d+$/.test(version)) {
      // A tab already parsing the previous verified document can still use its exact snapshot.
      event.respondWith((async () => {
        const cacheName = 'matkvest-iphone-v' + version;
        if (!(await caches.has(cacheName))) return Response.error();
        const previous = await caches.open(cacheName);
        const exact = await previous.match(request);
        if (exact) return exact;
        const key = (await previous.keys()).find(key =>
          new URL(key.url).pathname.startsWith(snapshotRoot.pathname) &&
          new URL(key.url).pathname.endsWith('/' + file));
        return key ? previous.match(key) : Response.error();
      })());
    }
    return;
  }

  // Restrict asset caching to shipped artwork and the manifest.
  if (!APP_FILES.includes('./' + file)) return;
  event.respondWith(
    caches.open(CACHE_NAME).then(cache => cache.match(request))
      .then(async cached => {
        if (cached) return cached;
        const response = await fetch(request);
        if (response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(request, response.clone());
        }
        return response;
      })
  );
});
