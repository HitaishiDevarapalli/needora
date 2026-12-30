# Needora Android apps

Three apps from one project. Each opens its own part of the live website full screen, using Chrome,
so a change to the website appears in the apps without a new APK.

| App | Package | Opens |
| --- | --- | --- |
| Needora | `in.needora.app` | `/` |
| Needora Business | `in.needora.business` | `/business` |
| Needora Admin | `in.needora.admin` | `/admin` |

- Website address: `site` in `app/build.gradle`. If it changes, raise `versionCode` and build again.
- `public/.well-known/assetlinks.json` on the website must list each package with the signing key's
  SHA-256 fingerprint. Without it the apps show an address bar.
- Signing: put `signing.properties` here with `storeFile`, `storePassword`, `keyAlias` and `keyPassword`.
  Never commit it or the key. An update must be signed with the same key as the installed app.
- Needs Android 7 or newer.
- People download the apps from `public/apps`. Copy new APKs there after building.
- `in.needora.shop` and `in.needora.service` were early test apps. They stay in `assetlinks.json` and open the business dashboard.
- Build: `gradle assembleRelease` (APK) or `gradle bundleRelease` (AAB for Google Play).
