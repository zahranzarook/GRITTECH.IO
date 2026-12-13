# vendor

`vosk-0.0.8-grit1.js` is [vosk-browser](https://github.com/ccoreilly/vosk-browser) 0.0.8 (Apache-2.0, by Ciaran O'Reilly),
the in-browser build of the [Vosk](https://alphacephei.com/vosk/) speech recogniser (Apache-2.0). It is used for voice follow.

One change from the npm release: the speech model is stored on the phone under the name after `#` in the model address,
so the model downloaded once stays usable whichever copy it came from.
(`modelUrl.replace(...)` became `(modelUrl.split("#")[1] || modelUrl).replace(...)` inside the bundled worker.)
