# Space station

A 3D scene in three.js: a space station with Earth behind it, four spacecraft in orbit, a starfield, and a sun whose light flares off the station. Move around it from the keyboard.

- `index.html`, `app.js`: the scene
- `models/`: the station, spacecraft and Earth as glTF (`.glb`)
- `model sources/`: the SketchUp originals
- `video/`: a recording of it running

## Running it

```sh
npm install
npm run serve   # http://localhost:8080
```

The models load over HTTP, so open it through the server rather than straight from the file.
