
// ======================================================
// CHARDING - SISTEMA DE PEDIDOS
// Carrito, delivery, pagos, comanda PNG, WhatsApp,
// edición e impresión de voucher
// ======================================================

console.log('Bienvenido a Broastería, Chifa "CHARDING"');

// DATOS DEL NEGOCIO
const numeroWhatsApp = "51976240888";
const numeroYape = "976240888";
const numeroCuentaBN = "04193289466";
const titularCuentaBN = "VASQUEZ RUIZ ELDER CLAUSER";
const costoDelivery = 3;

// ======================================================
// FUNCIONES GENERALES
// ======================================================

function escaparHTML(texto) {
    return String(texto).replace(/[&<>"']/g, function(caracter) {
        const equivalencias = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return equivalencias[caracter];
    });
}

function formatoSoles(cantidad) {
    return Number(cantidad).toFixed(2);
}

function generarNumeroPedido() {
    return "CH-" + Date.now().toString().slice(-8);
}

// ======================================================
// GENERAR COMANDA COMO IMAGEN PNG
// ======================================================

async function generarImagenComanda(datos) {

    const ancho = 1000;
    const alto = 1800 + datos.productos.length * 100;

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");

    if (!ctx) {
        throw new Error("No se pudo crear el lienzo de la comanda.");
    }

    canvas.width = ancho;
    canvas.height = alto;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, ancho, alto);

    ctx.fillStyle = "#111111";
    ctx.textAlign = "center";

    let y = 50;

    // LOGOTIPO
    const logo = new Image();
    logo.src = "./imagen/logo-charding.webp.png";

    try {
        await new Promise((resolve, reject) => {
            logo.onload = resolve;
            logo.onerror = reject;
        });

        ctx.drawImage(logo, 370, y, 260, 260);
        y += 300;

    } catch (error) {
        console.warn("No se pudo cargar el logotipo:", error);
    }

    // ENCABEZADO
    ctx.font = "bold 38px Arial";
    ctx.fillStyle = "#d62828";
    ctx.fillText("SABOR QUE ENAMORA", ancho / 2, y);
    y += 65;

    ctx.fillStyle = "#111111";
    ctx.font = "bold 38px Arial";
    ctx.fillText("COMANDA DE PEDIDO", ancho / 2, y);
    y += 60;

    function dibujarLinea() {
        ctx.beginPath();
        ctx.moveTo(60, y);
        ctx.lineTo(940, y);
        ctx.strokeStyle = "#222222";
        ctx.lineWidth = 2;
        ctx.stroke();
        y += 35;
    }

    function escribir(texto) {
        ctx.fillText(String(texto), 70, y);
        y += 48;
    }

    dibujarLinea();

    // DATOS DEL PEDIDO
    ctx.textAlign = "left";
    ctx.font = "27px Arial";

    escribir("Pedido: " + datos.numeroPedido);
    escribir("Fecha: " + datos.fecha);
    escribir("Cliente: " + datos.cliente);
    escribir("Telefono: " + datos.telefono);
    escribir("Entrega: " + datos.entrega);

    if (datos.direccion) {
        escribir("Direccion: " + datos.direccion);
    }

    escribir("Pago: " + datos.pago);

    if (datos.cuenta) {
        escribir("Banco: Banco de la Nación");
        escribir("Titular: " + titularCuentaBN);
        escribir("Cuenta: " + numeroCuentaBN);
    }

    escribir("Estado: " + datos.estado);

    y += 15;
    dibujarLinea();

    // PRODUCTOS
    ctx.font = "bold 30px Arial";
    escribir("PRODUCTOS");

    ctx.font = "25px Arial";

    datos.productos.forEach(function(item) {
        escribir(
            item.nombre + " x " + item.cantidad +
            " = S/ " + formatoSoles(item.precio * item.cantidad)
        );
    });

    dibujarLinea();

    // TOTALES
    ctx.font = "28px Arial";

    escribir("Subtotal: S/ " + formatoSoles(datos.subtotal));
    escribir("Delivery: S/ " + formatoSoles(datos.delivery));

    y += 10;

    ctx.font = "bold 42px Arial";
    escribir("TOTAL: S/ " + formatoSoles(datos.total));

    dibujarLinea();

    ctx.textAlign = "center";
    ctx.font = "28px Arial";
    ctx.fillText("¡Gracias por tu preferencia!", ancho / 2, y);

    // RECORTAR ALTURA
    const imagenFinal = document.createElement("canvas");
    imagenFinal.width = ancho;
    imagenFinal.height = y + 70;

    const contextoFinal = imagenFinal.getContext("2d");

    contextoFinal.drawImage(
        canvas,
        0, 0, ancho, y + 70,
        0, 0, ancho, y + 70
    );

    // CONVERTIR A PNG
    const blob = await new Promise(resolve => {
        imagenFinal.toBlob(resolve, "image/png");
    });

    if (!blob) {
        throw new Error("No se pudo generar la imagen.");
    }

    return new File(
        [blob],
        datos.numeroPedido + ".png",
        { type: "image/png" }
    );
}

