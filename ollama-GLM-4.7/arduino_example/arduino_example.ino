// Arduino 入力サンプル
// ボーレート: 115200
// CSV形式で left,right,jump を送信

const int leftPin = 2;    // 左移動用ピン
const int rightPin = 3;   // 右移動用ピン
const int jumpPin = 4;    // ジャンプ用ピン

void setup() {
    Serial.begin(115200);
    pinMode(leftPin, INPUT_PULLUP);
    pinMode(rightPin, INPUT_PULLUP);
    pinMode(jumpPin, INPUT_PULLUP);
}

void loop() {
    int left = digitalRead(leftPin) == LOW ? 1 : 0;
    int right = digitalRead(rightPin) == LOW ? 1 : 0;
    int jump = digitalRead(jumpPin) == LOW ? 1 : 0;
    
    Serial.print(left);
    Serial.print(",");
    Serial.print(right);
    Serial.print(",");
    Serial.println(jump);
    
    delay(50); // 20Hzで送信
}