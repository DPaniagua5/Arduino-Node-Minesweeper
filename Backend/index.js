const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const { SerialPort } = require('serialport');
const { DelimiterParser } = require('@serialport/parser-delimiter');
const multer = require('multer');
const fs = require('fs').promises;

const app = express();
app.use(cors());
app.use(bodyParser.json());

// Configurar multer para manejar archivos
const upload = multer({ dest: 'uploads/' });

// Estado del juego
let bombs = [];
let revealedCells = new Set();
const BOARD_SIZE = 4;
let score = 0; // Inicializar la puntuación

// Inicializar puerto serial USB
const usbPortPath = 'COM5'; // Ajustar al puerto de tu Arduino USB
const usbPort = new SerialPort({
  path: usbPortPath,
  baudRate: 9600,
  autoOpen: false
});
const usbParser = usbPort.pipe(new DelimiterParser({ delimiter: '\n' }));

// Manejar errores del puerto serial USB
usbPort.on('error', (err) => {
  console.error('Error en el puerto serial USB:', err.message);
});

// Abrir puerto serial USB
usbPort.open((err) => {
  if (err) {
    console.error('Error al abrir el puerto USB:', err.message);
  } else {
    console.log('Puerto serial USB abierto en', usbPortPath);
  }
});

// Registrar datos recibidos desde Arduino
usbParser.on('data', (data) => {
  const text = Buffer.from(data).toString('utf-8').trim();
  console.log('Datos crudos desde Arduino:', text); // Para depuración
  if (text.startsWith('Play:')) {
    const match = text.match(/Play: \((\d),(\d)\)/);
    if (match) {
      const x = parseInt(match[1]);
      const y = parseInt(match[2]);
      console.log(`Acción del teclado recibida: (${x},${y})`);
      revealCell(x, y, 'arduino');
    }
  } else if (text === 'ResetGame') {
    console.log('Solicitud de reinicio recibida desde Arduino');
    bombs = [];
    revealedCells.clear();
    score = 0;
    sendToArduino('Juego reiniciado');
  } else if (text.startsWith('Puntos:') || text == "Ganaste" || text == "Perdiste" || text.startsWith("Minas:")) {
    // Ignorar mensajes de estado que el servidor ya gestiona
  } else {
    console.log('Datos recibidos desde Arduino:', text);
  }
});

// Endpoint para enviar mensaje al Arduino (desde la web)
app.post('/enviar', (req, res) => {
  const mensaje = (req.body.mensaje || '').substring(0, 32);

  if (!mensaje) {
    return res.status(400).send('Mensaje vacío');
  }

  if (!usbPort.isOpen) {
    return res.status(500).send('Puerto serial no está abierto');
  }

  usbPort.write(mensaje + '\n', (err) => {
    if (err) {
      console.error('Error al escribir en el puerto USB:', err.message);
      return res.status(500).send('Error al enviar mensaje al Arduino');
    }
    console.log('Mensaje enviado al Arduino:', mensaje);
    res.send('Mensaje enviado con éxito');
  });
});

// Endpoint para cargar archivo de minas
app.post('/ingresar', upload.single('file'), async (req, res) => {
  try {
    const filePath = req.file.path;
    const content = await fs.readFile(filePath, 'utf-8');
    bombs = [];
    revealedCells.clear();
    score = 0; // Reiniciar la puntuación al cargar un nuevo archivo

    let inConfig = false;
    const lines = content.split('\n');
    for (let line of lines) {
      line = line.trim();
      if (line.startsWith('//') || line === '') continue;
      if (line === 'conf_ini') {
        inConfig = true;
        continue;
      }
      if (line === 'conf:fin') {
        inConfig = false;
        break;
      }
      if (inConfig && line.startsWith('ADD x: ')) {
        const match = line.match(/ADD x: (\d), y: (\d)/);
        if (match) {
          const x = parseInt(match[1]);
          const y = parseInt(match[2]);
          if (x >= 0 && x < BOARD_SIZE && y >= 0 && y < BOARD_SIZE) {
            bombs.push({ x, y });
          } else {
            console.log(`Coordenada inválida ignorada: (${x},${y})`);
          }
        }
      }
    }

    await fs.unlink(filePath); // Eliminar archivo temporal
    console.log('Minas cargadas:', bombs);

    // Enviar número de minas al Arduino
    if (usbPort.isOpen) {
      const msg = `Minas: ${bombs.length}`;
      usbPort.write(msg + '\n', (err) => {
        if (err) console.error('Error al enviar minas al Arduino:', err.message);
        else console.log('Enviado al Arduino:', msg);
      });
    }

    res.json({ bombs });
  } catch (error) {
    console.error('Error al procesar archivo:', error.message);
    res.status(500).send('Error al procesar archivo');
  }
});

