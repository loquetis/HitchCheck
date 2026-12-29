# Contributing to HitchCheck

Thanks for helping improve HitchCheck, the offline-first Android tow and load physics coach.

By participating, you agree to follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## Report bugs and suggest features

Use [GitHub Issues](https://github.com/loquetis/HitchCheck/issues):

- **Bugs:** include the HitchCheck version, OS/platform, steps to reproduce, expected vs actual behavior, and logs or screenshots when you can.
- **Features:** describe the problem, the change you want, and any alternatives you considered.

Please do **not** open a public issue for a security problem. Follow [SECURITY.md](SECURITY.md) instead.

## Development setup

HitchCheck is a React + TypeScript + Vite web app wrapped with Capacitor for Android.

```bash
npm install
npm run typecheck
npm test
npm run build
npm run dev
```

Other useful scripts from `package.json`:

- `npm run test:watch` — run Vitest in watch mode
- `npm run preview` — preview the production web build
- `npm run cap:sync` — build the web app and sync it into the Android project

### Android APK

Requires JDK 21 and an Android SDK with platform 36.

```bash
npm run android:apk
```

The debug-signed sideload APK is written to `dist-apk/HitchCheck-1.0.0-android.apk`.

## Pull request workflow

1. Fork the repository and clone your fork.
2. Create a branch from `main` for your change.
3. Make focused commits and keep the existing project style.
4. Run `npm run typecheck`, `npm test`, and `npm run build` before opening a pull request.
5. Open a pull request against `main` and fill out the pull request template.

## Coding style

Match the surrounding code:

- TypeScript with `strict` mode; avoid unused locals and parameters
- React function components and hooks
- 2-space indentation, single quotes, and no semicolons in TypeScript/TSX
- Put unit tests in `tests/**/*.test.ts` and run them with Vitest

## Code of Conduct

This project follows the [Contributor Covenant Code of Conduct](CODE_OF_CONDUCT.md). Please report unacceptable behavior as described there.
