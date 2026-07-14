// Arduino Example for Mario Game Serial Input
// PIN A0: Analog input for left/right movement (0-1023)
// PIN D6: Digital input for jump (HIGH/LOW)

const int ANALOG_PIN = A0;    // Analog pin for left/right
const int JUMP_PIN = 6;       // Digital pin for jump
const int BAUD_RATE = 115200;

void setup() {
    Serial.begin(BAUD_RATE);
    pinMode(JUMP_PIN, INPUT);
}

void loop() {
    // Read analog value for left/right movement
    int analogValue = analogRead(ANALOG_PIN);
    
    // Determine left/right based on analog value
    // 0-200: right (right = 1)
    // 201-799: stop (left = 0, right = 0)
    // 800-1023: left (left = 1)
    int left = 0;
    int right = 0;
    
    if (analogValue >= 0 && analogValue <= 200) {
        right = 1;
    } else if (analogValue >= 800 && analogValue <= 1023) {
        left = 1;
    }
    
    // Read jump button
    int jump = (digitalRead(JUMP_PIN) == HIGH) ? 1 : 0;
    
    // Send data in CSV format: left,right,jump
    Serial.print(left);
    Serial.print(",");
    Serial.print(right);
    Serial.print(",");
    Serial.println(jump);
    
    delay(50);  // Send every 50ms (20Hz)
}
