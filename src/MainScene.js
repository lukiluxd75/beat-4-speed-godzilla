import Phaser from "phaser";
import trackUrl from "./assets/track1.mp3"; // ¡Asegúrate de poner tu canción aquí!
import mapData from "./assets/mapa_godzilla.json";

export class MainScene extends Phaser.Scene {
  constructor() {
    super("MainScene");
    this.maxHealth = 100;
    this.health = 100;
    this.healthDrain = 0.05; // Cuánta vida pierdes por cada frame
    this.isGameOver = false;
    this.horizonY = 200;
    this.laneWidthTop = 20;
    this.laneWidthBottom = 150;
    this.currentLane = 1;
    this.carY = 500;
    this.songPosition = 0;
    this.isPlaying = false;

    this.travelTime = 1500;
    this.upcomingNotes = [];
    this.activeNotes = [];

    // SISTEMA DE PUNTUACIÓN
    this.score = 0;
    this.combo = 0;

    // Ventanas de tolerancia en milisegundos
    this.windows = {
      perfect: 50,
      great: 90,
      good: 130,
    };
  }

  preload() {
    this.load.audio("song1", trackUrl);
  }

  create() {
    // 1. Cielo azul muy, muy oscuro (hace que los edificios negros destaquen)
    this.cameras.main.setBackgroundColor("#080a14");
    this.graphics = this.add.graphics();

    // 2. Traemos la UI al frente absoluto (Depth 100) para que nada la tape
    this.scoreText = this.add.text(20, 20, "SCORE: 0", {
      fontFamily: '"Poppins", sans-serif',
      fontSize: "24px",
      color: "#e5e0d8",
      fontStyle: "bold",
    });
    this.scoreText.setDepth(100); // <-- CLAVE

    this.comboText = this.add.text(20, 50, "COMBO: 0", {
      fontFamily: '"Poppins", sans-serif',
      fontSize: "20px",
      color: "#00ffcc",
      fontStyle: "bold",
    });
    // --- UI: BARRA DE VIDA ---
    // Fondo de la barra (Gris oscuro)
    this.healthBarBg = this.add
      .rectangle(400, 20, 400, 15, 0x333333)
      .setOrigin(0.5, 0)
      .setDepth(100);
    this.healthBarBg.setStrokeStyle(2, 0xffffff);

    // Relleno de la barra (Cian). El Origin(0,0) nos ayuda a escalarla desde la izquierda.
    this.healthBarFill = this.add
      .rectangle(200, 20, 400, 15, 0x00ffcc)
      .setOrigin(0, 0)
      .setDepth(101);
    this.comboText.setDepth(100); // <-- CLAVE
    this.cameras.main.setBackgroundColor("#0d0d0d");
    this.graphics = this.add.graphics();

    // UI: Textos de Puntuación
    this.scoreText = this.add.text(20, 20, "SCORE: 0", {
      fontFamily: '"Poppins", sans-serif',
      fontSize: "24px",
      color: "#e5e0d8",
      fontStyle: "bold",
    });

    this.comboText = this.add.text(20, 50, "COMBO: 0", {
      fontFamily: '"Poppins", sans-serif',
      fontSize: "20px",
      color: "#00ffcc",
      fontStyle: "bold",
    });
    // --- 0. TEXTURA PROCEDURAL PARA EL FUEGO (Hecha con código) ---
    const glowGfx = this.add.graphics();
    glowGfx.fillStyle(0x00ffff, 1); // Cian nuclear brillante
    glowGfx.fillCircle(16, 16, 16);
    glowGfx.fillStyle(0xffffff, 1); // Centro blanco caliente
    glowGfx.fillCircle(16, 16, 8);
    glowGfx.generateTexture("nuclearFlame", 32, 32);
    glowGfx.destroy();

    // --- 0. EL REY DE LOS MONSTRUOS (VISIBLE Y ENCUADRADO) ---
    this.godzilla = this.add.container(400, this.horizonY + 20);
    this.godzilla.setScale(1.2); // Tamaño ajustado a la pantalla
    this.godzilla.setDepth(1); // Capa de fondo

    // A. Cuerpo (Gris oscuro con contorno sutil para que resalte)
    const gzBody = this.add.graphics();
    gzBody.fillStyle(0x11111a, 1);
    gzBody.lineStyle(2, 0x333355, 1); // Contorno para separarlo de los edificios
    gzBody.beginPath();
    gzBody.moveTo(-180, 0);
    gzBody.lineTo(-120, -100);
    gzBody.lineTo(-70, -160);
    gzBody.lineTo(0, -160);
    gzBody.lineTo(40, -80);
    gzBody.lineTo(80, 0);
    gzBody.closePath();
    gzBody.fillPath();
    gzBody.strokePath();

    // B. Espinas Dorsales Reactivas
    this.gzSpines = this.add.graphics();
    this.gzSpines.lineStyle(4, 0x00ffcc, 0.6);
    this.gzSpines.fillStyle(0x002222, 1);
    this.gzSpines.beginPath();
    this.gzSpines.moveTo(-120, -100);
    this.gzSpines.lineTo(-160, -150);
    this.gzSpines.lineTo(-90, -130);
    this.gzSpines.moveTo(-100, -140);
    this.gzSpines.lineTo(-120, -200);
    this.gzSpines.lineTo(-60, -160);
    this.gzSpines.moveTo(-70, -160);
    this.gzSpines.lineTo(-70, -220);
    this.gzSpines.lineTo(-30, -180);
    this.gzSpines.closePath();
    this.gzSpines.fillPath();
    this.gzSpines.strokePath();

    // C. Cabeza
    const gzHead = this.add.graphics();
    gzHead.fillStyle(0x11111a, 1);
    gzHead.lineStyle(2, 0x333355, 1);
    gzHead.beginPath();
    gzHead.moveTo(-60, -160);
    gzHead.lineTo(-20, -220);
    gzHead.lineTo(40, -200);
    gzHead.lineTo(40, -180);
    gzHead.lineTo(-10, -160);
    gzHead.closePath();
    gzHead.fillPath();
    gzHead.strokePath();

    const gzEye = this.add.ellipse(-5, -200, 10, 4, 0xff0000);
    gzEye.setBlendMode(Phaser.BlendModes.ADD);

    // D. Mandíbula Articulada
    this.gzJawContainer = this.add.container(-10, -165);
    const gzJaw = this.add.graphics();
    gzJaw.fillStyle(0x11111a, 1);
    gzJaw.lineStyle(2, 0x333355, 1);
    gzJaw.beginPath();
    gzJaw.moveTo(0, 0);
    gzJaw.lineTo(45, -10);
    gzJaw.lineTo(35, 10);
    gzJaw.lineTo(-20, 20);
    gzJaw.closePath();
    gzJaw.fillPath();
    gzJaw.strokePath();
    this.gzJawContainer.add(gzJaw);

    // E. Motor de Aliento Atómico (Partículas)
    this.atomicBreath = this.add.particles(-10, -170, "nuclearFlame", {
      speed: { min: 400, max: 800 },
      angle: { min: -15, max: 5 },
      scale: { start: 1.5, end: 0 },
      alpha: { start: 1, end: 0 },
      blendMode: "ADD",
      lifespan: 600,
      frequency: 20,
      emitting: false,
    });

    // Ensamblar la bestia
    this.godzilla.add([
      gzBody,
      this.gzSpines,
      gzHead,
      gzEye,
      this.gzJawContainer,
      this.atomicBreath,
    ]);

    // Respiración
    this.tweens.add({
      targets: this.godzilla,
      y: this.horizonY + 30,
      duration: 4000,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });
    // --- MODO INFIERNO: TEXTURA Y EMISOR DE FUEGO PARA EL ESCENARIO ---
    // 1. Creamos la textura de fuego naranja/rojo
    const hellFireGfx = this.add.graphics();
    hellFireGfx.fillStyle(0xff3300, 1); // Rojo intenso
    hellFireGfx.fillCircle(16, 16, 16);
    hellFireGfx.fillStyle(0xffaa00, 1); // Amarillo en el centro
    hellFireGfx.fillCircle(16, 16, 8);
    hellFireGfx.generateTexture("hellFire", 32, 32);
    hellFireGfx.destroy();

    // 2. Creamos un muro de fuego a lo largo de todo el horizonte
    this.stageFire = this.add.particles(0, this.horizonY, "hellFire", {
      x: { min: 0, max: this.cameras.main.width },
      y: 0,
      speedY: { min: -150, max: -400 },
      scale: { start: 1.2, end: 0 },
      alpha: { start: 0.8, end: 0 },
      blendMode: "ADD",
      lifespan: 700,
      frequency: 15,
      emitting: false,
    });
    this.stageFire.setDepth(1);

    this.epicZones = [
      { start: 37000, end: 58000 },
      { start: 83000, end: 104000 },
      { start: 145000, end: 166000 },
      { start: 167000, end: 172000 },
      { start: 176000, end: 206000 },
      // Puedes agregar más zonas separadas por comas, ej: { start: 30000, end: 45000 }
    ];
    this.isEpicMode = false;

    // Ensamblar a la bestia (El orden importa)
    this.godzilla.add([
      gzBody,
      this.gzSpines,
      gzHead,
      gzEye,
      this.gzJawContainer,
      this.atomicBreath,
    ]);

    // Respiración base
    this.tweens.add({
      targets: this.godzilla,
      y: this.horizonY + 25,
      duration: 4000,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });
    // --- 1. HORIZONTE: ESTILO GEOMETRY DASH ---

    // A. Brillo base del horizonte (Azul neón difuminado tipo niebla)
    const baseGlow = this.add.graphics();
    baseGlow.fillStyle(0x0044ff, 0.3);
    baseGlow.fillRect(0, this.horizonY - 30, this.cameras.main.width, 30);
    baseGlow.setBlendMode(Phaser.BlendModes.ADD);
    baseGlow.setDepth(2); // <-- AQUI: Lo ponemos por delante de Godzilla (Capa 1)

    // B. Montañas/Púas geométricas de fondo (Triángulos)
    const bgShapes = this.add.graphics();
    bgShapes.fillStyle(0x050508, 1);
    bgShapes.lineStyle(2, 0x0044ff, 0.5); // Borde azul neón
    for (let i = 0; i < 8; i++) {
      let baseX = Phaser.Math.Between(-50, 800);
      let width = Phaser.Math.Between(60, 180);
      let height = Phaser.Math.Between(30, 90);
      bgShapes.fillTriangle(
        baseX,
        this.horizonY,
        baseX + width / 2,
        this.horizonY - height,
        baseX + width,
        this.horizonY
      );
      bgShapes.strokeTriangle(
        baseX,
        this.horizonY,
        baseX + width / 2,
        this.horizonY - height,
        baseX + width,
        this.horizonY
      );
    }
    bgShapes.setDepth(2); // <-- AQUI: En la misma capa que el brillo azul

    // C. Gráficos separados: Edificios y Ventanas Brillantes
    const buildingsGfx = this.add.graphics();
    const windowsGfx = this.add.graphics();
    windowsGfx.setBlendMode(Phaser.BlendModes.ADD); // Hace que las ventanas sean pura luz

    buildingsGfx.setDepth(3); // <-- AQUI: Los edificios van un poco más adelante
    windowsGfx.setDepth(3); // <-- AQUI: Las ventanas en la misma capa de los edificios

    let currentX = 10;

    while (currentX < this.cameras.main.width) {
      let bWidth = Phaser.Math.Between(45, 90);
      let bHeight = Phaser.Math.Between(40, 90);

      // Edificio (Negro semi-transparente con borde azul para que se vea Godzilla detrás)
      buildingsGfx.fillStyle(0x000000, 0.4);
      buildingsGfx.fillRect(currentX, this.horizonY - bHeight, bWidth, bHeight);
      buildingsGfx.lineStyle(2, 0x0044ff, 0.8);
      buildingsGfx.strokeRect(
        currentX,
        this.horizonY - bHeight,
        bWidth,
        bHeight
      );

      // Cuadrícula matemática para las ventanas cuadradas
      let winSize = 12;
      let padding = 12;
      let cols = Math.floor(bWidth / (winSize + padding));
      let rows = Math.floor(bHeight / (winSize + padding));

      // Centramos las ventanas para que no queden pegadas al borde derecho del edificio
      let startX =
        currentX + (bWidth - cols * (winSize + padding) + padding) / 2;

      for (let r = 1; r < rows; r++) {
        // Evitar ventanas muy al ras del suelo
        for (let c = 0; c < cols; c++) {
          // 25% de probabilidad de que la ventana esté encendida
          if (Phaser.Math.Between(1, 100) <= 25) {
            let winX = startX + c * (winSize + padding);
            let winY =
              this.horizonY - bHeight + padding + r * (winSize + padding);

            // Halo naranja sutil alrededor de la ventana
            windowsGfx.fillStyle(0xff6600, 0.5);
            windowsGfx.fillRect(winX - 3, winY - 3, winSize + 6, winSize + 6);

            // Cuadro amarillo brillante central
            windowsGfx.fillStyle(0xffff00, 1);
            windowsGfx.fillRect(winX, winY, winSize, winSize);
          }
        }
      }
      currentX += bWidth + Phaser.Math.Between(15, 45); // Espacio entre edificios
    }
    // --- 2. GESTOR DE FAROLAS (Para la velocidad) ---
    this.sideLights = [];
    this.nextLightSpawn = 0;
    const rawMap = this.cache.json.get("mapData");
    this.upcomingNotes = mapData.sort((a, b) => a.time - b.time);
    // --- AUTO TUNING HECHO 100% CON CÓDIGO ---
    this.car = this.add.container(0, this.carY);

    // 1. Underglow (Luz de neón roja en el asfalto)
    const underglow = this.add.ellipse(0, 20, 100, 25, 0xff0000, 0.4);
    underglow.setBlendMode(Phaser.BlendModes.ADD); // Hace que la luz se mezcle y brille

    // 2. Llantas traseras (Anchas y oscuras)
    const tireLeft = this.add.rectangle(-35, 15, 18, 25, 0x050505);
    const tireRight = this.add.rectangle(35, 15, 18, 25, 0x050505);

    // 3. Chasis Base (Usamos Graphics para hacer un trapecio aerodinámico)
    const bodyGraphic = this.add.graphics();
    bodyGraphic.fillStyle(0x111111, 1); // Negro mate
    bodyGraphic.lineStyle(2, 0xff0000, 0.8); // Bordes rojos tipo Tron
    bodyGraphic.beginPath();
    bodyGraphic.moveTo(-40, 10); // Abajo izquierda
    bodyGraphic.lineTo(40, 10); // Abajo derecha
    bodyGraphic.lineTo(32, -10); // Arriba derecha (más angosto)
    bodyGraphic.lineTo(-32, -10); // Arriba izquierda (más angosto)
    bodyGraphic.closePath();
    bodyGraphic.fillPath();
    bodyGraphic.strokePath();

    // 4. Cabina / Techo (Otro trapecio más pequeño y oscuro arriba)
    const cabinGraphic = this.add.graphics();
    cabinGraphic.fillStyle(0x080808, 1);
    cabinGraphic.lineStyle(1, 0x333333, 1);
    cabinGraphic.beginPath();
    cabinGraphic.moveTo(-28, -10);
    cabinGraphic.lineTo(28, -10);
    cabinGraphic.lineTo(18, -28);
    cabinGraphic.lineTo(-18, -28);
    cabinGraphic.closePath();
    cabinGraphic.fillPath();
    cabinGraphic.strokePath();

    // 5. Faros Traseros Agresivos
    const lightLeft = this.add.rectangle(-22, 0, 18, 5, 0xff0000);
    const lightRight = this.add.rectangle(22, 0, 18, 5, 0xff0000);
    lightLeft.setBlendMode(Phaser.BlendModes.ADD); // Brillo máximo
    lightRight.setBlendMode(Phaser.BlendModes.ADD);

    // 6. Alerón (Spoiler deportivo)
    const spoilerPillarLeft = this.add.rectangle(-20, -18, 4, 12, 0x1a1a1a);
    const spoilerPillarRight = this.add.rectangle(20, -18, 4, 12, 0x1a1a1a);
    const spoilerBar = this.add.rectangle(0, -26, 75, 5, 0x1a1a1a);
    spoilerBar.setStrokeStyle(1, 0xff0000); // Borde rojo en el alerón

    // 7. Tubos de escape dobles
    const exhaustLeft = this.add.circle(-15, 12, 4, 0x444444);
    const exhaustRight = this.add.circle(15, 12, 4, 0x444444);

    // 8. Ensamblamos todo en el contenedor (¡El orden importa para la superposición!)
    this.car.add([
      underglow,
      tireLeft,
      tireRight,
      bodyGraphic,
      cabinGraphic,
      lightLeft,
      lightRight,
      spoilerPillarLeft,
      spoilerPillarRight,
      spoilerBar,
      exhaustLeft,
      exhaustRight,
    ]);

    this.car.setDepth(10);

    // TECLAS
    this.keys = this.input.keyboard.addKeys({
      lane0: Phaser.Input.Keyboard.KeyCodes.D,
      lane1: Phaser.Input.Keyboard.KeyCodes.F,
      lane2: Phaser.Input.Keyboard.KeyCodes.J,
      lane3: Phaser.Input.Keyboard.KeyCodes.K,
    });

    this.keys.lane0.on("down", () => this.handleInput(0));
    this.keys.lane1.on("down", () => this.handleInput(1));
    this.keys.lane2.on("down", () => this.handleInput(2));
    this.keys.lane3.on("down", () => this.handleInput(3));

    this.moveToLane(this.currentLane);

    // AUDIO
    this.music = this.sound.add("song1");
    const startText = this.add
      .text(400, 300, "INICIAR DEMO", {
        fontFamily: '"Poppins", sans-serif',
        fontSize: "32px",
        color: "#00ffcc",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    this.input.once("pointerdown", () => {
      startText.destroy();
      this.music.play();
      this.isPlaying = true;
    });
  }

  getLaneX(laneIndex, isTop = false) {
    const centerX = this.cameras.main.width / 2;
    const width = isTop ? this.laneWidthTop : this.laneWidthBottom;
    return centerX + (laneIndex - 1.5) * width;
  }

  moveToLane(laneIndex) {
    this.currentLane = laneIndex;
    const newX = this.getLaneX(this.currentLane, false);
    this.tweens.add({
      targets: this.car,
      x: newX,
      duration: 50,
      ease: "Power1",
    });
  }
  triggerGodzillaBreath() {
    // Si ya está escupiendo fuego, no reiniciamos la animación a la fuerza
    if (this.isGodzillaBreathing) return;
    this.isGodzillaBreathing = true;

    // 1. Las espinas brillan radiactivamente
    this.gzSpines.alpha = 1;
    const spineTween = this.tweens.add({
      targets: this.gzSpines,
      alpha: 0.5,
      duration: 100,
      yoyo: true,
      repeat: 3,
    });

    // 2. Abre la mandíbula violentamente (rota hacia abajo)
    this.tweens.add({
      targets: this.gzJawContainer,
      angle: 35, // Grados de apertura
      duration: 50,
      ease: "Bounce.easeOut",
      onComplete: () => {
        // 3. ¡Desata el aliento atómico!
        this.atomicBreath.emitting = true;

        // Efecto de sacudida en la cámara para dar impacto y peso
        this.cameras.main.shake(150, 0.005);

        // Después de 250ms, apaga el fuego y cierra la boca
        this.time.delayedCall(250, () => {
          this.atomicBreath.emitting = false;

          this.tweens.add({
            targets: this.gzJawContainer,
            angle: 0, // Vuelve a cerrar
            duration: 150,
            onComplete: () => {
              this.isGodzillaBreathing = false;
            },
          });
        });
      },
    });
  }

  // --- LÓGICA DEL JUEZ DE IMPACTOS ---
  handleInput(laneIndex) {
    this.moveToLane(laneIndex); // Movemos el auto primero
    if (!this.isPlaying) return;

    // Buscamos las notas activas en ese carril
    const notesInLane = this.activeNotes.filter((n) => n.lane === laneIndex);
    if (notesInLane.length === 0) return; // Si no hay notas, ignoramos (o podríamos castigar por masoquear teclas)

    // Encontramos la nota más cercana al tiempo actual
    let closestNote = notesInLane[0];
    let minError = Math.abs(closestNote.time - this.songPosition);

    for (let i = 1; i < notesInLane.length; i++) {
      const error = Math.abs(notesInLane[i].time - this.songPosition);
      if (error < minError) {
        minError = error;
        closestNote = notesInLane[i];
      }
    }

    // Evaluamos la precisión
    if (minError <= this.windows.good) {
      this.activeNotes = this.activeNotes.filter((n) => n !== closestNote); // La sacamos del arreglo
      closestNote.sprite.destroy(); // Destruimos el gráfico

      let feedbackTxt = "";
      let color = "";

      if (minError <= this.windows.perfect) {
        this.score += 300;
        this.combo++;
        feedbackTxt = "PERFECT!";
        color = "#00ffcc"; // Cian
        this.triggerGodzillaBreath();
      } else if (minError <= this.windows.great) {
        this.score += 100;
        this.combo++;
        feedbackTxt = "GREAT";
        color = "#00ff00"; // Verde
      } else {
        this.score += 50;
        this.combo++;
        feedbackTxt = "GOOD";
        color = "#ffff00"; // Amarillo
      }

      this.updateUI();
      this.showFeedback(feedbackTxt, color);
    }
    if (minError <= this.windows.perfect) {
      this.score += 300;
      this.combo++;
      this.health += 5; // ¡Curación Perfecta!
      feedbackTxt = "PERFECT!";
      color = "#00ffcc";
    } else if (minError <= this.windows.great) {
      this.score += 100;
      this.combo++;
      this.health += 2; // Curación decente
      feedbackTxt = "GREAT";
      color = "#00ff00";
    } else {
      this.score += 50;
      this.combo++;
      this.health += 0.5; // Curación mínima
      feedbackTxt = "GOOD";
      color = "#ffff00";
    }

    // Nos aseguramos de que la vida no pase de 100
    this.health = Phaser.Math.Clamp(this.health, 0, this.maxHealth);
  }

  // Feedback visual flotante
  showFeedback(text, colorHex) {
    const fbText = this.add
      .text(400, this.carY - 80, text, {
        fontFamily: '"Poppins", sans-serif',
        fontSize: "28px",
        color: colorHex,
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    // Animación que sube y se desvanece
    this.tweens.add({
      targets: fbText,
      y: this.carY - 120,
      alpha: 0,
      duration: 400,
      onComplete: () => fbText.destroy(),
    });
  }

  updateUI() {
    this.scoreText.setText(`SCORE: ${this.score}`);
    this.comboText.setText(`COMBO: ${this.combo}`);
  }

  resetCombo() {
    if (this.combo > 0) {
      this.combo = 0;
      this.updateUI();
      this.showFeedback("MISS", "#ff2a00"); // Rojo
    }
  }

  update() {
    if (this.isGameOver) return;
    // 1. ACTUALIZAR RELOJ Y DETECTAR "MODO ÉPICO"
    if (this.isPlaying && this.music.isPlaying) {
      this.songPosition = this.music.seek * 1000;

      // Revisamos si el tiempo actual cae dentro de la zona épica
      let inEpicZone = this.epicZones.some(
        (zone) =>
          this.songPosition >= zone.start && this.songPosition <= zone.end
      );

      if (inEpicZone && !this.isEpicMode) {
        this.isEpicMode = true;
        this.stageFire.emitting = true; // Enciende el muro de fuego
        this.cameras.main.shake(30000, 0.003); // Empieza el temblor
      } else if (!inEpicZone && this.isEpicMode) {
        this.isEpicMode = false;
        this.stageFire.emitting = false; // Apaga el fuego
        this.cameras.main.shake(0); // Detiene el temblor
      }
    }

    // 2. DIBUJAR LA CALLE CON TEXTURA DE ASFALTO
    this.graphics.clear();
    const centerX = this.cameras.main.width / 2;
    const bottomY = this.cameras.main.height;

    // Base de asfalto oscuro con efecto de perspectiva
    this.graphics.fillStyle(0x111115, 0.85);
    this.graphics.beginPath();
    this.graphics.moveTo(centerX - 2 * this.laneWidthBottom, bottomY);
    this.graphics.lineTo(centerX + 2 * this.laneWidthBottom, bottomY);
    this.graphics.lineTo(centerX + 2 * this.laneWidthTop, this.horizonY);
    this.graphics.lineTo(centerX - 2 * this.laneWidthTop, this.horizonY);
    this.graphics.closePath();
    this.graphics.fillPath();

    // Magia visual: Si está el Modo Épico, la pista se pone gruesa y roja
    let roadColor = this.isEpicMode ? 0xff3300 : 0xe5e0d8;
    let roadThickness = this.isEpicMode ? 5 : 3;

    // Líneas de carril
    this.graphics.lineStyle(roadThickness, roadColor, 0.8);
    for (let i = 0; i <= 4; i++) {
      const topX = centerX + (i - 2) * this.laneWidthTop;
      const bottomX = centerX + (i - 2) * this.laneWidthBottom;
      this.graphics.beginPath();
      this.graphics.moveTo(bottomX, bottomY);
      this.graphics.lineTo(topX, this.horizonY);
      this.graphics.strokePath();
    }

    // Líneas horizontales de textura de asfalto (simulan movimiento)
    if (this.isPlaying) {
      const asphaltLines = 12;
      for (let i = 0; i < asphaltLines; i++) {
        const t = (this.songPosition * 0.001 + i / asphaltLines) % 1;
        const yPos = this.horizonY + (bottomY - this.horizonY) * t;
        const perspectiveScale = t;
        const lineWidth =
          (centerX -
            2 * this.laneWidthTop +
            (2 * this.laneWidthBottom - 2 * this.laneWidthTop) * t) *
          2;
        this.graphics.lineStyle(
          1 * perspectiveScale + 0.5,
          0x222228,
          0.3 * perspectiveScale
        );
        this.graphics.beginPath();
        this.graphics.moveTo(centerX - lineWidth / 2, yPos);
        this.graphics.lineTo(centerX + lineWidth / 2, yPos);
        this.graphics.strokePath();
      }
    }

    // Línea del horizonte
    this.graphics.lineStyle(2, 0x2a2a2a, 1);
    this.graphics.beginPath();
    this.graphics.moveTo(0, this.horizonY);
    this.graphics.lineTo(this.cameras.main.width, this.horizonY);
    this.graphics.strokePath();

    // 3. GENERAR Y MOVER POSTES LATERALES
    if (this.isPlaying && this.songPosition > this.nextLightSpawn) {
      const pillarLeft = this.add.rectangle(
        0,
        this.horizonY,
        8,
        40,
        0x00ffcc,
        0.5
      );
      const pillarRight = this.add.rectangle(
        0,
        this.horizonY,
        8,
        40,
        0x00ffcc,
        0.5
      );

      this.sideLights.push({
        time: this.songPosition + this.travelTime,
        left: pillarLeft,
        right: pillarRight,
      });
      this.nextLightSpawn = this.songPosition + 300;
    }

    for (let i = this.sideLights.length - 1; i >= 0; i--) {
      const light = this.sideLights[i];
      const timeRemaining = light.time - this.songPosition;

      if (timeRemaining < -200) {
        light.left.destroy();
        light.right.destroy();
        this.sideLights.splice(i, 1);
        continue;
      }

      let p = 1 - timeRemaining / this.travelTime;
      let yPos = this.horizonY + (bottomY - this.horizonY) * p;

      let leftStartX = centerX + -2.5 * this.laneWidthTop;
      let leftEndX = centerX + -2.5 * this.laneWidthBottom;
      let rightStartX = centerX + 2.5 * this.laneWidthTop;
      let rightEndX = centerX + 2.5 * this.laneWidthBottom;

      light.left.x = leftStartX + (leftEndX - leftStartX) * p;
      light.left.y = yPos;
      light.left.setScale(0.1 + 0.9 * p);
      light.right.x = rightStartX + (rightEndX - rightStartX) * p;
      light.right.y = yPos;
      light.right.setScale(0.1 + 0.9 * p);
    }

    // 4. SPAWNEAR NOTAS NUEVAS
    while (
      this.upcomingNotes.length > 0 &&
      this.upcomingNotes[0].time - this.songPosition <= this.travelTime
    ) {
      const noteData = this.upcomingNotes.shift();
      const sprite = this.add.rectangle(0, this.horizonY, 40, 10, 0x00ffcc);
      sprite.setStrokeStyle(1, 0xffffff);
      this.activeNotes.push({
        time: noteData.time,
        lane: noteData.lane,
        sprite: sprite,
      });
    }

    // 5. MOVER NOTAS EN PANTALLA
    for (let i = this.activeNotes.length - 1; i >= 0; i--) {
      const note = this.activeNotes[i];
      const timeRemaining = note.time - this.songPosition;

      if (timeRemaining < -this.windows.good) {
        note.sprite.destroy();
        this.activeNotes.splice(i, 1);
        this.resetCombo();

        this.health -= 15; // ¡PENALIZACIÓN MASIVA POR FALLAR!
        continue;
      }

      let p = 1 - timeRemaining / this.travelTime;
      note.sprite.y = this.horizonY + (this.carY - this.horizonY) * p;
      const startX = this.getLaneX(note.lane, true);
      const endX = this.getLaneX(note.lane, false);
      note.sprite.x = startX + (endX - startX) * p;
      const scale = 0.1 + 0.9 * p;
      note.sprite.setScale(scale);
    }
    if (this.isPlaying) {
      // Drenaje pasivo constante
      this.health -= this.healthDrain;

      // Actualizamos el ancho visual de la barra
      this.healthBarFill.width = (this.health / this.maxHealth) * 400;

      // Si la vida baja del 30%, la barra se vuelve roja para dar pánico
      if (this.health < 30) {
        this.healthBarFill.setFillStyle(0xff0000);
      } else {
        this.healthBarFill.setFillStyle(0x00ffcc);
      }

      // ¡MUERTE!
      if (this.health <= 0) {
        this.triggerGameOver();
      }
    }
  }
  triggerGameOver() {
    this.isGameOver = true;
    this.isPlaying = false;
    this.music.stop(); // Paramos la música en seco

    // Filtro rojo de muerte
    this.add.rectangle(400, 300, 800, 600, 0xff0000, 0.4).setDepth(200);

    // Texto gigante de FAILED
    this.add
      .text(400, 250, "FAILED", {
        fontFamily: "Arial, sans-serif",
        fontSize: "72px",
        color: "#ff0000",
        fontStyle: "bold",
        stroke: "#000000",
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(201);

    // Botón de reintentar
    const restartBtn = this.add
      .text(400, 350, "> REINTENTAR <", {
        fontFamily: "Arial, sans-serif",
        fontSize: "32px",
        color: "#ffffff",
        fontStyle: "bold",
      })
      .setOrigin(0.5)
      .setDepth(201)
      .setInteractive({ useHandCursor: true });

    restartBtn.on("pointerover", () => restartBtn.setColor("#00ffcc"));
    restartBtn.on("pointerout", () => restartBtn.setColor("#ffffff"));

    // Al hacer clic, reiniciamos la escena entera para volver a jugar
    restartBtn.on("pointerdown", () => {
      this.scene.restart();
    });
  }
}
