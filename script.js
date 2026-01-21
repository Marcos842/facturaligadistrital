// CONFIGURACIÓN
// Pega aquí la URL de implementación de tu Google Apps Script
const GOOGLE_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbwgBpJkIN9Ia7BxsVd6E6MF8wZvRBJw7xAOY-QDBvkJJe5JI9Pz_JcG5BzfIoCRTA8r/exec'; 

// ESTADO INICIAL
const state = {
    serieActual: parseInt(localStorage.getItem('factura_serie')) || 19879898, // Empieza en este número si no hay guardado
    correlativo: parseInt(localStorage.getItem('factura_correlativo')) || 4589,
    fechaSesion: new Date()
};

// ELEMENTOS DOM
const els = {
    btnGenerar: document.getElementById('btnGenerar'),
    btnCopiar: document.getElementById('btnCopiar'),
    ticketOut: document.getElementById('ticketOutput'),
    status: document.getElementById('statusMessage'),
    inputs: {
        cliente: document.getElementById('inputCliente'),
        concepto: document.getElementById('inputConcepto'),
        detalle: document.getElementById('inputDetalle'),
        importe: document.getElementById('inputImporte'),
        pago: document.getElementById('selectPago')
    }
};

// FORMATEADORES
const formatMoney = (amount) => parseFloat(amount).toFixed(2);
const pad = (num, size) => num.toString().padStart(size, "0");

// FUNCIÓN PARA OBTENER FECHA ACTUAL
const getFechaHora = () => {
    const now = new Date();
    return {
        fecha: now.toLocaleDateString('es-PE'), // DD/MM/AAAA
        hora: now.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' }) // HH:MM
    };
};

// CONVERTIR NUMERO A LETRAS (Simplificado para el ejemplo)
function numeroALetras(num) {
    // Aquí puedes integrar una librería completa si deseas exactitud total
    // Para este ejemplo básico:
    const entero = Math.floor(num);
    const decimal = Math.round((num - entero) * 100);
    return `SON: ${entero} Y ${pad(decimal, 2)}/100 SOLES`.toUpperCase(); 
    // Nota: Para producción, te recomiendo usar una librería pequeña como 'numero-a-letras-js'
}

// GENERADOR DE PLANTILLA DE TEXTO
function crearPlantillaTicket(data) {
    const { fecha, hora } = getFechaHora();
    const importeStr = formatMoney(data.importe);
    
    // Espaciado dinámico para alinear columnas
    const colConceptoWidth = 22; // Ancho aprox columna descripción
    let conceptoLinea1 = data.concepto.substring(0, colConceptoWidth).padEnd(colConceptoWidth, " ");
    let detalleLinea2 = data.detalle ? data.detalle.substring(0, colConceptoWidth).padEnd(colConceptoWidth, " ") : "".padEnd(colConceptoWidth, " ");
    
    return `==========================================
       LIGA DISTRITAL DE FÚTBOL
              DE PUCALÁ
      FACTURA: S-${pad(state.serieActual, 10)}
==========================================
 DIRECCIÓN: Calle. San juan Mz F Lt1 - Pucalá
------------------------------------------
 COMPROBANTE:  SERIE 001-${pad(state.correlativo, 6)}
------------------------------------------
 FECHA: ${fecha}        HORA: ${hora}
------------------------------------------
 CLUB: ${data.cliente.toUpperCase()}
------------------------------------------
 CANT. | DESCRIPCIÓN           | IMPORTE
------------------------------------------
  1    | ${conceptoLinea1}|   ${importeStr}
       | ${detalleLinea2}|
------------------------------------------
 SUB-TOTAL:                     S/ ${importeStr}
 DESCUENTO:                     S/  0.00
------------------------------------------
 TOTAL A PAGAR:                 S/ ${importeStr}
------------------------------------------
 ${numeroALetras(data.importe)}
 PAGO: ${data.pago}
==========================================
   ¡GRACIAS POR APOYAR AL DEPORTE!
==========================================`;
}

// LÓGICA PRINCIPAL
els.btnGenerar.addEventListener('click', async () => {
    // 1. Validar
    if(!els.inputs.cliente.value || !els.inputs.concepto.value) {
        alert("Por favor completa Cliente y Concepto");
        return;
    }

    els.btnGenerar.disabled = true;
    els.status.innerText = "⏳ Generando y guardando...";

    // 2. Preparar Datos
    const datosForm = {
        cliente: els.inputs.cliente.value,
        concepto: els.inputs.concepto.value,
        detalle: els.inputs.detalle.value,
        importe: els.inputs.importe.value,
        pago: els.inputs.pago.value
    };

    // 3. Crear el Texto del Ticket
    const ticketTexto = crearPlantillaTicket(datosForm);
    els.ticketOut.innerText = ticketTexto;

    // 4. Guardar en Google Sheets (Backend)
    try {
        const { fecha, hora } = getFechaHora();
        
        // Objeto a enviar al script de Google
        const payload = {
            serie: `S-${pad(state.serieActual, 10)}`,
            fechaTicket: fecha,
            horaTicket: hora,
            cliente: datosForm.cliente,
            concepto: `${datosForm.concepto} ${datosForm.detalle}`,
            importe: datosForm.importe,
            medioPago: datosForm.pago
        };

        // Enviar con no-cors para evitar errores de navegador, 
        // aunque no podemos leer la respuesta JSON directamente en este modo, 
        // sabemos que si no falla la red, llegó.
        await fetch(GOOGLE_SCRIPT_URL, {
            method: 'POST',
            mode: 'no-cors', 
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        // 5. Actualizar Contadores Locales
        state.serieActual++;
        state.correlativo++;
        localStorage.setItem('factura_serie', state.serieActual);
        localStorage.setItem('factura_correlativo', state.correlativo);

        els.status.innerText = "✅ Guardado en Drive exitosamente";
        els.status.style.color = "#4CAF50";
        els.btnCopiar.disabled = false;

    } catch (error) {
        console.error(error);
        els.status.innerText = "⚠️ Error al guardar en Drive (Revisar conexión)";
        els.status.style.color = "red";
    }

    els.btnGenerar.disabled = false;
});

// COPIAR AL PORTAPAPELES
els.btnCopiar.addEventListener('click', () => {
    const texto = els.ticketOut.innerText;
    navigator.clipboard.writeText(texto).then(() => {
        els.status.innerText = "📋 Ticket copiado al portapapeles";
    });
});
