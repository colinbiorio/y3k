# Notices

What Y3K shows that others made, and what they ask to be said with it.

## The ground of the Earth (`src/game/earth/`)

The heights of the land and of the sea's floor are from the Terrain Tiles, an open data set gathered by Mapzen and kept in the
Registry of Open Data on AWS (https://registry.opendata.aws/terrain-tiles/). Y3K fetches a square when somebody first comes to
it, takes out the surveys' spikes, finds the lakes, and keeps its own form of it.

* Mapzen
* ArcticDEM terrain data DEM(s) were created from DigitalGlobe, Inc., imagery and
  funded under National Science Foundation awards 1043681, 1559691, and 1542736;
* Australia terrain data © Commonwealth of Australia (Geoscience Australia) 2017;
* Austria terrain data © offene Daten Österreichs – Digitales Geländemodell (DGM)
  Österreich;
* Canada terrain data contains information licensed under the Open Government
  Licence – Canada;
* Europe terrain data produced using Copernicus data and information funded by the
  European Union - EU-DEM layers;
* Global ETOPO1 terrain data U.S. National Oceanic and Atmospheric Administration
* Mexico terrain data source: INEGI, Continental relief, 2016;
* New Zealand terrain data Copyright 2011 Crown copyright (c) Land Information New
  Zealand and the New Zealand Government (All rights reserved);
* Norway terrain data © Kartverket;
* United Kingdom terrain data © Environment Agency copyright and/or database right
  2015. All rights reserved;
* United States 3DEP (formerly NED) and global GMTED2010 and SRTM terrain data
  courtesy of the U.S. Geological Survey.

The country's colours are read from the picture of the Earth the game already shows from space (`src/game/space/README.md`).

## The ground of the Moon and of Mars (`src/game/worlds/heights/`)

The heights are NASA's, from two surveys in the public domain, each thinned to eight points a degree by
`scripts/world-heights.mjs`. NASA does not endorse Y3K.

* The Moon: the Lunar Orbiter Laser Altimeter (LOLA) on the Lunar Reconnaissance Orbiter, LDEM_16, NASA / Goddard Space Flight
  Center / MIT, from the Planetary Data System.
* Mars: the Mars Orbiter Laser Altimeter (MOLA) on the Mars Global Surveyor, MEGDR, NASA / Goddard Space Flight Center / MIT,
  from the Planetary Data System.

What is finer than the surveys (small craters, stones, ripples) is Y3K's own, made by numbers, and is not a record of what is there.

## The people in the game (`src/game/figures/flesh.js`)

MakeHuman's base mesh, targets, rig and weights (makehumancommunity/makehuman), released as CC0 1.0. The game's people are made
from them by `scripts/figures/flesh.mjs`.
