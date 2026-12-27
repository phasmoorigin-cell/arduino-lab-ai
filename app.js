const $=s=>document.querySelector(s), $$=s=>document.querySelectorAll(s);
const examples={
blink:`// Встроенный светодиод на Arduino Uno (D13)
void setup() {
  pinMode(LED_BUILTIN, OUTPUT);
}
void loop() {
  digitalWrite(LED_BUILTIN, HIGH);
  delay(1000);
  digitalWrite(LED_BUILTIN, LOW);
  delay(1000);
}`,
external:`// Внешний LED на D8 через резистор 220–330 Ом
const int ledPin = 8;
void setup() {
  pinMode(ledPin, OUTPUT);
}
void loop() {
  digitalWrite(ledPin, HIGH);
  delay(500);
  digitalWrite(ledPin, LOW);
  delay(500);
}`,
button:`// Кнопка между D2 и GND, LED на D13
const int buttonPin = 2;
const int ledPin = 13;
void setup() {
  pinMode(buttonPin, INPUT_PULLUP);
  pinMode(ledPin, OUTPUT);
}
void loop() {
  int pressed = digitalRead(buttonPin) == LOW;
  digitalWrite(ledPin, pressed ? HIGH : LOW);
}`
};
let saved=localStorage.getItem('arduinoSketch');$('#editor').value=saved||examples.blink;
$('#editor').addEventListener('input',()=>{localStorage.setItem('arduinoSketch',$('#editor').value);$('#saveState').textContent='Скетч сохранён'});
function go(id){$$('.page').forEach(p=>p.classList.toggle('active',p.id===id));$$('.tab').forEach(t=>t.classList.toggle('active',t.dataset.tab===id));window.scrollTo(0,0)}
$$('.tab').forEach(b=>b.onclick=()=>go(b.dataset.tab));$$('[data-go]').forEach(b=>b.onclick=()=>go(b.dataset.go));
$('#loadExample').onclick=()=>{$('#editor').value=examples[$('#exampleSelect').value];$('#editor').dispatchEvent(new Event('input'))};
$('#resetCode').onclick=()=>{$('#editor').value=examples.blink;$('#editor').dispatchEvent(new Event('input'))};
$('#copyCode').onclick=async()=>{try{await navigator.clipboard.writeText($('#editor').value);$('#codeOutput').textContent='Код скопирован.'}catch(e){$('#codeOutput').textContent='Выдели код вручную и скопируй.'}};
function lint(c){let errs=[];if(!/void\s+setup\s*\(/.test(c))errs.push('Не найдена функция setup().');if(!/void\s+loop\s*\(/.test(c))errs.push('Не найдена функция loop().');let opens=(c.match(/{/g)||[]).length,closes=(c.match(/}/g)||[]).length;if(opens!==closes)errs.push('Количество открывающих и закрывающих фигурных скобок не совпадает.');if(/digitalWrite\s*\(/.test(c)&&!/pinMode\s*\(/.test(c))errs.push('Есть digitalWrite(), но не найден pinMode().');if(/delay\s*\(\s*0\s*\)/.test(c))errs.push('delay(0) не создаёт заметной паузы.');return errs}
$('#checkCode').onclick=()=>{let e=lint($('#editor').value);$('#codeOutput').textContent=e.length?'Найденные замечания:\n• '+e.join('\n• '):'Базовая проверка пройдена: setup(), loop() и скобки выглядят корректно. Это не компиляция — перед загрузкой проверь скетч в Arduino IDE.'};
const lessons=[
['Пины и сигналы','Разница между INPUT, OUTPUT, HIGH и LOW.','pinMode(13, OUTPUT); настраивает цифровой пин 13 как выход. digitalWrite(13, HIGH); устанавливает высокий логический уровень.'],
['Светодиод и резистор','Собираем простую последовательную цепь.','Подключи D8 → резистор 220–330 Ω → анод LED, катод LED → GND. Резистор ограничивает ток.'],
['Кнопка INPUT_PULLUP','Читаем нажатие без внешнего резистора.','Кнопка соединяет D2 с GND. При INPUT_PULLUP ненажатая кнопка обычно читается как HIGH, нажатая — LOW.'],
['Аналоговые датчики','Читаем напряжение на A0.','На Uno analogRead(A0) возвращает значение 0–1023. Для преобразования в напряжение используй значение опорного напряжения платы.'],
['Serial Monitor','Отправляем данные в монитор порта.','Serial.begin(9600); запускает последовательную связь. Serial.println(value); печатает значение.'],
['Мини-проект','Кнопка управляет светодиодом.','Соедини кнопку D2–GND и LED D13–GND через резистор. Используй INPUT_PULLUP и digitalWrite().']];
const progress=JSON.parse(localStorage.getItem('lessonDone')||'[]');
function renderLessons(){$('#lessonList').innerHTML='';lessons.forEach((l,i)=>{let d=document.createElement('div');d.className='lesson';d.innerHTML=`<span class="number">${progress.includes(i)?'✓':i+1}</span><div><b>${l[0]}</b><small>${l[1]}</small></div><button class="textbtn">Открыть →</button>`;d.querySelector('button').onclick=()=>{let box=$('#lessonDetail');box.classList.remove('hidden');box.innerHTML=`<h3>Урок ${i+1}. ${l[0]}</h3><p>${l[1]}</p><div class="hint">${l[2]}</div><button class="primary" id="markLesson">${progress.includes(i)?'Пройдено ✓':'Отметить пройденным'}</button>`;$('#markLesson').onclick=()=>{if(!progress.includes(i))progress.push(i);localStorage.setItem('lessonDone',JSON.stringify(progress));renderLessons();box.classList.add('hidden')}};$('#lessonList').append(d)})}renderLessons();
const components={led:[],resistor:[],button:[],buzzer:[]};let nextId=1,wires=[],running=false,timer=null,simTime=0,buttonDown=false;
const pins=['D13','D8','D7','D2','5V','GND','A0'];
function refreshParts(){let all=[];Object.entries(components).forEach(([type,arr])=>arr.forEach(c=>all.push({type,...c})));$('#components').innerHTML='';all.forEach(c=>{let el=document.createElement('div');el.className='component';el.id='part'+c.id;el.innerHTML=`${({led:'🔴 LED',resistor:'▰ Резистор',button:'🔘 Кнопка',buzzer:'🔊 Зуммер'})[c.type]} <small>${c.name}</small>`;$('#components').append(el)});let opts=pins.slice();all.forEach(c=>{if(c.type==='led'){opts.push(c.name+' анод',c.name+' катод')}else if(c.type==='resistor')opts.push(c.name+' A',c.name+' B');else if(c.type==='button')opts.push(c.name+' A',c.name+' B');else opts.push(c.name+' +',c.name+' −')});['#wireFrom','#wireTo'].forEach(sel=>{let old=$(sel).value;$(sel).innerHTML=opts.map(x=>`<option>${x}</option>`).join('');if(opts.includes(old))$(sel).value=old});renderWires()}
function addComp(type){let n=nextId++,name=({led:'LED',resistor:'R',button:'SW',buzzer:'BZ'})[type]+n;components[type].push({id:n,name});refreshParts()}
$$('[data-add]').forEach(b=>b.onclick=()=>addComp(b.dataset.add));
function renderWires(){$('#wireList').innerHTML='';wires.forEach((w,i)=>{let d=document.createElement('div');d.className='wire';d.innerHTML=`<span>${w[0]} → ${w[1]}</span><button data-remove="${i}">×</button>`;d.querySelector('button').onclick=()=>{wires.splice(i,1);renderWires()};$('#wireList').append(d)})}
$('#addWire').onclick=()=>{let a=$('#wireFrom').value,b=$('#wireTo').value;if(a===b)return;wires.push([a,b]);renderWires();$('#simStatus').textContent='Провод добавлен. Проверь всю цепь перед запуском.'};
function resetCircuit(){Object.keys(components).forEach(k=>components[k]=[]);wires=[];nextId=1;refreshParts();stopSim();$('#simStatus').textContent='Схема сброшена.'}
$('#resetCircuit').onclick=resetCircuit;refreshParts();
function wireText(){return wires.map(w=>w.join(' ')).join(' | ').toLowerCase()}
function circuitCheck(pin){let t=wireText();let hasLed=components.led.length>0,hasR=components.resistor.length>0,hasGround=t.includes('gnd'),hasPin=t.includes(pin.toLowerCase()),ledName=components.led[0]?.name.toLowerCase()||'';let ledConnected=ledName&&t.includes(ledName);return {ok:hasLed&&hasR&&hasGround&&hasPin&&ledConnected,hasLed,hasR,hasGround,hasPin,ledConnected}}
function setLed(on){$('#ledVisual').classList.toggle('on',on);$('#ledState').textContent='LED: '+(on?'горит':'выключен');let led=components.led[0];if(led)$('#part'+led.id)?.classList.toggle('on',on)}
let simEvents=[],eventIndex=0,ledOn=false;
function parseProgram(){let c=$('#editor').value;let pin=13;let m=c.match(/(?:LED_BUILTIN|ledPin)\s*[,=]\s*(\d+)/)||c.match(/pinMode\s*\(\s*(\d+)/);if(m)pin=Number(m[1]);let delayMatches=[...c.matchAll(/delay\s*\(\s*(\d+)\s*\)/g)].map(x=>Number(x[1]));let d=delayMatches[0]||1000;let hasDigital=/digitalWrite\s*\([^,]+,\s*HIGH\s*\)/.test(c)&&/digitalWrite\s*\([^,]+,\s*LOW\s*\)/.test(c);let buttonMode=/INPUT_PULLUP/.test(c)&&/digitalRead/.test(c);return {pin,d,hasDigital,buttonMode,source:c}}
function runOne(){let p=parseProgram();if(p.buttonMode){let on=buttonDown;setLed(on);$('#simStatus').textContent='Симуляция кнопки: '+(on?'нажата — LED включён':'отпущена — LED выключен')+'.';return}
let check=circuitCheck('D'+p.pin);let builtIn=p.pin===13&&components.led.length===0;
if(!builtIn&&!check.ok){$('#simStatus').textContent=`Не могу подтвердить цепь для D${p.pin}. Нужны LED, резистор, GND и соединения с D${p.pin}. Для быстрой демонстрации встроенного LED используй пример Blink.`;return}
if(!p.hasDigital){$('#simStatus').textContent='В скетче не найдена пара digitalWrite(..., HIGH/LOW). Попробуй пример Blink.';return}
ledOn=!ledOn;setLed(ledOn);simTime+=p.d;$('#simStatus').textContent=`Симуляция запущена · виртуальное время ${simTime/1000}s · D${p.pin} = ${ledOn?'HIGH':'LOW'} · задержка ${p.d} ms.`}
function stopSim(){running=false;if(timer)clearInterval(timer);timer=null;$('#simStatus').textContent='Симуляция остановлена.'}
$('#startSim').onclick=()=>{stopSim();running=true;simTime=0;ledOn=false;runOne();timer=setInterval(()=>{if(running)runOne()},Math.max(250,parseProgram().d));$('#simStatus').textContent='Симуляция выполняется. '+$('#simStatus').textContent};
$('#stopSim').onclick=stopSim;$('#stepSim').onclick=()=>{stopSim();runOne()};$('#pressButton').onclick=()=>{buttonDown=!buttonDown;$('#pressButton').textContent=buttonDown?'Отпустить виртуальную кнопку':'Нажать виртуальную кнопку';if(/INPUT_PULLUP/.test($('#editor').value))runOne();else $('#simStatus').textContent='Кнопка переключена. Загрузи пример «Кнопка управляет LED» для реакции.'};
function libData(){return [
['Servo','Сервоприводы','Servo.h','Servo motor; motor.attach(9); motor.write(90);','Поворот серво в заданный угол.'],
['LiquidCrystal','LCD 16×2 с параллельным интерфейсом','LiquidCrystal.h','#include <LiquidCrystal.h>','Вывод текста на совместимый LCD.'],
['Adafruit NeoPixel','Адресные RGB-светодиоды','Adafruit_NeoPixel.h','#include <Adafruit_NeoPixel.h>','Управление лентами WS2812/NeoPixel.'],
['DHT sensor library','Температура и влажность DHT11/DHT22','DHT.h','#include <DHT.h>','Считывание данных с датчиков семейства DHT.'],
['Wire','Шина I²C','Wire.h','#include <Wire.h>','Обмен данными с I²C-устройствами.'],
['SPI','Шина SPI','SPI.h','#include <SPI.h>','Высокоскоростной обмен с периферией.'],
['MFRC522','RFID RC522','MFRC522.h','#include <MFRC522.h>','Чтение RFID-карт и меток.'],
['OneWire','Датчики OneWire, например DS18B20','OneWire.h','#include <OneWire.h>','Обмен данными по однопроводной шине.'],
['Stepper','Шаговые двигатели','Stepper.h','#include <Stepper.h>','Базовое управление шаговым двигателем.'],
['LiquidCrystal_I2C','I²C LCD-дисплеи','LiquidCrystal_I2C.h','#include <LiquidCrystal_I2C.h>','Управление дисплеем через I²C-переходник.']
]}
function renderLibs(){let q=$('#libSearch').value.toLowerCase();$('#libList').innerHTML='';libData().filter(x=>x.join(' ').toLowerCase().includes(q)).forEach(x=>{let d=document.createElement('div');d.className='panel';d.innerHTML=`<div class="panelhead"><b>${x[0]}</b><button class="textbtn">Подробнее ↓</button></div><p class="muted">${x[1]}</p><div class="libmore hidden"><div class="hint">${x[4]}<br><code>${x[3]}</code></div><small>Установи через Library Manager в Arduino IDE. Проверь совместимость библиотеки с платой и версию API.</small></div>`;d.querySelector('button').onclick=()=>d.querySelector('.libmore').classList.toggle('hidden');$('#libList').append(d)})}
$('#libSearch').oninput=renderLibs;renderLibs();
function localAnswer(q){let s=q.toLowerCase();if(s.includes('pinmode'))return 'pinMode(pin, mode) задаёт режим цифрового пина. Примеры: pinMode(13, OUTPUT) — выход; pinMode(2, INPUT_PULLUP) — вход с внутренней подтяжкой. При INPUT_PULLUP кнопка между пином и GND читается как LOW при нажатии.';
if(s.includes('не мига')||s.includes('не работает')||s.includes('ошиб'))return 'Проверь по порядку:\n1. Выбрана правильная плата и порт в Arduino IDE.\n2. LED подключён правильной полярностью: длинная ножка — анод.\n3. Есть последовательный резистор 220–330 Ω.\n4. GND платы соединён с общей землёй схемы.\n5. Номер пина в коде совпадает с подключением.\nПришли полный текст ошибки и скетч — разберём точнее.';
if(s.includes('servo')||s.includes('серв'))return 'Для сервопривода используй Servo.h:\n#include <Servo.h>\nServo motor;\nvoid setup(){ motor.attach(9); }\nvoid loop(){ motor.write(90); }\nПроверь питание серво: отдельный источник может быть необходим. Обязательно объедини GND источника и GND Arduino.';
if(s.includes('analogread')||s.includes('аналог'))return 'На Arduino Uno analogRead(A0) обычно возвращает 0–1023. Это цифровое представление измеренного напряжения относительно опорного уровня (обычно около 5 В на классическом Uno).';
if(s.includes('библиотек'))return 'В Arduino IDE открой Sketch → Include Library → Manage Libraries (или Library Manager). Найди библиотеку, проверь автора и совместимость, нажми Install. Затем добавь #include <LibraryName.h>.';
if(s.includes('резистор'))return 'Резистор ограничивает ток. Для обычного LED с Arduino Uno часто используют 220–330 Ω. Включай его последовательно со светодиодом, а не параллельно.';
return 'Опиши задачу подробнее: какая плата, какой компонент, как подключён и что происходит? Для отладки пришли скетч целиком и точный текст ошибки. Сейчас я работаю как локальный учебный помощник; подключение облачной модели возможно через твой backend.'}
const chat=$('#chat');function addMsg(text,cls){let d=document.createElement('div');d.className='bubble '+cls;d.textContent=text;chat.append(d);chat.scrollTop=chat.scrollHeight}
$$('[data-question]').forEach(b=>b.onclick=()=>{$('#question').value=b.dataset.question;$('#question').focus()});
$('#saveEndpoint').onclick=()=>{localStorage.setItem('arduinoAIEndpoint',$('#aiEndpoint').value.trim());$('#codeOutput').textContent='';addMsg('Адрес AI-сервера сохранён на этом устройстве.','bot')};
$('#aiEndpoint').value=localStorage.getItem('arduinoAIEndpoint')||'';
$('#ask').onclick=async()=>{let q=$('#question').value.trim();if(!q)return;addMsg(q,'user');$('#question').value='';let endpoint=localStorage.getItem('arduinoAIEndpoint');if(endpoint){addMsg('Подключаюсь к AI-серверу…','bot');let last=chat.lastElementChild;try{let r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:q,code:$('#editor').value})});if(!r.ok)throw Error('HTTP '+r.status);let data=await r.json();last.textContent=data.reply||data.output||'Сервер ответил без поля reply.'}catch(e){last.textContent='Не удалось связаться с AI-сервером: '+e.message+'. Проверь адрес, HTTPS и CORS.'}}else addMsg(localAnswer(q),'bot')};
$('#question').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();$('#ask').click()}});
if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));