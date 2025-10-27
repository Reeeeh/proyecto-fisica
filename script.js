document.addEventListener('DOMContentLoaded', () => {
    const g = 9.81;
    const OBJETOS = {
        "madera": { nombre: "Madera", densidad: 700, color: "#deb887" },
        "poliestireno": { nombre: "Poliestireno (Aprox)", densidad: 1000, color: "#f5f5f5" },
        "aluminio": { nombre: "Aluminio", densidad: 2700, color: "#c0c0c0" },
        "acero": { nombre: "Acero", densidad: 7850, color: "#a9a9a9" },
        "plomo": { nombre: "Plomo", densidad: 11340, color: "#778899"},
        "oro": { nombre: "Oro", densidad: 22590, color: "#ffd700" }
    };
    const FLUIDOS = {
        "aceite": { nombre: "Aceite", densidad: 900, color: "linear-gradient(to top, #f7dc6f, #f9e79f)" },
        "agua": { nombre: "Agua dulce", densidad: 1000, color: "linear-gradient(to top, #a1c4fd, #c2e9fb)" },
        "agua_mar": { nombre: "Agua de mar", densidad: 1025, color: "linear-gradient(to top, #86a8e7, #7f7fd5)" },
        "miel": { nombre: "Miel", densidad: 1450, color: "linear-gradient(to top, #e8a923, #8a5700)"},
        "mercurio": { nombre: "Mercurio", densidad: 13600, color: "linear-gradient(to top, #e5e5e5, #f5f5f5)" }
    };

    const BASE_LIQUID_HEIGHT_PX = 300;
    const TANK_HEIGHT_PX = 350;
    const BASE_ARROW_HEIGHT_PX = 70;
    const BASE_VISUAL_SIZE_PX = 80;
    const BASE_VOLUME = 1;
    const BASE_MAX_RISE_PX = 50;

    const MIN_VOLUME = 0;
    const MAX_VOLUME = 2;

    const objetoSelect = document.getElementById('objeto-select');
    const fluidoSelect = document.getElementById('fluido-select');
    const volumenInput = document.getElementById('volumen-input');
    const tanque = document.getElementById('tanque');
    const liquidoVisual = document.getElementById('liquido');
    const objetoVisual = document.getElementById('objeto');
    const masaObjetoSpan = document.getElementById('masa-objeto');
    const resultadoTexto = document.getElementById('resultado-texto');
    const pesoRealSpan = document.getElementById('peso-real');
    const fuerzaEmpujeSpan = document.getElementById('fuerza-empuje');
    const pesoAparenteSpan = document.getElementById('peso-aparente');
    const flechaPeso = document.getElementById('flecha-peso');
    const flechaEmpuje = document.getElementById('flecha-empuje');

    let isDragging = false;
    let offsetX, offsetY;

    function poblarSelects() {
        for (const key in OBJETOS) {
            const option = new Option(OBJETOS[key].nombre, key);
            objetoSelect.add(option);
        }
        for (const key in FLUIDOS) {
            const option = new Option(FLUIDOS[key].nombre, key);
            fluidoSelect.add(option);
        }
    }

    function getValidVolume() {
        let volumen = parseFloat(volumenInput.value);
        let corrected = false;
        if (isNaN(volumen) || volumen < MIN_VOLUME) { volumen = MIN_VOLUME; corrected = true; }
        else if (volumen > MAX_VOLUME) { volumen = MAX_VOLUME; corrected = true; }
        const currentInputValue = volumenInput.value;
        const correctedValueString = String(volumen);
        if (corrected && currentInputValue !== correctedValueString && currentInputValue !== String(volumen)+'.') {
             const start = volumenInput.selectionStart; const end = volumenInput.selectionEnd;
             volumenInput.value = volumen;
             try { volumenInput.setSelectionRange(start, end); } catch (e) {}
        }
        if (isNaN(volumen)) {
             if (currentInputValue !== '' && currentInputValue !== String(MIN_VOLUME)){ volumenInput.value = MIN_VOLUME; }
             return MIN_VOLUME;
         }
        return volumen;
    }

    function actualizarResultados(currentBottomPx, currentLeftPx) {
        const objKey = objetoSelect.value;
        const fluKey = fluidoSelect.value;
        const objeto = OBJETOS[objKey];
        const fluido = FLUIDOS[fluKey];
        const volumen = getValidVolume();

        objetoVisual.style.backgroundColor = objeto.color;
        liquidoVisual.style.background = fluido.color;

        const pesoReal = objeto.densidad * volumen * g;
        const alturaObjeto = objetoVisual.offsetHeight;
        const maxLeft = tanque.clientWidth - objetoVisual.offsetWidth;
        const isHorizontallyInside = (currentLeftPx >= 0 && currentLeftPx <= maxLeft);
        let alturaSumergida = 0, volumenSumergidoFraccion = 0, newHeightPx = BASE_LIQUID_HEIGHT_PX;
        let volumenDesalojado = 0, fuerzaEmpuje = 0, pesoAparente = pesoReal;

        if (volumen > 0 && isHorizontallyInside) {
            const dynamicMaxRisePx = (volumen / BASE_VOLUME) * BASE_MAX_RISE_PX;
            const currentLiquidHeight = liquidoVisual.offsetHeight;
            alturaSumergida = Math.min(alturaObjeto, Math.max(0, currentLiquidHeight - currentBottomPx));
            volumenSumergidoFraccion = (alturaObjeto > 0) ? (alturaSumergida / alturaObjeto) : 0;
            newHeightPx = BASE_LIQUID_HEIGHT_PX + (dynamicMaxRisePx * volumenSumergidoFraccion);
            volumenDesalojado = volumen * volumenSumergidoFraccion;
            fuerzaEmpuje = fluido.densidad * volumenDesalojado * g;
            pesoAparente = pesoReal - fuerzaEmpuje;
        }
        const clampedHeightPx = Math.min(newHeightPx, TANK_HEIGHT_PX);
        liquidoVisual.style.height = `${clampedHeightPx}px`;

        if (pesoReal > 1e-6) {
            const pesoArrowHeight = BASE_ARROW_HEIGHT_PX;
            const empujeArrowHeight = Math.max(0, (pesoReal > 1e-6) ? (fuerzaEmpuje / pesoReal) * pesoArrowHeight : 0);
            flechaPeso.style.height = `${pesoArrowHeight}px`;
            flechaEmpuje.style.height = `${empujeArrowHeight}px`;
            flechaPeso.style.opacity = '1';
            flechaEmpuje.style.opacity = (fuerzaEmpuje > 1e-6 && volumenSumergidoFraccion > 0) ? '1' : '0';
        } else {
             flechaPeso.style.opacity = '0'; flechaEmpuje.style.opacity = '0';
        }
        pesoRealSpan.textContent = pesoReal.toFixed(2);
        fuerzaEmpujeSpan.textContent = fuerzaEmpuje.toFixed(2);
        pesoAparenteSpan.textContent = pesoAparente.toFixed(2);
    }

     function runPhysicsSimulation() {
       if (isDragging) return;
        const objKey = objetoSelect.value;
        const fluKey = fluidoSelect.value;
        const objeto = OBJETOS[objKey];
        const fluido = FLUIDOS[fluKey];
        const volumen = getValidVolume();

        objetoVisual.style.backgroundColor = objeto.color;
        liquidoVisual.style.background = fluido.color;

        const baseDuration = 0.5;
        const viscosityFactor = 0.00015;
        const dynamicDurationSeconds = baseDuration + (fluido.densidad * viscosityFactor);
        const durationMs = dynamicDurationSeconds * 1000;

        objetoVisual.style.transition = `bottom ${dynamicDurationSeconds.toFixed(2)}s ease-out, left ${dynamicDurationSeconds.toFixed(2)}s ease-out`;
        liquidoVisual.style.transition = `height ${dynamicDurationSeconds.toFixed(2)}s ease-out`;

        const pesoReal = objeto.densidad * volumen * g;
        let fuerzaEmpuje = 0, pesoAparente = pesoReal, resultado = "Objeto sin volumen", fraccionSumergida = 0;

        if (volumen > 0) {
             if (objeto.densidad < fluido.densidad) { fraccionSumergida = objeto.densidad / fluido.densidad; resultado = `¡El objeto FLOTA!`; fuerzaEmpuje = pesoReal; pesoAparente = 0; }
             else if (objeto.densidad > fluido.densidad) { fraccionSumergida = 1.0; resultado = `¡El objeto SE HUNDE!`; fuerzaEmpuje = fluido.densidad * volumen * g; pesoAparente = pesoReal - fuerzaEmpuje; }
             else { fraccionSumergida = 1.0; resultado = `¡El objeto está en EQUILIBRIO!`; fuerzaEmpuje = pesoReal; pesoAparente = 0; }
        }
        const dynamicMaxRisePx = (volumen / BASE_VOLUME) * BASE_MAX_RISE_PX;
        const newHeightPx = BASE_LIQUID_HEIGHT_PX + (dynamicMaxRisePx * fraccionSumergida);
        const clampedHeightPx = Math.min(newHeightPx, TANK_HEIGHT_PX);

        liquidoVisual.style.height = `${clampedHeightPx}px`;

        const objectWidth = objetoVisual.offsetWidth;
        const tankWidth = tanque.clientWidth;
        const finalLeft = (tankWidth / 2) - (objectWidth / 2);
        objetoVisual.style.left = `${finalLeft}px`;

        if (volumen > 0 && objeto.densidad < fluido.densidad) { const alturaSumergida = objetoVisual.offsetHeight * fraccionSumergida; const bottomFinal = clampedHeightPx - alturaSumergida; objetoVisual.style.bottom = `${Math.max(5, bottomFinal)}px`; }
        else if (volumen > 0 && objeto.densidad === fluido.densidad) { objetoVisual.style.bottom = `${clampedHeightPx / 2}px`; }
        else { objetoVisual.style.bottom = '5px'; }

        setTimeout(() => {
            if (pesoReal > 1e-6) {
                const pesoArrowHeight = BASE_ARROW_HEIGHT_PX;
                const empujeArrowHeight = Math.max(0, (pesoReal > 1e-6) ? (fuerzaEmpuje / pesoReal) * pesoArrowHeight : 0);
                flechaPeso.style.transition = 'none';
                flechaEmpuje.style.transition = 'none';
                flechaPeso.style.height = `${pesoArrowHeight}px`;
                flechaEmpuje.style.height = `${empujeArrowHeight}px`;
                flechaPeso.style.opacity = '1';
                flechaEmpuje.style.opacity = (fuerzaEmpuje > 1e-6 && volumen > 0) ? '1' : '0';
            } else {
                 flechaPeso.style.opacity = '0';
                 flechaEmpuje.style.opacity = '0';
                 flechaPeso.style.height = '0px';
                 flechaEmpuje.style.height = '0px';
            }
            resultadoTexto.textContent = resultado;
            pesoRealSpan.textContent = pesoReal.toFixed(2);
            fuerzaEmpujeSpan.textContent = fuerzaEmpuje.toFixed(2);
            pesoAparenteSpan.textContent = pesoAparente.toFixed(2);
        }, durationMs + 50);
    }

     function updateStaticValues() {
        const objKey = objetoSelect.value; const objeto = OBJETOS[objKey];
        const volumen = getValidVolume();
        const pesoReal = objeto.densidad * volumen * g;
        pesoRealSpan.textContent = pesoReal.toFixed(2);
    }

    function resetObject() {
        const volumen = getValidVolume();
        const objKey = objetoSelect.value;
        const objeto = OBJETOS[objKey];
        const fluKey = fluidoSelect.value;
        const fluido = FLUIDOS[fluKey];

        const masa = objeto.densidad * volumen;
        masaObjetoSpan.textContent = `${masa.toFixed(1)} kg`;
        masaObjetoSpan.style.display = masa < 0.01 ? 'none' : 'block';
        let newSize = 0;
        if (volumen > 0) { const scaleFactor = Math.cbrt(volumen / BASE_VOLUME); newSize = BASE_VISUAL_SIZE_PX * scaleFactor; }
        newSize = Math.max(0, newSize || 0);
        objetoVisual.style.width = `${newSize}px`; objetoVisual.style.height = `${newSize}px`;
        masaObjetoSpan.style.fontSize = (newSize < 50) ? '10px' : '14px';
        const platformLeft = -140; const platformWidth = 120;
        const platformCenter = platformLeft + (platformWidth / 2);
        const objectLeft = platformCenter - (newSize / 2);

        objetoVisual.style.backgroundColor = objeto.color;
        liquidoVisual.style.background = fluido.color;

        objetoVisual.style.transition = 'bottom 0.5s ease-out, left 0.5s ease-out';
        objetoVisual.style.left = `${objectLeft}px`; objetoVisual.style.bottom = '310px';
        liquidoVisual.style.transition = 'height 0.5s ease-out';
        liquidoVisual.style.height = `${BASE_LIQUID_HEIGHT_PX}px`;
        resultadoTexto.textContent = "Arrastra el objeto al tanque";
        flechaPeso.style.opacity = '0'; flechaEmpuje.style.opacity = '0';
        fuerzaEmpujeSpan.textContent = '--'; pesoAparenteSpan.textContent = '--';

        updateStaticValues();
    }

    function startDragging(e) {
        if (!objetoVisual.contains(e.target)) return;
        isDragging = true;
        objetoVisual.style.transition = 'none';
        liquidoVisual.style.transition = 'none';
        const rectObjeto = objetoVisual.getBoundingClientRect();
        offsetY = e.clientY - rectObjeto.top;
        offsetX = e.clientX - rectObjeto.left;
        objetoVisual.style.cursor = 'grabbing';
    }

    function doDrag(e) {
        if (!isDragging) return;
        const rectTanque = tanque.getBoundingClientRect();
        const objWidth = objetoVisual.offsetWidth; const objHeight = objetoVisual.offsetHeight;
        const newTop = e.clientY - rectTanque.top - offsetY;
        let newBottomPx = rectTanque.height - newTop - objHeight;
        const newLeft = e.clientX - rectTanque.left - offsetX;
        let newLeftPx = newLeft;
        const minLeftAllowed = -140 - objWidth; const maxLeftAllowed = tanque.clientWidth + objWidth;
        newLeftPx = Math.max(minLeftAllowed, Math.min(maxLeftAllowed, newLeftPx));
        const minBottomAllowed = -objHeight; const maxBottomAllowed = TANK_HEIGHT_PX + objHeight + 100;
        newBottomPx = Math.max(minBottomAllowed, Math.min(maxBottomAllowed, newBottomPx));
        objetoVisual.style.bottom = `${newBottomPx}px`;
        objetoVisual.style.left = `${newLeftPx}px`;
        actualizarResultados(newBottomPx, newLeftPx);
        resultadoTexto.textContent = "Arrastrando...";
    }

    function stopDragging(e) {
        if (!isDragging) return;
        isDragging = false;
        objetoVisual.style.cursor = 'grab';

        const rectObjeto = objetoVisual.getBoundingClientRect(); const rectTanque = tanque.getBoundingClientRect();
        const objCenterX = rectObjeto.left + rectObjeto.width / 2; const objCenterY = rectObjeto.top + rectObjeto.height / 2;
        const isOverTank = objCenterX >= rectTanque.left && objCenterX <= rectTanque.right &&
                           objCenterY >= rectTanque.top - rectObjeto.height && objCenterY <= rectTanque.bottom + 50;

        if (isOverTank) {
            runPhysicsSimulation();
        } else {
            resetObject();
        }
    }

    poblarSelects();
    objetoSelect.addEventListener('change', resetObject);
    fluidoSelect.addEventListener('change', resetObject);
    volumenInput.addEventListener('input', resetObject);
    objetoVisual.addEventListener('mousedown', startDragging);
    document.addEventListener('mousemove', doDrag);
    document.addEventListener('mouseup', stopDragging);
    resetObject();
});