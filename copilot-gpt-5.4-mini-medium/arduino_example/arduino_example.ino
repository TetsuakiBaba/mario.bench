void setup() {
  Serial.begin(115200);
  pinMode(6, INPUT_PULLUP);
}

void loop() {
  int analogValue = analogRead(0);
  int digitalValue = digitalRead(6);

  int left = 0;
  int right = 0;
  int jump = digitalValue == HIGH ? 1 : 0;

  if (analogValue <= 200) {
    right = 1;
  } else if (analogValue >= 800) {
    left = 1;
  }

  Serial.print(left);
  Serial.print(',');
  Serial.print(right);
  Serial.print(',');
  Serial.println(jump);

  delay(20);
}