// ======================================================
// COMPARTIR VOUCHER CON WHATSAPP
// ======================================================

function compartirComandaWhatsApp(archivo, mensaje) {

    const enlaceWhatsApp =
        "https://wa.me/" + numeroWhatsApp +
        "?text=" + encodeURIComponent(mensaje);

    if (
        navigator.share &&
        navigator.canShare &&
        navigator.canShare({ files: [archivo] })
    ) {

        navigator.share({
            files: [archivo],
            title: "Pedido CHARDING",
            text: mensaje
        }).catch(function(error) {

            if (error.name !== "AbortError") {
                console.error("Error al compartir:", error);
                descargarYAbrirWhatsApp(archivo, enlaceWhatsApp);
            }

        });

        return;
    }

    descargarYAbrirWhatsApp(archivo, enlaceWhatsApp);
}

// DESCARGAR VOUCHER Y ABRIR WHATSAPP
function descargarYAbrirWhatsApp(archivo, enlaceWhatsApp) {

    const urlImagen = URL.createObjectURL(archivo);

    const enlaceDescarga = document.createElement("a");
    enlaceDescarga.href = urlImagen;
    enlaceDescarga.download = archivo.name;

    document.body.appendChild(enlaceDescarga);
    enlaceDescarga.click();
    enlaceDescarga.remove();

    window.open(enlaceWhatsApp, "_blank");

    setTimeout(function() {
        URL.revokeObjectURL(urlImagen);
    }, 60000);

    mostrarNotificacion(
        "Voucher descargado. Adjunta la imagen en WhatsApp."
    );
}

// ======================================================
// NOTIFICACIONES
// ======================================================

function mostrarNotificacion(mensaje) {

    let notificacion = document.getElementById("notificacion-carrito");

    if (!notificacion) {
        notificacion = document.createElement("div");
        notificacion.id = "notificacion-carrito";
        document.body.appendChild(notificacion);
    }

    notificacion.textContent = mensaje;
    notificacion.classList.add("mostrar");

    clearTimeout(window.tiempoNotificacion);

    window.tiempoNotificacion = setTimeout(function() {
        notificacion.classList.remove("mostrar");
    }, 3000);
}

// ======================================================
// MODAL DE CONFIRMACIÓN
// ======================================================

