import Phaser from "phaser";
import { MainMenu } from "./MainMenu.js";
import { MainScene } from "./Mainscene.js";

const config = {
  type: Phaser.AUTO,
  width: 800,
  height: 600,
  backgroundColor: "#0a0a14",
  parent: "game-container",
  scene: [MainMenu, MainScene],
  physics: {
    default: "arcade",
    arcade: {
      debug: false,
    },
  },
};

const game = new Phaser.Game(config);
