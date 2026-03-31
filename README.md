# Neon Snake (Cyberpunk Arcade)

<div align="center">
  <p>A highly polished, premium cyberpunk twist on the classic Snake game, featuring borderless wrapping, dynamic obstacles, web audio synthesis, and full mobile swipe support.</p>
</div>

## ✨ Features

- **Cyberpunk Aesthetics:** Beautiful glassmorphism UI, floating neon particles, scanlines, and animated neon glow effects (Pink, Cyan, Green).
- **Dynamic Color Syncing:** The snake seamlessly transitions its colors in real-time to precisely match the glowing border of the game board.
- **Progressive Obstacles:** As the snake grows, pulsing red hazard blocks dynamically spawn on the grid to ramp up the difficulty.
- **Borderless Gameplay (Wall-Wrap):** No dead ends at the edges! Moving off the screen seamlessly wraps the snake around to the opposite side.
- **Web Audio Sound Engine:** 8 fully synthesized retro audio effects generated entirely in the browser (eating, turning, warping, game over, new high score, etc.).
- **Mobile Playable (Swipe Gestures):** Fully customized for mobile play. Just load it on your phone and swipe anywhere on the screen—or tap to start/resume.
- **Music Player:** An integrated retro music player with track skipping, scrubbing, volume control, and a spinning vinyl visualization.

## 🚀 Quick Start (Local Development)

This game is built with **React**, **TypeScript**, **Tailwind CSS**, and **Vite**.

### Prerequisites
Make sure you have [Node.js](https://nodejs.org/) installed on your machine.

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/PRASH2005-project24/Snake_Game.git
   cd "Snake_Game"
   ```

2. Install the dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npm run dev
   ```

4. Open your browser and navigate to `http://localhost:3000`.

## 🎮 How to Play

### **Desktop**
- **Move:** `W` `A` `S` `D` or **Arrow Keys**
- **Pause/Resume:** `SPACE`

### **Mobile**
- **Move:** **Swipe** anywhere on the screen (Up, Down, Left, Right).
- **Pause/Resume:** **Tap** anywhere on the screen or use the on-screen D-Pad.

Eat the glowing blue/cyan orbs to grow and increase your score. Watch out for the pulsing red blocks—hitting them is an instant Game Over!

## 🛠️ Technology Stack
- **Frontend Framework:** React 18
- **Language:** TypeScript
- **Styling:** Tailwind CSS (with custom keyframe animations)
- **Icons:** Lucide React
- **Audio:** Web Audio API (No external sound files required for SFX)

---
*Created by [PRASH2005-project24](https://github.com/PRASH2005-project24)*