function mostrarResumenPedido(datos, alConfirmar, alCancelar) {

    const anterior = document.getElementById("modal-confirmacion");

    if (anterior) {
        anterior.remove();
    }

    const modal = document.createElement("div");
    modal.id = "modal-confirmacion";

    modal.innerHTML = `
        <div class="confirmacion-contenido">

            <div class="confirmacion-logo">
                CHARDING
            </div>

            <h2>Resumen de tu pedido</h2>

            <p class="confirmacion-subtitulo">
                Verifica tus datos antes de continuar
            </p>

            <div class="confirmacion-detalles">

                <p>
                    <strong>Número:</strong>
                    ${escaparHTML(datos.numero)}
                </p>

                <p>
                    <strong>Cliente:</strong>
                    ${escaparHTML(datos.cliente)}
                </p>

                <p>
                    <strong>Entrega:</strong>
                    ${escaparHTML(datos.entrega)}
                </p>

                <p>
                    <strong>Pago:</strong>
                    ${escaparHTML(datos.pago)}
                </p>

                <div class="confirmacion-total">
                    <span>Total a pagar</span>
                    <strong>S/ ${formatoSoles(datos.total)}</strong>
                </div>

            </div>

            <p class="confirmacion-pregunta">
                ¿Deseas enviar tu pedido por WhatsApp?
            </p>

            <div class="confirmacion-botones">

                <button type="button" id="cancelar-confirmacion">
                    Cancelar
                </button>

                <button type="button" id="aceptar-confirmacion">
                    Enviar pedido y voucher
                </button>

            </div>

        </div>
    `;

    document.body.appendChild(modal);

    let modalCerrado = false;

    function cerrarModal(cancelado) {

        if (modalCerrado) return;

        modalCerrado = true;
        modal.remove();

        if (cancelado && typeof alCancelar === "function") {
            alCancelar();
        }
    }

    modal.querySelector("#cancelar-confirmacion")
        .addEventListener("click", function() {
            cerrarModal(true);
        });

    modal.addEventListener("click", function(event) {
        if (event.target === modal) {
            cerrarModal(true);
        }
    });

    modal.querySelector("#aceptar-confirmacion")
        .addEventListener("click", function() {

            const boton = this;

            if (boton.disabled) return;

            boton.disabled = true;
            boton.textContent = "Preparando...";

            cerrarModal(false);
            alConfirmar();

        });
}

// ======================================================
// WHATSAPP DEL NEGOCIO
// ======================================================

function abrirWhatsApp() {

    const mensaje =
        '¡Hola! Bienvenido a Broastería, Chifa "CHARDING".';

    const enlace =
        "https://wa.me/" + numeroWhatsApp +
        "?text=" + encodeURIComponent(mensaje);

    window.open(enlace, "_blank");
}

const botonWhatsApp = document.getElementById("whatsapp");

if (botonWhatsApp) {
    botonWhatsApp.addEventListener("click", function(event) {
        event.preventDefault();
        abrirWhatsApp();
    });
}

const botonFlotante = document.getElementById("whatsapp-flotante");

if (botonFlotante) {
    botonFlotante.addEventListener("click", function(event) {
        event.preventDefault();
        abrirWhatsApp();
    });
}

// ======================================================
// CARRITO DE COMPRAS
// ======================================================

let carrito = [];
let pedidoEnProceso = false;

const botonCarrito = document.getElementById("boton-carrito");
const ventanaCarrito = document.getElementById("ventana-carrito");
const cerrarCarrito = document.getElementById("cerrar-carrito");
const listaCarrito = document.getElementById("lista-carrito");
const totalCarrito = document.getElementById("total-carrito");
const contadorCarrito = document.getElementById("contador-carrito");

// ABRIR CARRITO
if (botonCarrito && ventanaCarrito) {
    botonCarrito.addEventListener("click", function() {
        ventanaCarrito.style.display = "flex";
    });
}

// CERRAR CARRITO
if (cerrarCarrito && ventanaCarrito) {

    cerrarCarrito.addEventListener("click", function() {
        ventanaCarrito.style.display = "none";
    });

    ventanaCarrito.addEventListener("click", function(event) {
        if (event.target === ventanaCarrito) {
            ventanaCarrito.style.display = "none";
        }
    });
}

