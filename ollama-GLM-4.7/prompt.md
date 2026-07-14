# Prompt

p5.js でマリオ風の横スクロールアクションゲームを作成してください。

## ファイル

- `index.html`: p5.js と `https://cdn.jsdelivr.net/gh/TetsuakiBaba/p5.serial@main/p5.serial.js` を読み込む
- `sketch.js`: ゲーム本体
- `arduino_example/arduino_example.ino`: Arduino 入力サンプル

## ゲーム仕様

- プレイヤーは赤いキャラクター
- 左右キーまたはシリアル入力で左右移動
- スペース / ↑ またはシリアル入力でジャンプ
- コイン取得で +100
- 敵を上から踏むと倒して +200
- 敵に横から当たるとゲームオーバー
- 右端の旗に触れるとクリア
- R キーでリスタート
- 画面はスタート、プレイ、クリア、ゲームオーバーを用意する
- スタート画面にタイトル、操作説明、シリアル接続ボタンを表示する
- プレイ画面にスコアとシリアル接続状態を表示する

## シリアル通信

- `TetsuakiBaba/p5.serial` を使う
- ボーレートは `115200`
- Arduino から CSV 形式 `left,right,jump` を送る
- `left/right/jump` は `1` のとき有効
- CSV 値は `.trim()` して数値化し、`=== 1` で判定する
- `serial.begin()` は await せず、`serial.is_opened` を毎フレーム確認して `CONNECTED / DISCONNECTED` を表示する
- Web Serial API 用に、ユーザーが押す「シリアル接続」ボタンから接続を開始する

### サンプルコード
> [!TIP]
> Please check <a href="https://tetsuakibaba.github.io/p5.serial/api/Serial.html" target="_blank">API document page</a> for more detailed. 

#### `Serial()`
Create a new Serial object.
```javascript
let serial = new Serial();
```
#### `Serial.begin(baudrate=9600)`
Open the serial port.
```javascript
serial.begin();
```

#### `Serial.close()`
Close the serial port.
```javascript
serial.close();
```

#### `Serial.gotByte()`
This function is called when a byte is received.
```javascript
serial.gotByte = function(value) {
    console.log(value);
}
```

#### `Serial.gotBytes()`
This function is called when bytes are received.
```javascript
serial.gotBytes = function(values) {
    console.log(values);
}
```

#### `Serial.gotCSV()`
This function is called when a CSV string is received. We recommend using this function when you want to receive multiple values at once.

```javascript
serial.gotCSV = function(values) {
    // if you send println('hello,world') from arduino, values is an array of number. ex) ['hello', 'world']    
    for( v of values){
        console.log(v); // hello, world
    }
}
```

#### `Serial.writeByte()`
Write a byte to the serial port.
```javascript
serial.writeByte(0x01);
```

#### `Serial.writeBytes()`
Write bytes to the serial port.
```javascript
serial.writeBytes([0x01, 0x02, 0x03]);
```

#### `Serial.writeCSV()`
Write a CSV string to the serial port. We recommend using this function when you want to send multiple values at once.
```javascript
serial.writeCSV('hello,world'); // send arduino "hello,world\n"
```


## Arduino
利用するPINはA0とD6です。A0の取得は analogRead(0)で行い、D6の取得は digitalRead(6)で行います。
- A0 で左右移動
- A0 が `0〜200`: 右移動
- A0 が `201〜799`: 停止
- A0 が `800〜1023`: 左移動
- D6 は HIGHの時にジャンプ
- `Serial.println("left,right,jump")` 形式で送信する
