import Phaser from "phaser";

export class MainMenu extends Phaser.Scene {
  constructor() {
    super("MainMenu");
  }

  create() {
    this.cameras.main.setBackgroundColor("#050508");

    // --- FONDO CON REJILLA CYBERPUNK ---
    const grid = this.add.graphics();
    grid.lineStyle(1, 0x00ffcc, 0.15);
    for (let i = 0; i < 800; i += 50) {
      grid.moveTo(i, 0);
      grid.lineTo(i, 600);
      grid.moveTo(0, i);
      grid.lineTo(800, i);
    }
    grid.strokePath();

    // --- TÍTULO PRINCIPAL ---
    // Usamos Arial para asegurar que el navegador lo renderice sin problemas
    const title = this.add
      .text(400, 150, "BEAT 4 SPEED", {
        fontFamily: "Arial, sans-serif",
        fontSize: "56px",
        color: "#ffffff",
        fontStyle: "bold",
        stroke: "#00ffcc",
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(10); // Lo forzamos a estar por encima de todo

    this.tweens.add({
      targets: title,
      scaleX: 1.05,
      scaleY: 1.05,
      duration: 1500,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });

    this.add
      .text(400, 220, "EDICIÓN ARCADE", {
        fontFamily: "Arial, sans-serif",
        fontSize: "22px",
        color: "#ff3300",
        fontStyle: "bold",
        letterSpacing: "4px",
      })
      .setOrigin(0.5)
      .setDepth(10);

    // --- BOTONES ---
    // Como ya no está Godzilla, volvemos a centrar los botones en X = 400
    this.createButton(400, 320, "INICIAR JUEGO", 0x00ffcc, () =>
      this.startGame()
    );
    this.createButton(400, 390, "CANCIONES", 0xff6600, () => this.selectSong());
    this.createButton(400, 460, "CONTROLES", 0x0088ff, () =>
      this.showControls()
    );
  }

  createButton(x, y, text, color, callback) {
    const w = 280;
    const h = 44;

    // Fondo del botón en la capa 1
    const bg = this.add.rectangle(x, y, w, h, color, 0.15).setDepth(1);
    bg.setStrokeStyle(2, color, 0.8);
    bg.setInteractive({ useHandCursor: true });

    // Texto del botón en la capa 2 (Garantizado que estará por encima)
    const btnText = this.add
      .text(x, y, text, {
        fontFamily: "Arial, sans-serif",
        fontSize: "20px",
        color: "#ffffff",
        fontStyle: "bold",
      })
      .setOrigin(0.5)
      .setDepth(2);

    // Hover
    bg.on("pointerover", () => {
      bg.setFillStyle(color, 0.35);
      bg.setStrokeStyle(3, color, 1);
      btnText.setScale(1.08);
    });

    bg.on("pointerout", () => {
      bg.setFillStyle(color, 0.15);
      bg.setStrokeStyle(2, color, 0.8);
      btnText.setScale(1);
    });

    bg.on("pointerdown", () => {
      bg.setFillStyle(color, 0.5);
      callback();
    });
  }

  startGame() {
    this.cameras.main.flash(400, 255, 255, 255);
    this.time.delayedCall(300, () => {
      this.scene.start("MainScene");
    });
  }

  selectSong() {
    this.showTempMessage("PRÓXIMAMENTE", "#ff6600");
  }

  showControls() {
    this.showTempMessage("D / F / J / K - Carriles", "#0088ff");
  }

  showTempMessage(text, color) {
    if (this.tempMsg) this.tempMsg.destroy();

    this.tempMsg = this.add
      .text(400, 530, text, {
        fontFamily: "Arial, sans-serif",
        fontSize: "16px",
        color: color,
        fontStyle: "bold",
      })
      .setOrigin(0.5)
      .setDepth(10);

    this.tweens.add({
      targets: this.tempMsg,
      alpha: 0,
      y: 510,
      duration: 2500,
      onComplete: () => {
        if (this.tempMsg) {
          this.tempMsg.destroy();
          this.tempMsg = null;
        }
      },
    });
  }
}
