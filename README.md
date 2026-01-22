# Serial Minesweeper Bridge (Arduino + Node.js)

<p align="center">
  <img src="https://img.shields.io/badge/Arduino-00979D?style=for-the-badge&logo=arduino&logoColor=white" alt="Arduino">
  <img src="https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="NodeJS">
  <img src="https://img.shields.io/badge/Bluetooth-0082FC?style=for-the-badge&logo=bluetooth&logoColor=white" alt="Bluetooth">
  <img src="https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white" alt="HTML5">
</p>
---

## English

### Project Description

This project is a prototype implementation of a simplified Minesweeper game. The goal was to apply concepts serial communication,  in a practical circuit-based project. This implementation focuses primarily on the software and communication aspects using Arduino, Node.js, and a frontend interface.

The system allows configuring bomb positions through a web frontend (connected to a Node.js backend) and playing the game via Bluetooth from a mobile device or directly via the keypad. The game board is 4x4, and the logic handles bomb detection, scoring, and an LCD screen.

### Features

- **Game Configuration**: Set bomb positions via a web interface or a .org file. Data is sent to Arduino via serial communication from the Node.js backend.
- **Gameplay**: Select positions (1-16) to check for bombs. Successful checks increase score; hitting a bomb ends the game. Win by clearing all safe positions.
- **Communication**:
  - Serial communication between Node.js backend and Arduino.
  - Bluetooth module (HC-06) for mobile interaction (e.g., sending positions or "ResetGame" to reset).
- **Hardware Integration**: 4x4 keypad for direct input, LCD (16x2) for score and messages.
- **Reset Functionality**: "New Game" button or "ResetGame" command resets the board, score, and LEDs.

### Technologies Used

- **Hardware**: Arduino board, HC-06 Bluetooth module, 4x4 keypad, 16x2 LCD screen with and I2C module.
- **Software**:
  - Arduino IDE for microcontroller code.
  - Node.js for backend (handles serial port communication and file parsing).
  - Frontend: HTML/CSS/JavaScript (web page for bomb configuration, graphical interface at student's discretion).

### Installation

1. **Hardware Setup**:
   - Connect Arduino to the computer via USB for serial.
   - Wire the 4x4 keypad, LEDs, LCD, and Bluetooth module as per circuit diagrams (not included here, see Arduino sketch).

2. **Software Setup**:
   - Clone the repository: `git clone https://github.com/DPaniagua5/Arduino-Node-Minesweeper.git`
   - Install Node.js dependencies: `cd backend && npm install`
   - Upload Arduino sketch: Open `arduino/minesweeper.ino` in Arduino IDE and upload to the board.

3. **Bluetooth Configuration**:
   - Pair the HC-06 module with a mobile device using a Bluetooth terminal app (e.g., Serial Bluetooth Terminal).

### Usage

1. **Configuration Mode**:
   - Run the Node.js backend: `node server.js`
   - Open the web frontend in a browser.
   - Place bombs graphically or upload a .org file like the example:

    ```bash
    // Esto es un comentario
    conf_ini

    ADD x: 3, y: 3 
    ADD x: 1, y: 2
    ADD x: 2, y: 3
    ADD x: 4, y: 4 // este se debería de rechazar por coordenada

    conf:fin

    ```

1. **Game Mode**:
   - Use the 4x4 keypad to select positions (mapped to 1-16).
   - Or, connect via Bluetooth and send coordinates with the structure `"Play: (x,y)" o "Play(x,y)"` or "ResetGame".
   - LCD shows score and messages.

2. **Reset**: Press the "New Game" button or send "ResetGame" to start over (resets to configuration mode).

## Español

### Descripción del Proyecto

Este proyecto es un prototipo de implementación de un juego simplificado de Buscaminas. El objetivo era aplicar conceptos de comunicación serial y enlazar diferentes tecnologías en un proyecto práctico basado en circuitos. Esta implementación se centra principalmente en los aspectos de software y comunicación utilizando Arduino, Node.js y una interfaz frontend.

El sistema permite configurar posiciones de bombas a través de un frontend web (conectado a un backend Node.js) y jugar mediante Bluetooth desde un dispositivo móvil o directamente vía el pad.

### Características

- **Configuración del Juego**: Establecer posiciones de bombas vía interfaz web o archivo .org. Los datos se envían a Arduino vía comunicación serial desde el backend Node.js.
- **Jugabilidad**: Seleccionar posiciones (1-16) para verificar bombas. Verificaciones exitosas aumentan la puntuación; golpear una bomba termina el juego. Ganar al limpiar todas las posiciones seguras.
- **Comunicación**:
  - Comunicación serial entre backend Node.js y Arduino.
  - Módulo Bluetooth (HC-06) para interacción móvil.
- **Integración Hardware**: Pad 4x4 para entrada directa, LCD 16x2 con módulo I2C para puntuación y mensajes.
- **Función de Reinicio**: Botón "Nuevo Juego" o comando "ResetGame" resetea el tablero, puntuación y minas.

### Tecnologías Utilizadas

- **Hardware**: Placa Arduino, módulo Bluetooth HC-06, pad 4x4, pantalla LCD 16x2 con módulo I2C.
- **Software**:
  - Arduino IDE para código del microcontrolador.
  - Node.js para backend (maneja comunicación serial y parsing de archivos).
  - Frontend: HTML/CSS/JavaScript (página web para configuración de bombas, interfaz gráfica a discreción del estudiante).

### Instalación

1. **Configuración Hardware**:
   - Conectar Arduino a la computadora vía USB para serial.
   - Cablear el pad 4x4, LCD y módulo Bluetooth según diagramas de circuito (no incluidos aquí, guiarse código de Arduino).

2. **Configuración Software**:
   - Clonar el repositorio: `git clone https://github.com/DPaniagua5/Arduino-Node-Minesweeper.git`
   - Instalar dependencias Node.js: `cd backend && npm install`
   - Subir sketch de Arduino: Abrir `arduino/minesweeper.ino` en Arduino IDE y subir a la placa.

3. **Configuración Bluetooth**:
   - Emparejar el módulo HC-06 con un dispositivo móvil usando una app de terminal Bluetooth (e.g., Serial Bluetooth Terminal).

### Uso

1. **Modo Configuración**:
   - Ejecutar backend Node.js: `node server.js`
   - Abrir frontend web en un navegador.
   - Colocar bombas gráficamente o subir archivo .org con la plantilla:

    ```bash
    // Esto es un comentario
    conf_ini

    ADD x: 3, y: 3 
    ADD x: 1, y: 2
    ADD x: 2, y: 3
    ADD x: 4, y: 4 // este se debería de rechazar por coordenada

    conf:fin

    ```

2. **Modo Juego**:
   - Usar pad 4x4 para seleccionar posiciones (mapeadas a 1-16).
   - O conectar vía Bluetooth y enviar coordenadas con la estructura `"Play: (x,y)" o "Play(x,y)"`.
   - LCD muestra puntuación y mensajes.

3. **Reinicio**: Presionar botón "Nuevo Juego" o enviar "ResetGame" para empezar de nuevo (resetea a modo configuración).
