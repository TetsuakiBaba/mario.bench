/**
 * NEON CHIP RUNNER - Arduino Controller Example
 * 
 * Hardware Setup:
 * - A0: Connect to Joystick X-axis analog output.
 * - D6: Connect to Jump Button.
 * 
 * Behavior:
 * - Joystick (A0) reads 0 ~ 1023.
 *   - 0 ~ 200: Move Right (Output: 0,1,X)
 *   - 800 ~ 1023: Move Left (Output: 1,0,X)
 *   - 201 ~ 799: Stop (Output: 0,0,X)
 * - Jump Button (D6) reads HIGH when pressed (Output: X,X,1).
 *   - Note: If using a simple switch connected to GND without external pull-up,
 *     you can change pinMode(6, INPUT) to pinMode(6, INPUT_PULLUP), and check 
 *     for digitalRead(6) == LOW instead.
 * 
 * Output format printed to Serial (115200 baud):
 *   left,right,jump\n
 *   Example: "0,1,0" (Move right)
 *   Example: "0,0,1" (Jump)
 */

const int JOYSTICK_X_PIN = A0;
const int JUMP_PIN = 6;

void setup() {
  // Initialize Serial Communication at 115200 baud rate
  Serial.begin(115200);
  
  // Set D6 as digital input
  pinMode(JUMP_PIN, INPUT);
}

void loop() {
  // Read inputs
  int xVal = analogRead(JOYSTICK_X_PIN);
  int jumpVal = digitalRead(JUMP_PIN);
  
  int left = 0;
  int right = 0;
  int jump = 0;
  
  // Joystick X-axis decoding
  if (xVal >= 0 && xVal <= 200) {
    right = 1;
  } 
  else if (xVal >= 800 && xVal <= 1023) {
    left = 1;
  }
  
  // Jump Button decoding
  if (jumpVal == HIGH) {
    jump = 1;
  }
  
  // Send CSV payload: "left,right,jump"
  Serial.print(left);
  Serial.print(",");
  Serial.print(right);
  Serial.print(",");
  Serial.println(jump);
  
  // Controlled transmission rate (approx. 30Hz)
  delay(33);
}