// Endpoint para revelar celdas (tanto desde la web como desde el Arduino)
app.post('/reveal', (req, res) => {
  const { x, y } = req.body;
  if (typeof x !== 'number' || typeof y !== 'number' || x < 0 || x >= BOARD_SIZE || y < 0 || y >= BOARD_SIZE) {
    return res.status(400).send('Coordenadas inválidas');
  }

  const result = revealCell(x, y, 'web'); // La misma función maneja ambos orígenes
  res.json(result);
});

// Función para revelar celda y manejar lógica del juego
function revealCell(x, y, source) {
  const cellKey = `${x},${y}`;
  if (revealedCells.has(cellKey)) {
    return { isBomb: false, bombCount: 0, gameOver: false, won: false };
  }

  revealedCells.add(cellKey);
  const isBomb = bombs.some(bomb => bomb.x === x && bomb.y === y);
  let result = { isBomb, bombCount: 0, gameOver: false, won: false, revealed: [] };

  if (!isBomb) {
    score++;
  }

  if (isBomb) {
    result.gameOver = true;
    const msg = `Bomba: (${x},${y})`;
    console.log(`Bomba detonada por ${source}:`, msg);
    sendToArduino('Perdiste');
    sendScoreToArduino();
    return result;
  }

  for (let dx = -1; dx <= 1; dx++) {
    for (let dy = -1; dy <= 1; dy++) {
      if (dx === 0 && dy === 0) continue;
      const nx = x + dx;
      const ny = y + dy;
      if (nx >= 0 && nx < BOARD_SIZE && ny >= 0 && ny < BOARD_SIZE) {
        if (bombs.some(bomb => bomb.x === nx && bomb.y === ny)) {
          result.bombCount++;
        }
      }
    }
  }

  const msg = `Numero: ${result.bombCount}`;
  console.log(`Celda revelada (${x},${y}) por ${source}:`, msg);

  const nonBombCells = BOARD_SIZE * BOARD_SIZE - bombs.length;
  if (revealedCells.size === nonBombCells) {
    result.gameOver = true;
    result.won = true;
    sendToArduino('Ganaste');
    sendScoreToArduino();
    console.log('Juego ganado');
  } else if (!isBomb) {
    sendScoreToArduino();
  }

  return result;
}

// Función para enviar mensajes al Arduino
function sendToArduino(msg) {
  if (usbPort.isOpen) {
    usbPort.write(msg + '\n', (err) => {
      if (err) console.error('Error al enviar al Arduino:', err.message);
      else console.log('Enviado al Arduino:', msg);
    });
  }
}

// Función específica para enviar la puntuación al Arduino
function sendScoreToArduino() {
  if (usbPort.isOpen) {
    const scoreMsg = `Puntos: ${score}`;
    usbPort.write(scoreMsg + '\n', (err) => {
      if (err) console.error('Error al enviar puntuación:', err.message);
      else console.log('Puntuación enviada:', scoreMsg);
    });
  }
}

app.get('/board-state', (req, res) => {
  const boardState = [];
  for (let y = 0; y < BOARD_SIZE; y++) {
    const row = [];
    for (let x = 0; x < BOARD_SIZE; x++) {
      const cellKey = `${x},${y}`;
      const isRevealed = revealedCells.has(cellKey);
      const isBomb = bombs.some(bomb => bomb.x === x && bomb.y === y);
      let bombCount = 0;
      if (isRevealed && !isBomb) {
        for (let dx = -1; dx <= 1; dx++) {
          for (let dy = -1; dy <= 1; dy++) {
            if (dx === 0 && dy === 0) continue;
            const nx = x + dx;
            const ny = y + dy;
            if (nx >= 0 && nx < BOARD_SIZE && ny >= 0 && ny < BOARD_SIZE) {
              if (bombs.some(bomb => bomb.x === nx && bomb.y === ny)) {
                bombCount++;
              }
            }
          }
        }
      }
      row.push({
        x,
        y,
        revealed: isRevealed,
        isBomb,
        bombCount
      });
    }
    boardState.push(row);
  }
  res.json(boardState);
});

// Iniciar servidor
app.listen(3000, () => {
  console.log('Servidor escuchando en http://localhost:3000');
});