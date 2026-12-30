# HitchCheck 1.0.0

Offline-first Android tow & load physics coach. Use it in the driveway to check tongue weight, payload, axle load, sway risk, and hitch squat before you roll.

## Features

- Saved tow-vehicle and trailer profiles, including starter presets
- Interactive 2D load-balance simulator with cargo zones, tank fills, WDH, and live safety gauges
- Photo squat checker with camera capture, gallery upload, and draggable reference markers
- Printable pre-trip load sheet
- Local persistence through Capacitor Preferences on Android, with `localStorage` fallback in the browser preview

## Develop

```bash
npm install
npm run typecheck
npm test
npm run build
npm run dev
```

## Android APK

Requires JDK 21 and an Android SDK with platform 36.

```bash
npm run android:apk
```

The debug-signed sideload APK is written to `dist-apk/HitchCheck-1.0.0-android.apk`.

`versionCode` is `1` and `versionName` is `1.0.0`.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md).

## License

MIT, see [LICENSE](LICENSE).

Bundled third-party components keep their own licenses: the Gradle Wrapper (Apache-2.0) in `android/gradle/wrapper/gradle-wrapper.jar` (`META-INF/LICENSE`).
