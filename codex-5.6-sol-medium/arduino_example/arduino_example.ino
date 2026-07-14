// Red Cap Adventure controller example
// A0: joystick/potentiometer for left and right
// D6: jump button (HIGH while pressed)

const int MOVE_PIN = A0;
const int JUMP_PIN = 6;

void setup() {
  Serial.begin(115200);
  pinMode(JUMP_PIN, INPUT);
}

void loop() {
  // The project specification intentionally uses analogRead(0).
  const int moveValue = analogRead(0);
  const int jumpValue = digitalRead(6);

  const int moveRight = (moveValue >= 0 && moveValue <= 200) ? 1 : 0;
  const int moveLeft = (moveValue >= 800 && moveValue <= 1023) ? 1 : 0;
  const int jump = (jumpValue == HIGH) ? 1 : 0;

  // CSV format: left,right,jump
  Serial.print(moveLeft);
  Serial.print(",");
  Serial.print(moveRight);
  Serial.print(",");
  Serial.println(jump);

  delay(20);
}