// ======================================================
// AGREGAR PRODUCTOS
// ======================================================

document.querySelectorAll(".agregar-carrito").forEach(function(boton) {

    boton.addEventListener("click", function() {

        const producto = boton.closest(".producto");

        if (!producto) {
            alert("No se encontró la información del producto.");
            return;
        }

        let nombre = boton.dataset.nombre || "";

        const selectorPrecio = producto.querySelector(".precio-producto");

        const precio = selectorPrecio
            ? Number(selectorPrecio.value)
            : Number(boton.dataset.precio);

        const campoCantidad = producto.querySelector(".cantidad-producto");

        const cantidad = campoCantidad
            ? Number(campoCantidad.value)
            : 1;

        const selectorSabor = producto.querySelector(".sabor-producto");

        if (selectorSabor) {
            nombre += " - " + selectorSabor.value;
        }

        if (
            nombre.trim() === "" ||
            !Number.isFinite(precio) ||
            precio <= 0 ||
            !Number.isInteger(cantidad) ||
            cantidad < 1
        ) {
            alert("Revisa el precio y la cantidad del producto.");
            return;
        }

        const existente = carrito.find(function(item) {
            return item.nombre === nombre && item.precio === precio;
        });

        if (existente) {
            existente.cantidad += cantidad;
        } else {
            carrito.push({
                nombre: nombre,
                precio: precio,
                cantidad: cantidad
            });
        }

        actualizarCarrito();

        mostrarNotificacion("✓ ¡Producto agregado al carrito!");

    });

});

// ======================================================
// ACTUALIZAR CARRITO
// ======================================================

function actualizarCarrito() {

    if (!listaCarrito || !totalCarrito || !contadorCarrito) {
        return;
    }

    listaCarrito.innerHTML = "";

    let total = 0;
    let cantidadTotal = 0;

    carrito.forEach(function(item, indice) {

        const subtotal = item.precio * item.cantidad;

        total += subtotal;
        cantidadTotal += item.cantidad;

        const elemento = document.createElement("div");
        elemento.className = "producto-carrito";

        elemento.innerHTML = `
            <div class="producto-info">

                <h4>${escaparHTML(item.nombre)}</h4>

                <p>
                    Precio unitario:
                    <strong>S/ ${formatoSoles(item.precio)}</strong>
                </p>

                <div class="control-cantidad">

                    <span>Cantidad:</span>

                    <div class="botones-cantidad">

                        <button
                            type="button"
                            class="disminuir-cantidad"
                            data-indice="${indice}">
                            −
                        </button>

                        <strong>${item.cantidad}</strong>

                        <button
                            type="button"
                            class="aumentar-cantidad"
                            data-indice="${indice}">
                            +
                        </button>

                    </div>

                </div>

                <div class="subtotal-producto">
                    <span>Subtotal</span>
                    <strong>S/ ${formatoSoles(subtotal)}</strong>
                </div>

                <button
                    type="button"
                    class="eliminar-producto"
                    data-indice="${indice}">
                    🗑 Quitar
                </button>

            </div>
        `;

        listaCarrito.appendChild(elemento);

    });

    if (carrito.length === 0) {
        listaCarrito.innerHTML = "<p>Tu carrito está vacío.</p>";
    }

    const entregaSeleccionada = document.querySelector(
        'input[name="entrega"]:checked'
    );

    const costoEnvio = carrito.length > 0 &&
        entregaSeleccionada &&
        entregaSeleccionada.value === "delivery"
        ? costoDelivery
        : 0;

    total += costoEnvio;

    const textoDelivery = document.getElementById("costo-delivery");

    if (textoDelivery) {
        textoDelivery.textContent =
            "Costo de delivery: S/ " + formatoSoles(costoEnvio);
    }

    totalCarrito.textContent = formatoSoles(total);
    contadorCarrito.textContent = cantidadTotal;
}

