# Siisti for Safari on Mac

This is a test build for the desktop site at www.youtube.com. The app for the Mac App Store has not been published.

## Build and test

From the repository root, run the following with Python 3 and Node.js installed.

```sh
python3 tools/build-safari.py
node --test tests/*.test.js
```

The build produces `dist/Siisti-Safari.zip` with the manifest at the archive root. The Chromium rules and their permissions are excluded. On Safari, the content script selects a frame through the image's srcset, so an original image can still be requested before Siisti replaces it. The Safari worker serializes settings and list changes.

## Load the test build

1. In Safari > Settings > Advanced, enable **Show features for web developers**.
2. Open **Developer** and choose **Add Temporary Extension…**. Select the ZIP and complete the macOS confirmation.
3. Enable Siisti under **Extensions**, allow it on www.youtube.com and reload YouTube.
4. Check Home and search. Try all three frames, blank and original. Pause Siisti and confirm that the original images return. Change the language and confirm the change survives closing the popup.
5. Mark a video as AI and undo the mark. Change channel filters and check that they can be undone. With sponsor skipping enabled, check timeline markers and undo on a video with known segments.

Temporary installations expire when Safari quits or after 24 hours. Export settings before removing the extension. See [Apple’s testing instructions](https://developer.apple.com/documentation/safariservices/running-your-safari-web-extension).

For distribution, package the ZIP for macOS through [App Store Connect](https://developer.apple.com/documentation/safariservices/packaging-and-distributing-safari-web-extensions-with-app-store-connect) with an Apple Developer Program account.
