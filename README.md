# TIKI TURBO 4D — Render-Ready 8-Player Island & World Buggy Racing

A **4D WebGL (`Three.js`)** multiplayer arcade kart racer inspired by *Beach Buggy Racing*, pre-configured for **Render Web Service** deployment (`render.yaml`, `0.0.0.0` dynamic `PORT` binding, `/health` endpoint, and Socket.IO WebSockets).

## Features
- **Up to 8 Players + AI Bots**: Host generates a **5-character Game Code** or copies a **1-Click Invite Link (`?join=CODE`)**.
- **5 Unique 3D Tracks**:
  1. **Coconut Cove Beach** (Tropical shoreline & palms)
  2. **Magma Caldera Volcano** (Lava rivers & obsidian ridges)
  3. **Neon Cyber Harbor** (Night docks & neon curbs)
  4. **Glacier Ice Lagoon** (Snow peaks & frozen crystals)
  5. **Tiki Jungle Ruins** (Ancient temples & jungle turns)
- **6 Buggies with Unique Special Skills (`S` Key)**:
  1. **Volcano Blaze** (*Nitro Eruption + 3 Lava Mines*)
  2. **Tiki Phantom** (*Phase Warp Teleport + Ghost Cloak*)
  3. **Coconut Crusher** (*3D Seismic Shockwave Ring*)
  4. **Tsunami Tide** (*Hydro Surge + Giant Crab Oil Slick*)
  5. **Thunder Buggy** (*EMP Lightning Zap on Race Leader*)
  6. **Dune Viper** (*Sand Vortex Pull + Turbo Surge*)
- **4D Dynamic Environment**: Real-time progression across Tropical Sun, Golden Sunset, Monsoon Rainstorm, and Starlight Aurora during the race, plus tire sand-spray particles and suspension physics.

## How to Deploy on Render
1. Push the contents of **`TikiTurbo4D_Render_Ready`** to a GitHub/GitLab repository.
2. Go to [dashboard.render.com](https://dashboard.render.com) -> **New +** -> **Web Service** (or **Blueprint** using the included `render.yaml`).
3. Set:
   - **Runtime**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
4. Click **Create Web Service**. Once live at `https://your-app.onrender.com`, share the link and your 5-character Game Code with up to 7 friends!
