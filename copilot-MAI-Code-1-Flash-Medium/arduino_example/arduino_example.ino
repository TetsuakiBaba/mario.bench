const int SENSOR_PIN = A0;
const int JUMP_PIN = 6;

void setup() {
  pinMode(JUMP_PIN, INPUT);
  Serial.begin(115200);
}

void loop() {
  int sensorValue = analogRead(SENSOR_PIN);
  int jumpValue = digitalRead(JUMP_PIN) == HIGH ? 1 : 0;

  int left = 0;
  int right = 0;

  if (sensorValue <= 200) {
    right = 1;
  } else if (sensorValue >= 800) {
    left = 1;
  }

  Serial.print(left);
  Serial.print(',');
  Serial.print(right);
  Serial.print(',');
  Serial.println(jumpValue);

  delay(20);
}
