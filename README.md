# HINDUSTHAN DON

Free-play mobile street arcade. Play in landscape. Move with the left stick, drag to turn, and tap a character or press FIRE. Riders score 20, pedestrians 10. On desktop use WASD, arrow keys, mouse and Space.

## GitHub Pages

1. Extract the ZIP. Upload the top-level files to the root of your repository. Keep index.html, all JavaScript, Crimson.glb, poses.webp and THREE-LICENSE.txt together.
2. Commit to main. In Settings → Pages, select Deploy from a branch, choose main and /(root), and save.
3. Open the published Pages URL once deployment finishes.

The extras folder is optional. Everything you upload to a public repository can be downloaded, including the face texture embedded in the character model.

## Local play

Open extras/Hindusthan-Don-Freeplay.html for a self-contained copy. For development, serve the repository root with python -m http.server 8000 and open http://localhost:8000/. Changes to the modular source do not update the standalone copy automatically.

game.js handles free play, controls and NPCs. street.js builds the street. lite.js uses poses.webp when WebGL 2 is unavailable. Three.js and its loader, skeleton and geometry helpers are included under the MIT license.