// ======================================================
// CONTROLES DEL CARRITO
// ======================================================

if (listaCarrito) {

    listaCarrito.addEventListener("click", function(event) {

        const boton = event.target.closest("button");

        if (!boton || pedidoEnProceso) return;

        const indice = Number(boton.dataset.indice);

        if (!Number.isInteger(indice) || !carrito[indice]) {
            return;
        }

        if (boton.classList.contains("aumentar-cantidad")) {
            carrito[indice].cantidad++;
            actualizarCarrito();
        }

        if (boton.classList.contains("disminuir-cantidad")) {

            if (carrito[indice].cantidad > 1) {
                carrito[indice].cantidad--;
            }

            actualizarCarrito();
        }

        if (boton.classList.contains("eliminar-producto")) {
            carrito.splice(indice, 1);
            actualizarCarrito();
        }

    });

}

// ACTUALIZAR TOTAL AL CAMBIAR ENTREGA
document.querySelectorAll('input[name="entrega"]').forEach(function(opcion) {
    opcion.addEventListener("change", actualizarCarrito);
});


// ======================================================
// VACIAR CARRITO - CONFIRMACIÓN PERSONALIZADA
// ======================================================

const botonVaciar = document.getElementById("vaciar-carrito");

if (botonVaciar) {

    botonVaciar.addEventListener("click", function() {

        if (carrito.length === 0 || pedidoEnProceso) {
            return;
        }

        // Evitar ventanas duplicadas
        if (document.getElementById("modal-confirmar-vaciado")) {
            return;
        }

        const modal = document.createElement("div");
        modal.id = "modal-confirmar-vaciado";

        modal.innerHTML = `
            <div class="confirmacion-vaciado">
                <div class="confirmacion-icono">!</div>

                <h3>¿Vaciar carrito?</h3>

                <p>
                    Estás a punto de eliminar todos los productos
                    de tu carrito. Esta acción no se puede deshacer.
                </p>

                <div class="confirmacion-botones">
                    <button type="button" id="cancelar-vaciado">
                        Cancelar
                    </button>

                    <button type="button" id="aceptar-vaciado">
                        Sí, vaciar carrito
                    </button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        const cerrarModal = () => modal.remove();

        modal.querySelector("#cancelar-vaciado")
            .addEventListener("click", cerrarModal);

        modal.querySelector("#aceptar-vaciado")
            .addEventListener("click", function() {

                carrito = [];

                actualizarCarrito();

                cerrarModal();

                mostrarNotificacion("Carrito vaciado.");
            });

        // Cerrar al pulsar fuera de la ventana
        modal.addEventListener("click", function(e) {
            if (e.target === modal) {
                cerrarModal();
            }
        });

    });

}

// ======================================================
// FINALIZAR PEDIDO
// ======================================================

const botonFinalizar = document.getElementById("finalizar-pedido");

if (botonFinalizar) {

    botonFinalizar.addEventListener("click", async function(event) {

        event.preventDefault();
        event.stopImmediatePropagation();

        if (pedidoEnProceso) {
            mostrarNotificacion("Tu pedido se está preparando.");
            return;
        }

        if (carrito.length === 0) {
            alert("Primero agrega productos a tu carrito.");
            return;
        }

        // DATOS DEL CLIENTE
        const campoNombre = document.getElementById("nombre-cliente");
        const campoDireccion = document.getElementById("direccion-cliente");
        const campoTelefono = document.getElementById("telefono-cliente");
        const campoCorreo = document.getElementById("correo-cliente");

        const nombreCliente = campoNombre
            ? campoNombre.value.trim()
            : "";

        const direccionCliente = campoDireccion
            ? campoDireccion.value.trim()
            : "";

        const telefonoCliente = campoTelefono
            ? campoTelefono.value.trim()
            : "";

        const correoCliente = campoCorreo
            ? campoCorreo.value.trim()
            : "";

        if (!nombreCliente) {
            alert("Por favor, completa el nombre del cliente.");
            if (campoNombre) campoNombre.focus();
            return;
        }

        // ENTREGA
        const entregaSeleccionada = document.querySelector(
            'input[name="entrega"]:checked'
        );

        if (!entregaSeleccionada) {
            alert("Selecciona delivery o recojo en el local.");
            return;
        }

        const esDelivery = entregaSeleccionada.value === "delivery";

        if (esDelivery && !direccionCliente) {
            alert("Por favor, escribe tu dirección de entrega.");
            if (campoDireccion) campoDireccion.focus();
            return;
        }

        // PAGO
        const pagoSeleccionado = document.querySelector(
            'input[name="metodo-pago"]:checked'
        );

        if (!pagoSeleccionado) {
            alert("Por favor, selecciona un método de pago.");
            return;
        }

        const metodoPago = pagoSeleccionado.value;

        // IMPORTES
        let subtotalGeneral = 0;

        carrito.forEach(function(item) {
            subtotalGeneral += item.precio * item.cantidad;
        });

        const envio = esDelivery ? costoDelivery : 0;
        const total = subtotalGeneral + envio;

        // PEDIDO
        const numeroPedido = generarNumeroPedido();
        const fechaPedido = new Date().toLocaleString("es-PE");

        // PRODUCTOS
        let filasVoucher = "";
        let mensajeProductos = "";

        carrito.forEach(function(item) {

            const importe = item.precio * item.cantidad;

            filasVoucher += `
                <tr>
                    <td>${escaparHTML(item.nombre)} x ${item.cantidad}</td>
                    <td style="text-align:right;">
                        S/ ${formatoSoles(importe)}
                    </td>
                </tr>
            `;

            mensajeProductos +=
                item.nombre + " x " +
                item.cantidad + " = S/ " +
                formatoSoles(importe) + "\n";

        });

        // ESTADO DEL PAGO
        const estadoPago = metodoPago.toLowerCase() === "efectivo"
            ? "Por cobrar"
            : "Pendiente de confirmar";

        const voucher = document.getElementById("voucher");

        if (!voucher) {
            alert("No se encontró el espacio de la comanda en index.html.");
            return;
        }

        // VOUCHER HTML
        voucher.innerHTML = `

            <div style="text-align:center;">

                <h2>CHARDING</h2>

                <p>Broastería y Chifa</p>

                <h3>COMANDA - PEDIDO</h3>

                <p><strong>${escaparHTML(numeroPedido)}</strong></p>

                <p>${escaparHTML(fechaPedido)}</p>

            </div>

            <div class="linea-voucher"></div>

            <p>
                <strong>Cliente:</strong>
                ${escaparHTML(nombreCliente)}
            </p>

            <p>
                <strong>Teléfono:</strong>
                ${escaparHTML(telefonoCliente || "No indicado")}
            </p>

            ${correoCliente ? `
                <p>
                    <strong>Correo:</strong>
                    ${escaparHTML(correoCliente)}
                </p>
            ` : ""}

            <p>
                <strong>Entrega:</strong>
                ${esDelivery ? "Delivery" : "Recojo en el local"}
            </p>

            ${esDelivery ? `
                <p>
                    <strong>Dirección:</strong>
                    ${escaparHTML(direccionCliente)}
                </p>
            ` : ""}

            <p>
                <strong>Pago:</strong>
                ${escaparHTML(metodoPago)}
            </p>

            ${metodoPago === "Transferencia bancaria" ? `
                <div class="datos-transferencia-voucher">
                    <p><strong>Banco:</strong> Banco de la Nación</p>
                    <p><strong>Titular:</strong> ${titularCuentaBN}</p>
                    <p><strong>Cuenta de ahorros:</strong> ${numeroCuentaBN}</p>
                </div>
            ` : ""}

            <p>
                <strong>Estado del pago:</strong>
                ${escaparHTML(estadoPago)}
            </p>

            <div class="linea-voucher"></div>

            <table>
                ${filasVoucher}
            </table>

            <div class="linea-voucher"></div>

            <p>Subtotal: S/ ${formatoSoles(subtotalGeneral)}</p>
            <p>Delivery: S/ ${formatoSoles(envio)}</p>

            <p class="total-voucher">
                TOTAL: S/ ${formatoSoles(total)}
            </p>

            <div class="linea-voucher"></div>

            <p style="text-align:center;">
                ¡Gracias por tu preferencia!
            </p>

        `;


        // MENSAJE WHATSAPP
        let mensaje =
            '¡Hola! Quisiera realizar un pedido en CHARDING.\n\n';

        mensaje += "NÚMERO DE PEDIDO: " + numeroPedido + "\n";
        mensaje += "FECHA: " + fechaPedido + "\n";
        mensaje += "CLIENTE: " + nombreCliente + "\n";

        mensaje += "TELÉFONO: " +
            (telefonoCliente || "No indicado") + "\n";

        if (correoCliente) {
            mensaje += "CORREO: " + correoCliente + "\n";
        }

        if (esDelivery) {
            mensaje += "DIRECCIÓN: " + direccionCliente + "\n";
        }

        mensaje += "\nPRODUCTOS:\n";
        mensaje += mensajeProductos;

        mensaje += "\nENTREGA: " +
            (esDelivery ? "Delivery" : "Recojo en el local");

        mensaje += "\nDELIVERY: S/ " + formatoSoles(envio);
        mensaje += "\nSUBTOTAL: S/ " + formatoSoles(subtotalGeneral);
        mensaje += "\nTOTAL: S/ " + formatoSoles(total);
        mensaje += "\nMÉTODO DE PAGO: " + metodoPago;

        if (metodoPago === "Transferencia bancaria") {
            mensaje += "\n\nDATOS PARA TRANSFERENCIA:";
            mensaje += "\nBanco: Banco de la Nación";
            mensaje += "\nTitular: " + titularCuentaBN;
            mensaje += "\nCuenta de ahorros: " + numeroCuentaBN;
        }

        mensaje += "\nESTADO DEL PAGO: " + estadoPago;

        // DATOS PARA EL PNG
        const datosComanda = {

            numeroPedido: numeroPedido,
            fecha: fechaPedido,
            cliente: nombreCliente,
            telefono: telefonoCliente || "No indicado",

            entrega: esDelivery
                ? "Delivery"
                : "Recojo en el local",

            direccion: esDelivery
                ? direccionCliente
                : "",

            pago: metodoPago,
            estado: estadoPago,

            cuenta: metodoPago === "Transferencia bancaria"
                ? numeroCuentaBN
                : "",

            productos: carrito.map(function(item) {
                return {
                    nombre: item.nombre,
                    precio: item.precio,
                    cantidad: item.cantidad
                };
            }),

            subtotal: subtotalGeneral,
            delivery: envio,
            total: total

        };

        // BLOQUEAR PEDIDO DURANTE SU PREPARACIÓN
        pedidoEnProceso = true;
        botonFinalizar.disabled = true;
        botonFinalizar.textContent = "Preparando pedido...";

        function liberarPedido() {
            pedidoEnProceso = false;
            botonFinalizar.disabled = false;
            botonFinalizar.textContent = "Finalizar pedido";
        }

        try {

            const archivoComanda =
                await generarImagenComanda(datosComanda);

            mostrarResumenPedido({

                numero: numeroPedido,
                cliente: nombreCliente,

                entrega: esDelivery
                    ? "Delivery"
                    : "Recojo en el local",

                pago: metodoPago,
                total: total

            }, function() {

                compartirComandaWhatsApp(
                    archivoComanda,
                    mensaje
                );

                carrito = [];
                actualizarCarrito();

                if (ventanaCarrito) {
                    ventanaCarrito.style.display = "none";
                }

                mostrarNotificacion(
                    "Pedido preparado. Continúa con WhatsApp."
                );

                liberarPedido();

            }, function() {

                liberarPedido();

                mostrarNotificacion(
                    "Pedido conservado. Puedes seguir modificándolo."
                );

            });

        } catch (error) {

            console.error("Error al preparar el pedido:", error);

            alert(
                "No se pudo preparar el voucher. " +
                "Inténtalo nuevamente."
            );

            liberarPedido();
        }

    });

}

// ======================================================
// INFORMACIÓN SEGÚN EL MÉTODO DE PAGO
// ======================================================

const opcionesPago = document.querySelectorAll(
    'input[name="metodo-pago"]'
);

const informacionYape =
    document.getElementById("informacion-yape");

const informacionEfectivo =
    document.getElementById("informacion-efectivo");

const informacionTransferencia =
    document.getElementById("informacion-transferencia");

function actualizarInformacionPago() {

    const pago = document.querySelector(
        'input[name="metodo-pago"]:checked'
    );

    if (informacionYape) {
        informacionYape.style.display =
            pago && pago.value === "Yape" ? "block" : "none";
    }

    if (informacionEfectivo) {
        informacionEfectivo.style.display =
            pago && pago.value === "Efectivo" ? "block" : "none";
    }

    if (informacionTransferencia) {
        informacionTransferencia.style.display =
            pago && pago.value === "Transferencia bancaria"
                ? "block"
                : "none";
    }

}

opcionesPago.forEach(function(opcion) {
    opcion.addEventListener("change", actualizarInformacionPago);
});

actualizarInformacionPago();

// ======================================================
// COPIAR NÚMERO DE YAPE
// ======================================================

const botonCopiarYape = document.getElementById("copiar-yape");

if (botonCopiarYape) {

    botonCopiarYape.addEventListener("click", async function() {

        try {

            await navigator.clipboard.writeText(numeroYape);

            botonCopiarYape.textContent = "✓ Número copiado";

            setTimeout(function() {
                botonCopiarYape.textContent = "📋 Copiar número de Yape";
            }, 2000);

        } catch (error) {

            alert(
                "No se pudo copiar el número. " +
                "Puedes copiarlo manualmente: " + numeroYape
            );

        }

    });

}

// ======================================================
// COPIAR CUENTA BANCO DE LA NACIÓN
// ======================================================

const botonCopiarCuenta = document.getElementById("copiar-cuenta-bn");

if (botonCopiarCuenta) {

    botonCopiarCuenta.addEventListener("click", async function() {

        try {

            await navigator.clipboard.writeText(numeroCuentaBN);

            botonCopiarCuenta.textContent = "✓ Cuenta copiada";

            setTimeout(function() {
                botonCopiarCuenta.textContent = "Copiar número de cuenta";
            }, 2000);

        } catch (error) {

            alert(
                "Copia manualmente este número: " + numeroCuentaBN
            );

        }

    });

}

// ======================================================
// INICIALIZAR CARRITO
// ======================================================

actualizarCarrito();

console.log("Sistema de pedidos CHARDING configurado correctamente.");

// ======================================================
// REGISTRAR APLICACIÓN PWA
// ======================================================

if ("serviceWorker" in navigator) {

    window.addEventListener("load", function() {

        if (
            location.protocol === "http:" ||
            location.protocol === "https:"
        ) {

            navigator.serviceWorker.register("./service-worker.js")

                .then(function() {
                    console.log(
                        "Aplicación CHARDING preparada para instalarse."
                    );
                })

                .catch(function(error) {
                    console.error(
                        "Error al registrar la aplicación:",
                        error
                    );
                });

        } else {

            console.info(
                "PWA: abre CHARDING mediante un servidor local."
            );

        }

    });

}
