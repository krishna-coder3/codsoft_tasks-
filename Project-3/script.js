// ---------- 1. Grab elements ----------
var currentEl = document.getElementById("current");
var historyEl = document.getElementById("history");
var keys = document.querySelectorAll(".key");

// ---------- 2. Calculator state ----------
var currentValue = "0";      // the number on screen (kept as text)
var previousValue = null;    // the first number, saved when an operator is pressed
var operator = null;         // "+", "-", "*" or "/"
var waitingForSecond = false; // true right after an operator: next digit starts a new number
var justEvaluated = false;   // true right after "=": next digit starts a fresh calculation
var hasError = false;

var SYMBOLS = { "+": "+", "-": "\u2212", "*": "\u00D7", "/": "\u00F7" };
var MAX_DIGITS = 15;

// ---------- 3. The maths ----------
function calculate(a, op, b) {
  a = parseFloat(a);
  b = parseFloat(b);

  if (op === "+") {
    return a + b;
  } else if (op === "-") {
    return a - b;
  } else if (op === "*") {
    return a * b;
  } else if (op === "/") {
    if (b === 0) {
      return null; // can't divide by zero
    }
    return a / b;
  }
  return b;
}

// Tidies results: 0.1 + 0.2 = 0.30000000000000004 -> 0.3
function formatResult(n) {
  return String(parseFloat(n.toPrecision(12)));
}

// ---------- 4. Update the screen ----------
function updateDisplay() {
  currentEl.textContent = currentValue;

  if (operator !== null && previousValue !== null) {
    historyEl.textContent = previousValue + " " + SYMBOLS[operator];
  } else if (!justEvaluated) {
    historyEl.textContent = "";
  }

  // Loop over the buttons and highlight the operator being used
  for (var i = 0; i < keys.length; i++) {
    if (keys[i].dataset.action === "operator") {
      var isActive = waitingForSecond && keys[i].dataset.value === operator;
      keys[i].classList.toggle("active", isActive);
    }
  }
}

function showError() {
  currentValue = "Can't divide by 0";
  previousValue = null;
  operator = null;
  waitingForSecond = false;
  justEvaluated = false;
  hasError = true;
  historyEl.textContent = "";
  updateDisplay();
}

// ---------- 5. Button actions ----------
function clearAll() {
  currentValue = "0";
  previousValue = null;
  operator = null;
  waitingForSecond = false;
  justEvaluated = false;
  hasError = false;
  historyEl.textContent = "";
  updateDisplay();
}

function inputNumber(digit) {
  if (hasError) { clearAll(); }

  if (waitingForSecond || justEvaluated) {
    currentValue = digit;          // start a new number
    waitingForSecond = false;
    justEvaluated = false;
  } else if (currentValue === "0") {
    currentValue = digit;          // replace the leading zero
  } else if (currentValue.replace("-", "").replace(".", "").length < MAX_DIGITS) {
    currentValue += digit;
  }
  updateDisplay();
}

function inputDecimal() {
  if (hasError) { clearAll(); }

  if (waitingForSecond || justEvaluated) {
    currentValue = "0.";
    waitingForSecond = false;
    justEvaluated = false;
  } else if (currentValue.indexOf(".") === -1) {
    currentValue += ".";
  }
  updateDisplay();
}

function chooseOperator(op) {
  if (hasError) { return; }

  if (operator !== null && waitingForSecond) {
    // user changed their mind: 5 + then × -> just swap the operator
    operator = op;
  } else {
    if (operator !== null && previousValue !== null) {
      // chain: 2 + 3 + ... works out 2 + 3 first
      var result = calculate(previousValue, operator, currentValue);
      if (result === null) { showError(); return; }
      currentValue = formatResult(result);
    }
    previousValue = currentValue;
    operator = op;
    waitingForSecond = true;
  }
  justEvaluated = false;
  updateDisplay();
}

function evaluate() {
  if (hasError || operator === null || previousValue === null) { return; }

  var result = calculate(previousValue, operator, currentValue);
  if (result === null) { showError(); return; }

  historyEl.textContent = previousValue + " " + SYMBOLS[operator] + " " + currentValue + " =";
  currentValue = formatResult(result);
  previousValue = null;
  operator = null;
  waitingForSecond = false;
  justEvaluated = true;
  updateDisplay();
}

function deleteLast() {
  if (hasError) { clearAll(); return; }
  if (justEvaluated || waitingForSecond) { return; }

  if (currentValue.length > 1) {
    currentValue = currentValue.slice(0, -1);
  } else {
    currentValue = "0";
  }
  updateDisplay();
}

function percent() {
  if (hasError) { return; }
  currentValue = formatResult(parseFloat(currentValue) / 100);
  updateDisplay();
}

// ---------- 6. Event listeners (a loop attaches one to every button) ----------
for (var i = 0; i < keys.length; i++) {
  keys[i].addEventListener("click", function (event) {
    var action = event.currentTarget.dataset.action;
    var value = event.currentTarget.dataset.value;

    if (action === "number") {
      inputNumber(value);
    } else if (action === "decimal") {
      inputDecimal();
    } else if (action === "operator") {
      chooseOperator(value);
    } else if (action === "equals") {
      evaluate();
    } else if (action === "clear") {
      clearAll();
    } else if (action === "delete") {
      deleteLast();
    } else if (action === "percent") {
      percent();
    }
  });
}

// Keyboard support
document.addEventListener("keydown", function (event) {
  var key = event.key;

  if (key >= "0" && key <= "9") {
    inputNumber(key);
  } else if (key === ".") {
    inputDecimal();
  } else if (key === "+" || key === "-" || key === "*" || key === "/") {
    event.preventDefault(); // stops "/" opening quick-find in some browsers
    chooseOperator(key);
  } else if (key === "Enter" || key === "=") {
    event.preventDefault();
    evaluate();
  } else if (key === "Backspace") {
    deleteLast();
  } else if (key === "Escape") {
    clearAll();
  } else if (key === "%") {
    percent();
  }
});

updateDisplay();
