/**
 * Elegance Calc - Javascript Logic
 * Author: Antigravity AI
 */

document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const container = document.querySelector('.calculator-container');
    const modeButtons = document.querySelectorAll('.mode-btn');
    const themeToggleBtn = document.getElementById('theme-toggle');
    const historyToggleBtn = document.getElementById('history-toggle');
    const historySidebar = document.getElementById('history-sidebar');
    const historyList = document.getElementById('history-list');
    const historyClearBtn = document.getElementById('history-clear-btn');

    const displayValue = document.getElementById('display-value');
    const expressionDisplay = document.getElementById('expression');

    // Grid pads
    const standardPad = document.getElementById('standard-pad');
    const scientificPad = document.getElementById('scientific-pad');
    const converterPanel = document.getElementById('converter-panel');

    // State Variables
    let currentMode = 'standard'; // 'standard', 'scientific', 'converter'
    let currentInput = '0';
    let currentExpression = '';
    let isCalculationDone = false;
    let history = JSON.parse(localStorage.getItem('calc_history')) || [];

    // Initialize Application
    initApp();

    function initApp() {
        // Theme init
        const savedTheme = localStorage.getItem('calc_theme') || 'dark';
        document.documentElement.setAttribute('data-theme', savedTheme);

        // History init
        renderHistory();

        // Event Listeners for Modes
        modeButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                const targetMode = btn.getAttribute('data-mode');
                switchMode(targetMode);
            });
        });

        // Event Listeners for Theme & History Drawer
        themeToggleBtn.addEventListener('click', toggleTheme);
        historyToggleBtn.addEventListener('click', toggleHistorySidebar);
        historyClearBtn.addEventListener('click', clearHistory);

        // Click outside history sidebar to close
        document.addEventListener('click', (e) => {
            if (!historySidebar.contains(e.target) &&
                !historyToggleBtn.contains(e.target) &&
                historySidebar.classList.contains('open')) {
                historySidebar.classList.remove('open');
            }
        });

        // Keyboard handler
        document.addEventListener('keydown', handleKeyboardInput);

        // Calculator Buttons Listener
        setupCalculatorPad();

        // Unit Converter init
        setupUnitConverter();
    }

    /* ==========================================================================
       THEME MANAGEMENT
       ========================================================================== */
    function toggleTheme() {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('calc_theme', newTheme);
    }

    /* ==========================================================================
       SIDEBAR & NAVIGATION
       ========================================================================== */
    function toggleHistorySidebar() {
        historySidebar.classList.toggle('open');
    }

    function switchMode(mode) {
        currentMode = mode;

        // Update navigation active button
        modeButtons.forEach(btn => {
            if (btn.getAttribute('data-mode') === mode) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });

        // Update container classes
        container.classList.remove('scientific-mode', 'converter-mode');
        if (mode === 'scientific') {
            container.classList.add('scientific-mode');
        } else if (mode === 'converter') {
            container.classList.add('converter-mode');
            // Recalculate converter fields upon entry
            runConversion();
        }

        // Reset displays on mode changes to keep it clean
        clearAll();
    }

    /* ==========================================================================
       KEYBOARD INTERACTION
       ========================================================================== */
    function handleKeyboardInput(e) {
        if (currentMode === 'converter') return; // Let user type in inputs

        const key = e.key;

        // Prevent space bar default scrolling
        if (key === ' ') {
            e.preventDefault();
            return;
        }

        if (/[0-9.]/.test(key)) {
            appendValue(key);
        } else if (key === '+') {
            handleOperator('+');
        } else if (key === '-') {
            handleOperator('-');
        } else if (key === '*') {
            handleOperator('×');
        } else if (key === '/') {
            e.preventDefault();
            handleOperator('÷');
        } else if (key === '%') {
            handleOperator('%');
        } else if (key === 'Enter' || key === '=') {
            e.preventDefault();
            evaluateExpression();
        } else if (key === 'Backspace') {
            backspace();
        } else if (key === 'Escape' || key === 'Delete') {
            clearAll();
        } else if (key === '(') {
            appendFunction('open-paren');
        } else if (key === ')') {
            appendFunction('close-paren');
        } else if (key === '^') {
            appendFunction('pow');
        }
    }

    /* ==========================================================================
       CALCULATOR ENGINE
       ========================================================================== */
    function setupCalculatorPad() {
        // Standard Grid buttons
        standardPad.addEventListener('click', (e) => {
            const btn = e.target.closest('button');
            if (!btn) return;

            const val = btn.getAttribute('data-val');
            const action = btn.getAttribute('data-action');

            if (val !== null) {
                appendValue(val);
            } else if (action) {
                handleAction(action, btn.innerText);
            }
        });

        // Scientific Grid buttons
        scientificPad.addEventListener('click', (e) => {
            const btn = e.target.closest('button');
            if (!btn) return;

            const val = btn.getAttribute('data-val');
            const action = btn.getAttribute('data-action');

            if (val !== null) {
                appendValue(val);
            } else if (action) {
                handleAction(action, btn.innerText);
            }
        });
    }

    function appendValue(val) {
        if (isCalculationDone) {
            currentInput = '';
            isCalculationDone = false;
        }

        if (currentInput === '0' && val !== '.') {
            currentInput = val;
        } else {
            // Prevent multiple decimal points in a single number
            if (val === '.' && currentInput.includes('.')) {
                // Find index of last operator to see if current typed number already has decimal
                const lastNum = currentInput.split(/[\+\−\×\÷\%\^\(\)]/).pop();
                if (lastNum.includes('.')) return;
            }
            currentInput += val;
        }

        updateDisplay();
    }

    function handleOperator(op) {
        if (isCalculationDone) {
            isCalculationDone = false;
        }

        // If currentInput ends with an operator, replace it
        const lastChar = currentInput.trim().slice(-1);
        const operators = ['+', '−', '×', '÷', '%', '^'];

        // Translate mathematical symbols to match
        let formattedOp = op === '-' ? '−' : op === '*' ? '×' : op === '/' ? '÷' : op;

        if (operators.includes(lastChar) && currentInput.length > 0) {
            currentInput = currentInput.trim().slice(0, -1) + formattedOp;
        } else {
            // If empty, allow minus for negative numbers
            if (currentInput === '0' && formattedOp === '−') {
                currentInput = '-';
            } else {
                currentInput += formattedOp;
            }
        }
        updateDisplay();
    }

    function handleAction(action, label) {
        switch (action) {
            case 'clear':
                clearAll();
                break;
            case 'backspace':
                backspace();
                break;
            case 'equals':
                evaluateExpression();
                break;
            case 'negate':
                negateValue();
                break;
            default:
                appendFunction(action, label);
                break;
        }
    }

    function negateValue() {
        // Toggle negative sign of current typed number
        if (currentInput === '0' || currentInput === 'Error') return;

        if (currentInput.startsWith('-')) {
            currentInput = currentInput.substring(1);
        } else {
            currentInput = '-' + currentInput;
        }
        updateDisplay();
    }

    function appendFunction(action, label) {
        if (isCalculationDone) {
            isCalculationDone = false;
        }

        if (currentInput === '0') {
            currentInput = '';
        }

        switch (action) {
            case 'sin':
                currentInput += 'sin(';
                break;
            case 'cos':
                currentInput += 'cos(';
                break;
            case 'tan':
                currentInput += 'tan(';
                break;
            case 'pow':
                currentInput += '^';
                break;
            case 'sqrt':
                currentInput += 'sqrt(';
                break;
            case 'log':
                currentInput += 'log(';
                break;
            case 'ln':
                currentInput += 'ln(';
                break;
            case 'exp':
                currentInput += 'exp(';
                break;
            case 'pi':
                currentInput += 'π';
                break;
            case 'e':
                currentInput += 'e';
                break;
            case 'open-paren':
                currentInput += '(';
                break;
            case 'close-paren':
                currentInput += ')';
                break;
            case 'modulo':
                currentInput += '%';
                break;
            case 'divide':
                currentInput += '÷';
                break;
            case 'multiply':
                currentInput += '×';
                break;
            case 'add':
                currentInput += '+';
                break;
            case 'subtract':
                currentInput += '−';
                break;
        }
        updateDisplay();
    }

    function clearAll() {
        currentInput = '0';
        currentExpression = '';
        isCalculationDone = false;
        updateDisplay();
    }

    function backspace() {
        if (isCalculationDone) {
            clearAll();
            return;
        }

        if (currentInput.length <= 1) {
            currentInput = '0';
        } else {
            // Check if deleting a multi-char function name like sin(, cos(, sqrt(, etc.
            const matches = ['sin(', 'cos(', 'tan(', 'sqrt(', 'log(', 'exp(', 'ln('];
            let found = false;

            for (let f of matches) {
                if (currentInput.endsWith(f)) {
                    currentInput = currentInput.slice(0, -f.length);
                    found = true;
                    break;
                }
            }

            if (!found) {
                currentInput = currentInput.slice(0, -1);
            }
        }
        updateDisplay();
    }

    function updateDisplay() {
        // Handle font size scaling for long display values
        displayValue.classList.remove('long-text', 'extra-long-text');
        if (currentInput.length > 18) {
            displayValue.classList.add('extra-long-text');
        } else if (currentInput.length > 12) {
            displayValue.classList.add('long-text');
        }

        displayValue.innerText = currentInput;
        expressionDisplay.innerText = currentExpression;
    }

    function evaluateExpression() {
        if (currentInput === '0' || currentInput === 'Error') return;

        let rawExpression = currentInput;

        // Save input pattern for history display
        const historyExpr = currentInput;

        try {
            // Pre-process expression for JavaScript evaluation
            // 1. Replace operators
            rawExpression = rawExpression.replace(/−/g, '-');
            rawExpression = rawExpression.replace(/×/g, '*');
            rawExpression = rawExpression.replace(/÷/g, '/');
            rawExpression = rawExpression.replace(/π/g, 'Math.PI');
            rawExpression = rawExpression.replace(/e/g, 'Math.E');

            // 2. Trigonometric functions (Using Degrees as Default)
            rawExpression = rawExpression.replace(/sin\(([^)]+)\)/g, 'Math.sin(($1) * Math.PI / 180)');
            rawExpression = rawExpression.replace(/cos\(([^)]+)\)/g, 'Math.cos(($1) * Math.PI / 180)');
            rawExpression = rawExpression.replace(/tan\(([^)]+)\)/g, 'Math.tan(($1) * Math.PI / 180)');

            // 3. Mathematical Functions
            rawExpression = rawExpression.replace(/sqrt\(([^)]+)\)/g, 'Math.sqrt($1)');
            rawExpression = rawExpression.replace(/log\(([^)]+)\)/g, 'Math.log10($1)');
            rawExpression = rawExpression.replace(/ln\(([^)]+)\)/g, 'Math.log($1)');
            rawExpression = rawExpression.replace(/exp\(([^)]+)\)/g, 'Math.exp($1)');

            // 4. Power/Exponentation (x^y)
            rawExpression = rawExpression.replace(/\^/g, '**');

            // Handle implicit multiplications (like 2π, 2(3+2), etc.)
            // Note: Keep parser simple but robust enough for basic implicit math.
            rawExpression = rawExpression.replace(/(\d)(Math\.PI|Math\.E)/g, '$1*$2');
            rawExpression = rawExpression.replace(/(\d)\(/g, '$1*(');
            rawExpression = rawExpression.replace(/\)(\d)/g, ')*$1');

            // Automatic parenthesis closing
            let openParenCount = (rawExpression.match(/\(/g) || []).length;
            let closeParenCount = (rawExpression.match(/\)/g) || []).length;
            while (openParenCount > closeParenCount) {
                rawExpression += ')';
                closeParenCount++;
            }

            // Secure Math calculation (uses Function instead of eval to isolate scope)
            let result = new Function(`return (${rawExpression})`)();

            // Validate Result
            if (result === undefined || isNaN(result)) {
                throw new Error('NaN Result');
            }
            if (!isFinite(result)) {
                currentInput = 'Error';
                currentExpression = historyExpr + ' =';
                isCalculationDone = true;
                updateDisplay();
                return;
            }

            // Format result (prevent floating point precision errors like 0.1+0.2)
            result = formatResult(result);

            // Update state
            currentExpression = historyExpr + ' =';
            currentInput = result.toString();
            isCalculationDone = true;

            // Save to history
            saveToHistory(historyExpr, currentInput);

        } catch (error) {
            console.error('Calculation error: ', error);
            currentInput = 'Error';
            currentExpression = '';
            isCalculationDone = true;
        }

        updateDisplay();
    }

    function formatResult(num) {
        if (typeof num !== 'number') return num;

        // If it's a huge integer or very small float, use exponential notation
        if (Math.abs(num) > 1e12 || (Math.abs(num) < 1e-9 && num !== 0)) {
            return num.toExponential(6);
        }

        // Fix floating point errors (e.g. 0.1 + 0.2 = 0.3)
        // parseFloat(num.toFixed(10)) will round and drop trailing zeros
        return parseFloat(num.toFixed(10));
    }

    /* ==========================================================================
       HISTORY PERSISTENCE
       ========================================================================== */
    function saveToHistory(expression, result) {
        // Prevent duplicate consecutive entries
        if (history.length > 0 &&
            history[0].expression === expression &&
            history[0].result === result) {
            return;
        }

        const historyItem = { expression, result, id: Date.now() };
        history.unshift(historyItem);

        // Cap history size to 30 items
        if (history.length > 30) {
            history.pop();
        }

        localStorage.setItem('calc_history', JSON.stringify(history));
        renderHistory();
    }

    function renderHistory() {
        if (history.length === 0) {
            historyList.innerHTML = '<div class="empty-history">Belum ada riwayat perhitungan.</div>';
            return;
        }

        historyList.innerHTML = history.map(item => `
            <div class="history-item" data-id="${item.id}" data-expression="${item.expression}" data-result="${item.result}">
                <span class="history-item-exp">${item.expression}</span>
                <span class="history-item-val">${item.result}</span>
            </div>
        `).join('');

        // Attach click events to history items
        const items = historyList.querySelectorAll('.history-item');
        items.forEach(item => {
            item.addEventListener('click', () => {
                currentInput = item.getAttribute('data-result');
                currentExpression = item.getAttribute('data-expression') + ' =';
                isCalculationDone = false;
                updateDisplay();
                historySidebar.classList.remove('open');
            });
        });
    }

    function clearHistory() {
        history = [];
        localStorage.removeItem('calc_history');
        renderHistory();
    }

    /* ==========================================================================
       UNIT CONVERTER LOGIC
       ========================================================================== */
    // Conversion formulas and factors
    const converterConfig = {
        length: {
            units: {
                m: 'Meter (m)',
                cm: 'Centimeter (cm)',
                km: 'Kilometer (km)',
                in: 'Inch (in)',
                ft: 'Foot (ft)',
                mi: 'Mile (mi)'
            },
            factors: {
                m: 1,
                cm: 0.01,
                km: 1000,
                in: 0.0254,
                ft: 0.3048,
                mi: 1609.34
            },
            default: ['m', 'cm']
        },
        weight: {
            units: {
                kg: 'Kilogram (kg)',
                g: 'Gram (g)',
                lb: 'Pound (lb)',
                oz: 'Ounce (oz)'
            },
            factors: {
                g: 1,
                kg: 1000,
                lb: 453.59237,
                oz: 28.34952
            },
            default: ['kg', 'g']
        },
        temperature: {
            units: {
                C: 'Celsius (°C)',
                F: 'Fahrenheit (°F)',
                K: 'Kelvin (K)',
                R: 'Reamur (°R)'
            },
            // Custom conversion functions because temperature doesn't use simple ratio multipliers
            convert: (value, from, to) => {
                let celsius = 0;

                // Convert from source to Celsius first
                switch (from) {
                    case 'C': celsius = value; break;
                    case 'F': celsius = (value - 32) * 5 / 9; break;
                    case 'K': celsius = value - 273.15; break;
                    case 'R': celsius = value * 5 / 4; break;
                }

                // Convert Celsius to destination
                switch (to) {
                    case 'C': return celsius;
                    case 'F': return celsius * 9 / 5 + 32;
                    case 'K': return celsius + 273.15;
                    case 'R': return celsius * 4 / 5;
                }
                return value;
            },
            default: ['C', 'F']
        },
        area: {
            units: {
                m2: 'Meter Persegi (m²)',
                km2: 'Kilometer Persegi (km²)',
                ha: 'Hektar (ha)',
                ac: 'Ekar (ac)'
            },
            factors: {
                m2: 1,
                km2: 1000000,
                ha: 10000,
                ac: 4046.856
            },
            default: ['m2', 'ha']
        }
    };

    function setupUnitConverter() {
        const categorySelect = document.getElementById('converter-category');
        const unit1Select = document.getElementById('converter-unit-1');
        const unit2Select = document.getElementById('converter-unit-2');
        const input1 = document.getElementById('converter-input-1');
        const input2 = document.getElementById('converter-input-2');
        const swapBtn = document.getElementById('converter-swap');

        // Populate units when category changes
        categorySelect.addEventListener('change', () => {
            populateUnits(categorySelect.value);
            runConversion();
        });

        // Trigger conversion on unit or input change
        input1.addEventListener('input', runConversion);
        unit1Select.addEventListener('change', runConversion);
        unit2Select.addEventListener('change', runConversion);

        // Swap units click
        swapBtn.addEventListener('click', () => {
            const tempVal = unit1Select.value;
            unit1Select.value = unit2Select.value;
            unit2Select.value = tempVal;
            runConversion();
        });

        // Initial setup
        populateUnits('length');

        function populateUnits(category) {
            const config = converterConfig[category];
            const optionsHtml = Object.entries(config.units)
                .map(([key, val]) => `<option value="${key}">${val}</option>`)
                .join('');

            unit1Select.innerHTML = optionsHtml;
            unit2Select.innerHTML = optionsHtml;

            // Set default choices
            unit1Select.value = config.default[0];
            unit2Select.value = config.default[1];
        }

        // Access runConversion externally when entering Converter mode
        window.runConversion = () => {
            const category = categorySelect.value;
            const val1 = parseFloat(input1.value);

            if (isNaN(val1)) {
                input2.value = '';
                return;
            }

            const fromUnit = unit1Select.value;
            const toUnit = unit2Select.value;
            let result = 0;

            if (category === 'temperature') {
                result = converterConfig.temperature.convert(val1, fromUnit, toUnit);
            } else {
                // Convert to base unit first, then convert to target unit
                const factors = converterConfig[category].factors;
                const valueInBase = val1 * factors[fromUnit];
                result = valueInBase / factors[toUnit];
            }

            // Round nicely to max 6 decimals
            input2.value = parseFloat(result.toFixed(6));
        };
    }

    function runConversion() {
        if (window.runConversion) {
            window.runConversion();
        }
    }

});
