import fs from "fs";

// 1. Lee tu archivo .osu
const contenido = fs.readFileSync("./src/assets/godzilla.osu", "utf-8");

// 2. Extraer solo la parte de los impactos [HitObjects]
const hitObjectsStr = contenido.split("[HitObjects]")[1];
if (!hitObjectsStr) {
  console.error("No se encontraron HitObjects. Revisa tu archivo .osu");
  process.exit(1);
}

const lineas = hitObjectsStr.trim().split("\n");
const mapaJson = [];

lineas.forEach((linea) => {
  if (linea.trim() === "") return;

  // El formato de osu es: x,y,time,type,hitSound,objectParams...
  const partes = linea.split(",");
  const x = parseInt(partes[0]);
  const time = parseInt(partes[2]);

  // Matemática: Convertir la coordenada X de osu! (0 a 512) a nuestros 4 carriles (0, 1, 2, 3)
  const lane = Math.floor((x * 4) / 512);

  // Evitamos meter carriles inválidos por si el mapa tiene algo raro
  if (lane >= 0 && lane <= 3) {
    mapaJson.push({ time: time, lane: lane });
  }
});

// Ordenar por tiempo por si acaso
mapaJson.sort((a, b) => a.time - b.time);

// 3. Guardar nuestro archivo listo para el juego
fs.writeFileSync(
  "./src/assets/mapa_godzilla.json",
  JSON.stringify(mapaJson, null, 2)
);

console.log(
  `¡Éxito! 🚗💨 Se convirtieron ${mapaJson.length} notas y se guardó en src/assets/mapa_godzilla.json`
);
