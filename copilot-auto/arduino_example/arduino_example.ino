const int PIN_ANALOG = A0;
const int PIN_JUMP = 6;

void setup() {
  pinMode(PIN_JUMP, INPUT);
  Serial.begin(115200);
}

void loop() {
  int analogValue = analogRead(0);
  int jumpValue = digitalRead(PIN_JUMP);

  int left = 0;
  int right = 0;
  int jump = 0;

  if (analogValue >= 0 && analogValue <= 200) {
    right = 1;
  } else if (analogValue >= 800 && analogValue <= 1023) {
    left = 1;
  }

  if (jumpValue == HIGH) {
    jump = 1;
  }

  Serial.print(left);
  Serial.print(",");
  Serial.print(right);
  Serial.print(",");
  Serial.println(jump);

  delay(16);
}
