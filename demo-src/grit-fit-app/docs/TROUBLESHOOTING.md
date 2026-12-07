# Troubleshooting
- **Blank/red screen after install:** `npx expo start -c` to clear cache.
- **"Invalid regular expression: Invalid flags" at Hermes build:** keep `query-string@7.1.3`.
- **Reanimated error:** ensure `babel.config.js` lists `react-native-reanimated/plugin` last.
- **Version mismatch warnings:** run `npx expo install --fix`.
- **Blur not visible on Android:** expected on some devices; cards fall back to translucent fills.
