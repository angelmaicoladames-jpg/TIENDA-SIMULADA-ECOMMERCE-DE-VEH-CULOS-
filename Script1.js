// script.js (ES6+)
document.addEventListener('DOMContentLoaded', () => {
    // Config / Selectors
    const API_URL = 'https://raw.githubusercontent.com/JUANCITOPENA/Pagina_Vehiculos_Ventas/refs/heads/main/vehiculos.json';
    const productsContainer = document.getElementById('productsContainer');
    const loadingSpinner = document.getElementById('loadingSpinner');
    const searchInput = document.getElementById('searchInput');
    const cartCountSpan = document.getElementById('cartCount');
    const cartItemsContainer = document.getElementById('cartItems');
    const cartTotalSpan = document.getElementById('cartTotal');
    const yearSpan = document.getElementById('year');

    // Modales / inputs
    const quantityModalEl = document.getElementById('quantityModal');
    const quantityModal = new bootstrap.Modal(quantityModalEl);
    const addToCartBtnModal = document.getElementById('addToCartBtn');
    const quantityInput = document.getElementById('quantityInput');

    const cartModalEl = document.getElementById('cartModal');
    const paymentModalEl = document.getElementById('paymentModal');
    const paymentModal = new bootstrap.Modal(paymentModalEl);
    const processPaymentBtn = document.getElementById('processPaymentBtn');

    const detailsModalEl = document.getElementById('detailsModal');
    const detailsModal = new bootstrap.Modal(detailsModalEl);
    const detailImage = document.getElementById('detailImage');
    const detailList = document.getElementById('detailList');
    const detailAddToCart = document.getElementById('detailAddToCart');

    // State
    let vehiclesData = [];
    let cart = [];
    let currentSelectedVehicle = null;

    // Init
    yearSpan.textContent = new Date().getFullYear();
    loadCartFromStorage();
    loadVehicles();

    // Load vehicles (fetch)
    async function loadVehicles() {
        show(loadingSpinner);
        try {
            const res = await fetch(API_URL);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const json = await res.json();
            // handle shape: either array or {vehiculos: [...]}
            vehiclesData = Array.isArray(json) ? json : (json.vehiculos || []);
            hide(loadingSpinner);
            displayVehicles(vehiclesData);
        } catch (err) {
            hide(loadingSpinner);
            console.error('Error cargando JSON', err);
            productsContainer.innerHTML = `<div class="col-12"><div class="alert alert-danger" role="alert">No se pudieron cargar los vehículos. Intenta de nuevo más tarde.</div></div>`;
        }
    }

    // Helpers show/hide
    function show(el) { if (el) el.style.display = 'flex'; }
    function hide(el) { if (el) el.style.display = 'none'; }

    // Display vehicles
    function displayVehicles(list) {
        productsContainer.innerHTML = '';
        if (!list || list.length === 0) {
            productsContainer.innerHTML = `<div class="col-12"><p class="text-muted">No hay vehículos que coincidan.</p></div>`;
            return;
        }

        list.forEach(vehicle => {
            const col = document.createElement('div');
            col.className = 'col-md-4 col-sm-6 mb-4';

            const card = document.createElement('article');
            card.className = 'card card-product h-100';
            card.setAttribute('role', 'article');
            card.innerHTML = `
        <img src="${escapeHtml(vehicle.imagen || '')}" loading="lazy" class="card-img-top" alt="${escapeHtml(vehicle.marca || '')} ${escapeHtml(vehicle.modelo || '')}">
        <div class="card-body d-flex flex-column">
          <h3 class="card-title h6">${escapeHtml(vehicle.marca)} ${escapeHtml(vehicle.modelo)}</h3>
          <p class="card-text text-muted small mb-1">${escapeHtml(vehicle.categoria || '')} • ${escapeHtml(stripEmoji(vehicle.tipo || ''))}</p>
          <p class="fw-bold mb-2">$ ${formatNumber(vehicle.precio_venta)}</p>
          <div class="mt-auto d-flex gap-2">
            <button class="btn btn-outline-secondary viewDetailsBtn" data-codigo="${vehicle.codigo}" type="button" aria-label="Ver detalles de ${escapeHtml(vehicle.marca)} ${escapeHtml(vehicle.modelo)}">Ver detalle</button>
            <button class="btn btn-primary addToCartBtn" data-codigo="${vehicle.codigo}" type="button" aria-label="Añadir ${escapeHtml(vehicle.marca)} ${escapeHtml(vehicle.modelo)} al carrito">Añadir al Carrito</button>
          </div>
        </div>
      `;
            col.appendChild(card);
            productsContainer.appendChild(col);
        });

        // After rendering, add listeners if needed (delegation covers details btn)
        addAddToCartListeners();
    }

    // Remove emoji characters (simple)
    function stripEmoji(str) {
        return String(str).replace(/([\u{1F300}-\u{1F6FF}\u{1F900}-\u{1F9FF}\u{2600}-\u{26FF}])/gu, '').trim();
    }

    // Escape basic HTML
    function escapeHtml(text = '') {
        return String(text).replace(/[&<>"'`]/g, s => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": "&#39;", "`": "&#96;" })[s]);
    }

    function formatNumber(n) {
        const num = Number(n) || 0;
        return num.toLocaleString();
    }

    // Filtering
    function filterVehicles() {
        const q = (searchInput.value || '').toLowerCase().trim();
        if (!q) return displayVehicles(vehiclesData);
        const filtered = vehiclesData.filter(v =>
            (v.marca || '').toLowerCase().includes(q) ||
            (v.modelo || '').toLowerCase().includes(q) ||
            (v.categoria || '').toLowerCase().includes(q)
        );
        displayVehicles(filtered);
    }

    // Debounce for search
    function debounce(fn, wait = 250) {
        let t;
        return (...args) => {
            clearTimeout(t);
            t = setTimeout(() => fn(...args), wait);
        };
    }

    searchInput.addEventListener('input', debounce(filterVehicles, 250));

    // CART: persistence
    function loadCartFromStorage() {
        try {
            const raw = localStorage.getItem('garage_cart');
            if (raw) cart = JSON.parse(raw);
        } catch (e) { console.warn('Error leyendo carrito', e); }
        updateCartUI();
    }

    function saveCartToStorage() {
        try {
            localStorage.setItem('garage_cart', JSON.stringify(cart));
        } catch (e) { console.warn('Error guardando carrito', e); }
    }

    // Add-to-cart listeners (for Add buttons) - attach click handlers
    function addAddToCartListeners() {
        document.querySelectorAll('.addToCartBtn').forEach(btn => {
            // remove prior if any
            btn.onclick = onAddBtnClick;
        });
    }

    function onAddBtnClick(e) {
        const codigo = parseInt(e.currentTarget.getAttribute('data-codigo'));
        const vehicle = vehiclesData.find(v => Number(v.codigo) === Number(codigo));
        if (!vehicle) return;
        currentSelectedVehicle = vehicle;
        quantityInput.value = 1;
        quantityModal.show();
    }

    // Quantity modal confirm
    addToCartBtnModal.addEventListener('click', () => {
        const qty = parseInt(quantityInput.value) || 0;
        if (qty <= 0) {
            alert('Ingrese una cantidad válida.');
            return;
        }
        if (!currentSelectedVehicle) {
            alert('Vehículo no seleccionado.');
            quantityModal.hide();
            return;
        }
        addItemToCart(currentSelectedVehicle, qty);
        quantityModal.hide();
    });

    // Add or update item in cart
    function addItemToCart(vehicle, qty) {
        const code = Number(vehicle.codigo);
        const idx = cart.findIndex(i => Number(i.codigo) === code);
        if (idx > -1) {
            cart[idx].quantity += qty;
        } else {
            cart.push({
                imagen: vehicle.imagen || '',
                logo: vehicle.logo || '',
                codigo: code,
                marca: vehicle.marca || '',
                modelo: vehicle.modelo || '',
                precio: Number(vehicle.precio_venta) || 0,
                quantity: qty
            });
        }
        updateCartUI();
        saveCartToStorage();
        cartCountSpan.classList.add('pulse');
        setTimeout(() => cartCountSpan.classList.remove('pulse'), 500);
    }

    // Update cart UI inside modal
    function updateCartUI() {
        cartItemsContainer.innerHTML = '';
        let total = 0;
        let totalQty = 0;
        if (!cart || cart.length === 0) {
            cartItemsContainer.innerHTML = '<p class="text-muted">Tu carrito está vacío.</p>';
        } else {
            cart.forEach(item => {
                const subtotal = item.precio * item.quantity;
                total += subtotal;
                totalQty += item.quantity;

                const row = document.createElement('div');
                row.className = 'd-flex align-items-center gap-3 mb-3 border-bottom pb-2';

                row.innerHTML = `
          <img src="${escapeHtml(item.imagen)}" alt="${escapeHtml(item.marca)} ${escapeHtml(item.modelo)}" width="90" height="56" style="object-fit:cover;border-radius:6px;">
          <div class="flex-grow-1">
            <strong>${escapeHtml(item.marca)} ${escapeHtml(item.modelo)}</strong>
            <div class="small text-muted">Cantidad: ${item.quantity}</div>
          </div>
          <div class="text-end">
            <div>$ ${formatNumber(subtotal)}</div>
            <button class="btn btn-sm btn-outline-danger removeItemBtn mt-2" data-codigo="${item.codigo}" aria-label="Eliminar ${escapeHtml(item.marca)} ${escapeHtml(item.modelo)}">Eliminar</button>
          </div>
        `;
                cartItemsContainer.appendChild(row);
            });
        }

        cartTotalSpan.textContent = `$ ${formatNumber(total)}`;
        cartCountSpan.textContent = totalQty;

        // attach remove listeners
        cartItemsContainer.querySelectorAll('.removeItemBtn').forEach(btn => {
            btn.onclick = (e) => {
                const code = Number(e.currentTarget.getAttribute('data-codigo'));
                cart = cart.filter(it => Number(it.codigo) !== code);
                updateCartUI();
                saveCartToStorage();
            };
        });
    }

    // Checkout: open payment modal (only if cart has items)
    document.getElementById('checkoutBtn').addEventListener('click', () => {
        if (!cart || cart.length === 0) {
            alert('El carrito está vacío.');
            return;
        }
        // show payment modal
        const pm = new bootstrap.Modal(paymentModalEl);
        pm.show();
    });

    // Process payment (simulate) and generate invoice
    processPaymentBtn.addEventListener('click', async () => {
        const payer = document.getElementById('payerName').value || 'Cliente';
        // Minimal validation
        if (!document.getElementById('payerName').value) {
            alert('Ingrese el nombre del titular.');
            return;
        }
        // Generate invoice PDF
        await generateInvoicePDF(payer);
        // clear cart
        cart = [];
        saveCartToStorage();
        updateCartUI();
        // hide modals
        try { bootstrap.Modal.getInstance(paymentModalEl)?.hide(); } catch (e) { }
        try { bootstrap.Modal.getInstance(cartModalEl)?.hide(); } catch (e) { }
        alert('Pago simulado exitoso. Se descargó la factura en PDF.');
    });

    // Generate PDF using jsPDF
    async function generateInvoicePDF(payerName = 'Cliente') {
        try {
            const { jsPDF } = window.jspdf;
            const doc = new jsPDF({ unit: 'pt', format: 'a4' });
            const left = 40;
            let y = 50;
            doc.setFontSize(18);
            doc.text('GarageOnline - Factura', left, y);
            doc.setFontSize(11);
            y += 20;
            doc.text(`Cliente: ${payerName}`, left, y);
            y += 16;
            doc.text(`Fecha: ${new Date().toLocaleString()}`, left, y);
            y += 20;
            doc.text('Detalle de la compra:', left, y);
            y += 16;

            let total = 0;
            cart.forEach((item, i) => {
                const line = `${i + 1}. ${item.marca} ${item.modelo} — Cant: ${item.quantity} — Subtotal: $${formatNumber(item.precio * item.quantity)}`;
                doc.text(line, left, y);
                y += 14;
                total += item.precio * item.quantity;
                // new page if necessary
                if (y > 750) { doc.addPage(); y = 40; }
            });

            y += 10;
            doc.setFontSize(12);
            doc.text(`Total: $ ${formatNumber(total)}`, left, y);
            // Save file
            doc.save(`Factura_GarageOnline_${Date.now()}.pdf`);
        } catch (err) {
            console.error('Error generando PDF:', err);
            alert('No se pudo generar la factura PDF.');
        }
    }

    // Delegated click listener on #productsContainer for details button (single listener)
    productsContainer.addEventListener('click', (e) => {
        // EXACT match: check the exact element clicked
        if (e.target && e.target.matches && e.target.matches('.viewDetailsBtn')) {
            const codigo = Number(e.target.getAttribute('data-codigo'));
            const vehicle = vehiclesData.find(v => Number(v.codigo) === codigo);
            if (!vehicle) return;
            openDetailsModal(vehicle);
        }
    });

    // Open details modal showing large image + list + Add to cart button
    function openDetailsModal(vehicle) {
        currentSelectedVehicle = vehicle;
        detailImage.src = vehicle.imagen || '';
        detailImage.alt = `${vehicle.marca || ''} ${vehicle.modelo || ''}`;
        detailList.innerHTML = '';

        const fields = [
            ['Marca', vehicle.marca],
            ['Modelo', vehicle.modelo],
            ['Categoría', vehicle.categoria],
            ['Tipo', stripEmoji(vehicle.tipo || '')],
            ['Precio', `$ ${formatNumber(vehicle.precio_venta)}`],
            ['Código', vehicle.codigo]
        ];

        fields.forEach(([k, v]) => {
            const li = document.createElement('li');
            li.className = 'list-group-item';
            li.textContent = `${k}: ${v ?? ''}`;
            detailList.appendChild(li);
        });

        detailAddToCart.onclick = () => {
            // reuse quantity modal flow
            quantityInput.value = 1;
            quantityModal.show();
        };

        detailsModal.show();
    }

    // Global error fallback (logging)
    window.addEventListener('error', (ev) => console.error('Error global:', ev));

});
