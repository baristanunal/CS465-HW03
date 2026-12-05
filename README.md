# Rendering breather surfaces in WebGL

Interactive rendering of a **breather surface**, a parametric surface from soliton theory, in raw **WebGL**, with switchable shading and live parameter controls.

Homework 3 for **CS 465 Computer Graphics**, Bilkent University, Fall 2023.

## Features

- The surface mesh is generated on the fly from its parametric equations
- Sliders for the u and v ranges, the sampling steps (du, dv) and the surface parameter *a*
- Three render modes: **wireframe**, **Gouraud** and **Phong** shading
- Camera controls for viewing the surface from any side

Texture and environment mapping were started but not finished.

## Running

Open `src/breather.html` in a browser, or serve the folder with `python3 -m http.server`. WebGL helpers are in `common/`.

## Team

Barış Tan Ünal, Mert Ünlü
