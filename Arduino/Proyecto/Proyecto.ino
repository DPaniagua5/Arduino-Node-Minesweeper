#include <LiquidCrystal_I2C.h>
#include <Keypad.h>

// Inicializar LCD (dirección I2C 0x27, 16x2)
LiquidCrystal_I2C lcd(0x27, 16, 2);

// Configuración del teclado 4x4
const byte ROWS = 4;
const byte COLS = 4;
char keys[ROWS][COLS] = {
  {'1', '2', '3', 'A'},
  {'4', '5', '6', 'B'},
  {'7', '8', '9', 'C'},
  {'*', '0', '#', 'D'}
};
byte rowPins[ROWS] = {2, 3, 4, 5}; // Pines de filas
byte colPins[COLS] = {6, 7, 8, 9}; // Pines de columnas
Keypad keypad = Keypad(makeKeymap(keys), rowPins, colPins, ROWS, COLS);

// Buffers para mensajes
const int bufferSize = 32;
char usbBuffer[bufferSize];
char btBuffer[bufferSize];
byte usbIndex = 0;
byte btIndex = 0;
String ultimoMensaje = "";
String lastSource = "";
unsigned long lastDisplayTime = 0;
const unsigned long displayDelay = 1000; // Mostrar mensaje por 1 segundo
unsigned long lastKeyPressTime = 0;
const long debounceDelay = 200; // Debounce para teclas

void setup() {
  Serial.begin(9600);
  Serial1.begin(9600);
  lcd.init();
  lcd.backlight();
  lcd.print("Esperando...");
  Serial.println("Arduino iniciado, esperando datos...");
}

void loop() {
  // Manejar teclas del teclado
  char key = keypad.getKey();
  if (key) {
    if (millis() - lastKeyPressTime > debounceDelay) {
      int x = -1, y = -1;
      // Mapear las teclas a coordenadas del tablero (COLUMNA, FILA)
      if (key == 'D') { x = 0; y = 0; }
      else if (key == '#') { x = 1; y = 0; }
      else if (key == '0') { x = 2; y = 0; }
      else if (key == '*') { x = 3; y = 0; }
      else if (key == 'C') { x = 0; y = 1; }
      else if (key == '9') { x = 1; y = 1; }
      else if (key == '8') { x = 2; y = 1; }
      else if (key == '7') { x = 3; y = 1; }
      else if (key == 'B') { x = 0; y = 2; }
      else if (key == '6') { x = 1; y = 2; }
      else if (key == '5') { x = 2; y = 2; }
      else if (key == '4') { x = 3; y = 2; }
      else if (key == 'A') { x = 0; y = 3; }
      else if (key == '3') { x = 1; y = 3; }
      else if (key == '2') { x = 2; y = 3; }
      else if (key == '1') { x = 3; y = 3; }

      if (x != -1 && y != -1) {
        String actionMsg = "Play: (" + String(x) + "," + String(y) + ")";
        Serial.println(actionMsg); // Enviar por USB
        Serial1.println(actionMsg); // Enviar por Bluetooth
        Serial.println("Jugada enviada desde teclado: (" + String(x) + "," + String(y) + ")");
      } else {
        Serial.println("Tecla ignorada: " + String(key));
      }
      lastKeyPressTime = millis();
    }
  }

  // Manejar mensajes desde USB (Serial)
  if (Serial.available() > 0) {
    char receivedChar = Serial.read();
    if (receivedChar != '\n' && usbIndex < bufferSize - 1) {
      usbBuffer[usbIndex++] = receivedChar;
    } else if (receivedChar == '\n') {
      usbBuffer[usbIndex] = '\0'; // Terminar cadena
      String nuevoMensaje = String(usbBuffer);
      if (nuevoMensaje.length() > 0 && nuevoMensaje != ultimoMensaje) {
        // Mostrar mensajes de puntuación, Ganaste o Perdiste en LCD
        if (nuevoMensaje.startsWith("Puntos:") || nuevoMensaje == "Ganaste" || nuevoMensaje == "Perdiste") {
          displayMessage("Game:", nuevoMensaje);
          ultimoMensaje = nuevoMensaje;
          lastSource = "Game:";
        }
        Serial.println("Mensaje recibido por USB: " + nuevoMensaje);
      }
      usbIndex = 0;
    }
  }

  // Manejar mensajes desde Bluetooth (HC-06 via Serial1)
  if (Serial1.available() > 0) {
    char receivedChar = Serial1.read();
    if (receivedChar != '\n' && btIndex < bufferSize - 1) {
      btBuffer[btIndex++] = receivedChar;
    } else if (receivedChar == '\n') {
      btBuffer[btIndex] = '\0'; // Terminar cadena
      String nuevoMensaje = String(btBuffer);
      if (nuevoMensaje.length() > 0 && nuevoMensaje != ultimoMensaje) {
        Serial.println("Mensaje recibido por Bluetooth: " + nuevoMensaje);
        // Procesar mensajes de jugada en formatos "Play: (x,y)" o "Play(x,y)"
        if (nuevoMensaje.startsWith("Play")) {
          int x = -1, y = -1;
          // Intentar parsear con o sin espacio después de "Play:"
          if (sscanf(nuevoMensaje.c_str(), "Play: (%d,%d)", &x, &y) == 2 ||
              sscanf(nuevoMensaje.c_str(), "Play(%d,%d)", &x, &y) == 2) {
            if (x >= 0 && x < 4 && y >= 0 && y < 4) {
              String actionMsg = "Play: (" + String(x) + "," + String(y) + ")";
              Serial.println(actionMsg); // Enviar por USB
              Serial1.println(actionMsg); // Reenviar por Bluetooth
              Serial.println("Jugada enviada desde Bluetooth: (" + String(x) + "," + String(y) + ")");
            } else {
              Serial.println("Coordenadas Bluetooth inválidas: (" + String(x) + "," + String(y) + ")");
            }
          } else {
            Serial.println("Formato Bluetooth inválido: " + nuevoMensaje);
          }
        } else if (nuevoMensaje.equalsIgnoreCase("reinicio")) {
          // Manejar comando de reinicio
          String actionMsg = "ResetGame";
          Serial.println(actionMsg); // Enviar por USB al servidor
          Serial.println("Solicitud de reinicio enviada desde Bluetooth");
          displayMessage("BT:", "Juego reiniciado");
          ultimoMensaje = "";
          lastSource = "";
        } else if (nuevoMensaje.startsWith("Puntos:") || nuevoMensaje == "Ganaste" || nuevoMensaje == "Perdiste") {
          // Mostrar puntuación, Ganaste o Perdiste en LCD si se recibe por Bluetooth
          displayMessage("BT:", nuevoMensaje);
          ultimoMensaje = nuevoMensaje;
          lastSource = "BT:";
        }
        ultimoMensaje = nuevoMensaje;
      }
      btIndex = 0;
    }
  }

  // Restaurar último mensaje relevante tras el tiempo de espera
  if (lastDisplayTime > 0 && millis() - lastDisplayTime >= displayDelay) {
    if (ultimoMensaje.length() > 0 && (ultimoMensaje.startsWith("Puntos:") || ultimoMensaje == "Ganaste" || ultimoMensaje == "Perdiste")) {
      displayMessage(lastSource, ultimoMensaje);
    } else {
      lcd.clear();
      lcd.print("Esperando...");
    }
    lastDisplayTime = 0;
  }
}

// Función para mostrar mensaje en LCD
void displayMessage(String source, String mensaje) {
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print(source);
  lcd.setCursor(0, 1);
  lcd.print(mensaje.substring(0, 16)); // Asegurar que quepa en 16 caracteres
  lastDisplayTime = millis();
}