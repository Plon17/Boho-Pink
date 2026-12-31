(function () {
  'use strict';

  // Fallback configuration used if data/config.json fails to load
  const DEFAULT_CONFIG = {
    storeName: 'Boho Pink',
    whatsappNumber: '50400000000',
    currencySymbol: 'L.',
    instagramUrl: 'https://instagram.com/placeholder'
  };

  const CART_STORAGE_KEY = 'boho_pink_cart_v1';

  const state = {
    config: { ...DEFAULT_CONFIG },
    products: [],
    featured: [],
    category: 'Todo',
    searchQuery: '',
    carouselIndex: 0,
    cart: loadCart(),
    activeProduct: null,
    selectedVariant: null,
    modalQty: 1
  };

  // DOM References
  const el = {
    headerStoreName: document.getElementById('header-store-name'),
    footerStoreName: document.getElementById('footer-store-name'),
    footerInstagram: document.getElementById('footer-instagram-link'),
    floatingWhatsapp: document.getElementById('floating-whatsapp'),
    year: document.getElementById('year'),

    // Navigation
    desktopDropdown: document.getElementById('desktop-dropdown'),
    desktopDropdownBtn: document.getElementById('desktop-dropdown-btn'),
    menuToggle: document.getElementById('menu-toggle'),
    mobileDrawer: document.getElementById('mobile-drawer'),
    mobileProductsToggle: document.getElementById('mobile-products-toggle'),
    mobileProductsPanel: document.getElementById('mobile-products-panel'),
    backdrop: document.getElementById('drawer-backdrop'),

    // Carousel
    carouselViewport: document.getElementById('carousel-viewport'),
    carouselTrack: document.getElementById('carousel-track'),
    carouselDots: document.getElementById('carousel-dots'),
    carouselPrev: document.getElementById('carousel-prev'),
    carouselNext: document.getElementById('carousel-next'),

    // Catalog
    searchInput: document.getElementById('search-input'),
    filterPills: document.getElementById('filter-pills'),
    productGrid: document.getElementById('product-grid'),
    resultsCount: document.getElementById('results-count'),
    emptyState: document.getElementById('empty-state'),

    // Quick-View Modal
    modal: document.getElementById('product-modal'),
    modalCloseBtn: document.getElementById('modal-close-btn'),
    modalImg: document.getElementById('modal-product-image'),
    modalCategory: document.getElementById('modal-product-category'),
    modalStockPill: document.getElementById('modal-stock-pill'),
    modalTitle: document.getElementById('modal-product-title'),
    modalPrice: document.getElementById('modal-product-price'),
    modalDesc: document.getElementById('modal-product-description'),
    modalVariantsWrap: document.getElementById('modal-variants-wrap'),
    modalVariantPills: document.getElementById('modal-variant-pills'),
    modalQtyMinus: document.getElementById('modal-qty-minus'),
    modalQtyValue: document.getElementById('modal-qty-value'),
    modalQtyPlus: document.getElementById('modal-qty-plus'),
    modalAddBtn: document.getElementById('modal-add-to-cart'),

    // Cart Drawer
    cartOpenBtn: document.getElementById('cart-open-btn'),
    cartCloseBtn: document.getElementById('cart-close-btn'),
    cartBadge: document.getElementById('cart-badge'),
    cartDrawer: document.getElementById('cart-drawer'),
    cartItemsArea: document.getElementById('cart-items-area'),
    cartTotalValue: document.getElementById('cart-total-value'),
    checkoutForm: document.getElementById('checkout-form'),
    customerName: document.getElementById('customer-name'),
    nameError: document.getElementById('name-error'),
    deliveryType: document.getElementById('delivery-type'),
    addressWrap: document.getElementById('address-field-wrap'),
    customerAddress: document.getElementById('customer-address'),
    whatsappBtn: document.getElementById('whatsapp-checkout-btn'),

    // Toast
    toast: document.getElementById('toast')
  };

  let toastTimer = null;
  let carouselTimer = null;
  let carouselPaused = false;
  let mobileMenuOpen = false;
  let cartOpen = false;
  let modalOpen = false;
  let touchStartX = 0;
  const CAROUSEL_INTERVAL_MS = 4500;

  // Helpers
  function formatPrice(amount) {
    const num = Number(amount) || 0;
    return `${state.config.currencySymbol} ${num.toFixed(2)}`;
  }

  function loadCart() {
    try {
      const saved = window.localStorage.getItem(CART_STORAGE_KEY);
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveCart() {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(state.cart));
    } catch {
      // Ignore storage quota errors
    }
  }

  function showToast(message) {
    if (!el.toast) return;
    el.toast.textContent = message;
    el.toast.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      el.toast.hidden = true;
    }, 2400);
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function updateBodyScrollLock() {
    document.body.classList.toggle('no-scroll', mobileMenuOpen || cartOpen || modalOpen);
  }

  function showBackdrop() {
    el.backdrop.hidden = false;
    window.requestAnimationFrame(function () {
      el.backdrop.classList.add('is-open');
    });
  }

  function hideBackdropIfIdle() {
    if (mobileMenuOpen || cartOpen) return;
    el.backdrop.classList.remove('is-open');
    window.setTimeout(function () {
      if (!mobileMenuOpen && !cartOpen) {
        el.backdrop.hidden = true;
      }
    }, 220);
  }

  // Initialization
  async function init() {
    if (el.year) {
      el.year.textContent = String(new Date().getFullYear());
    }

    try {
      const [configRes, productsRes] = await Promise.all([
        fetch('data/config.json'),
        fetch('data/products.json')
      ]);

      if (configRes.ok) {
        state.config = { ...DEFAULT_CONFIG, ...(await configRes.json()) };
      }

      if (productsRes.ok) {
        state.products = await productsRes.json();
      } else {
        throw new Error('Could not load products.json');
      }
    } catch (error) {
      console.error('Error loading boutique data:', error);
      el.emptyState.hidden = false;
      el.emptyState.textContent = 'No se pudo cargar el catálogo. Asegúrate de abrir la página desde un servidor local o GitHub Pages.';
    }

    state.featured = state.products.filter(function (item) {
      return Boolean(item.featured);
    }).slice(0, 5);

    applyConfig();
    renderCarousel();
    renderCatalog();
    renderCart();
    bindEvents();
  }

  function applyConfig() {
    el.headerStoreName.textContent = state.config.storeName;
    el.footerStoreName.textContent = state.config.storeName;
    el.footerInstagram.href = state.config.instagramUrl;
    el.floatingWhatsapp.href = `https://wa.me/${state.config.whatsappNumber}`;
  }

  // Featured Carousel
  function renderCarousel() {
    if (!state.featured.length) {
      el.carouselTrack.innerHTML = '';
      el.carouselDots.innerHTML = '';
      return;
    }

    el.carouselTrack.innerHTML = state.featured
      .map(function (product) {
        return `
          <div class="carousel-slide">
            <button type="button" class="featured-card" data-product-id="${escapeHtml(product.id)}">
              <div class="featured-image-wrap">
                <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" class="featured-image" />
              </div>
              <div class="featured-info">
                <span class="featured-tag">${escapeHtml(product.category)}</span>
                <h3 class="featured-title">${escapeHtml(product.name)}</h3>
                <p class="featured-price">${formatPrice(product.price)}</p>
                <p class="featured-desc">${escapeHtml(product.description)}</p>
                <span class="featured-cta">Ver producto</span>
              </div>
            </button>
          </div>
        `;
      })
      .join('');

    el.carouselDots.innerHTML = state.featured
      .map(function (_, idx) {
        return `<button type="button" class="carousel-dot${idx === 0 ? ' is-active' : ''}" role="tab" aria-selected="${idx === 0}" aria-label="Ir al destacado ${idx + 1}" data-slide-index="${idx}"></button>`;
      })
      .join('');

    updateCarouselPosition();
    startCarouselAutoplay();
  }

  function startCarouselAutoplay() {
    stopCarouselAutoplay();
    if (state.featured.length <= 1 || carouselPaused) return;
    carouselTimer = window.setInterval(function () {
      goToSlide(state.carouselIndex + 1, false);
    }, CAROUSEL_INTERVAL_MS);
  }

  function stopCarouselAutoplay() {
    if (carouselTimer !== null) {
      window.clearInterval(carouselTimer);
      carouselTimer = null;
    }
  }

  function updateCarouselPosition() {
    const total = state.featured.length;
    if (!total) return;

    el.carouselTrack.style.transform = `translateX(-${state.carouselIndex * 100}%)`;
    el.carouselDots.querySelectorAll('.carousel-dot').forEach(function (dot, idx) {
      const active = idx === state.carouselIndex;
      dot.classList.toggle('is-active', active);
      dot.setAttribute('aria-selected', String(active));
    });
  }

  function goToSlide(index, resetTimer) {
    const total = state.featured.length;
    if (!total) return;
    state.carouselIndex = (index + total) % total;
    updateCarouselPosition();
    if (resetTimer) {
      startCarouselAutoplay();
    }
  }

  // Catalog Filtering & Grid
  function getFilteredProducts() {
    const query = state.searchQuery.trim().toLowerCase();
    return state.products.filter(function (product) {
      const matchesCategory = state.category === 'Todo' || product.category === state.category;
      const matchesSearch =
        !query ||
        product.name.toLowerCase().includes(query) ||
        product.category.toLowerCase().includes(query) ||
        product.description.toLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    });
  }

  function renderCatalog() {
    const items = getFilteredProducts();
    const countLabel = items.length === 1 ? '1 producto' : `${items.length} productos`;
    el.resultsCount.textContent = countLabel;

    syncCategoryUI();

    if (!items.length) {
      el.productGrid.innerHTML = '';
      if (state.products.length > 0) {
        el.emptyState.hidden = false;
      }
      return;
    }

    el.emptyState.hidden = true;
    el.productGrid.innerHTML = items
      .map(function (product) {
        const badge = !product.inStock ? '<span class="stock-badge">Agotado</span>' : '';
        return `
          <button type="button" class="product-card" data-product-id="${escapeHtml(product.id)}">
            <div class="product-image-wrap">
              <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" class="product-image" loading="lazy" />
              ${badge}
            </div>
            <div class="product-body">
              <h3 class="product-title">${escapeHtml(product.name)}</h3>
              <p class="product-price">${formatPrice(product.price)}</p>
            </div>
          </button>
        `;
      })
      .join('');
  }

  function syncCategoryUI() {
    document.querySelectorAll('[data-category]').forEach(function (btn) {
      const active = btn.getAttribute('data-category') === state.category;
      btn.classList.toggle('is-active', active);
    });
  }

  function selectCategory(category, shouldScroll) {
    state.category = category;
    renderCatalog();
    closeDesktopDropdown();
    closeMobileMenu();

    if (shouldScroll) {
      const section = document.getElementById('productos');
      if (section) {
        section.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }

  // Quick-View Modal
  function openProductModal(productId) {
    const product = state.products.find(function (p) {
      return p.id === productId;
    });
    if (!product) return;

    state.activeProduct = product;
    state.modalQty = 1;
    state.selectedVariant = Array.isArray(product.variants) && product.variants.length ? product.variants[0] : null;

    el.modalImg.src = product.image;
    el.modalImg.alt = product.name;
    el.modalCategory.textContent = product.category;
    el.modalTitle.textContent = product.name;
    el.modalPrice.textContent = formatPrice(product.price);
    el.modalDesc.textContent = product.description;
    el.modalQtyValue.textContent = '1';

    if (product.inStock) {
      el.modalStockPill.textContent = 'Disponible';
      el.modalStockPill.className = 'stock-pill in-stock';
      el.modalAddBtn.disabled = false;
      el.modalAddBtn.textContent = 'Agregar al carrito';
    } else {
      el.modalStockPill.textContent = 'Agotado';
      el.modalStockPill.className = 'stock-pill out-of-stock';
      el.modalAddBtn.disabled = true;
      el.modalAddBtn.textContent = 'Agotado';
    }

    if (Array.isArray(product.variants) && product.variants.length) {
      el.modalVariantsWrap.hidden = false;
      el.modalVariantPills.innerHTML = product.variants
        .map(function (variant, idx) {
          return `<button type="button" class="variant-pill${idx === 0 ? ' is-active' : ''}" data-variant="${escapeHtml(variant)}">${escapeHtml(variant)}</button>`;
        })
        .join('');
    } else {
      el.modalVariantsWrap.hidden = true;
      el.modalVariantPills.innerHTML = '';
    }

    modalOpen = true;
    el.modal.hidden = false;
    updateBodyScrollLock();
    window.requestAnimationFrame(function () {
      el.modal.classList.add('is-open');
    });
  }

  function closeProductModal() {
    if (!modalOpen) return;
    modalOpen = false;
    el.modal.classList.remove('is-open');
    updateBodyScrollLock();
    window.setTimeout(function () {
      if (!modalOpen) {
        el.modal.hidden = true;
      }
    }, 220);
  }

  // Shopping Bag Operations
  function addActiveProductToCart() {
    const product = state.activeProduct;
    if (!product || !product.inStock) return;

    const variant = state.selectedVariant || '';
    const existing = state.cart.find(function (item) {
      return item.id === product.id && item.variant === variant;
    });

    if (existing) {
      existing.qty += state.modalQty;
    } else {
      state.cart.push({
        id: product.id,
        name: product.name,
        price: product.price,
        image: product.image,
        variant: variant,
        qty: state.modalQty
      });
    }

    saveCart();
    renderCart();
    closeProductModal();
    showToast('Agregado a tu bolsa');
  }

  function updateCartItemQty(index, delta) {
    const item = state.cart[index];
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) {
      state.cart.splice(index, 1);
    }
    saveCart();
    renderCart();
  }

  function removeCartItem(index) {
    state.cart.splice(index, 1);
    saveCart();
    renderCart();
  }

  function getCartTotal() {
    return state.cart.reduce(function (sum, item) {
      return sum + Number(item.price) * Number(item.qty);
    }, 0);
  }

  function renderCart() {
    const itemCount = state.cart.reduce(function (sum, item) {
      return sum + Number(item.qty);
    }, 0);

    el.cartBadge.textContent = String(itemCount);
    el.cartTotalValue.textContent = formatPrice(getCartTotal());
    el.whatsappBtn.disabled = state.cart.length === 0;

    if (!state.cart.length) {
      el.cartItemsArea.innerHTML = '<p class="cart-empty">Tu bolsa está vacía. Explora el catálogo y agrega tus productos favoritos.</p>';
      return;
    }

    el.cartItemsArea.innerHTML = state.cart
      .map(function (item, idx) {
        const subtotal = formatPrice(Number(item.price) * Number(item.qty));
        const variantHtml = item.variant
          ? `<p class="cart-item-variant">Opción: ${escapeHtml(item.variant)}</p>`
          : '';
        return `
          <div class="cart-item">
            <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" class="cart-item-img" />
            <div class="cart-item-details">
              <div class="cart-item-top">
                <h3 class="cart-item-name">${escapeHtml(item.name)}</h3>
                <button type="button" class="cart-remove-btn" data-remove-index="${idx}" aria-label="Eliminar ${escapeHtml(item.name)}">Quitar</button>
              </div>
              ${variantHtml}
              <div class="cart-item-bottom">
                <div class="cart-qty">
                  <button type="button" data-qty-index="${idx}" data-qty-delta="-1" aria-label="Disminuir cantidad">−</button>
                  <span>${item.qty}</span>
                  <button type="button" data-qty-index="${idx}" data-qty-delta="1" aria-label="Aumentar cantidad">+</button>
                </div>
                <span class="cart-item-subtotal">${subtotal}</span>
              </div>
            </div>
          </div>
        `;
      })
      .join('');
  }

  function openCartDrawer() {
    closeMobileMenu();
    cartOpen = true;
    el.cartDrawer.hidden = false;
    showBackdrop();
    updateBodyScrollLock();
    window.requestAnimationFrame(function () {
      el.cartDrawer.classList.add('is-open');
    });
  }

  function closeCartDrawer() {
    if (!cartOpen) return;
    cartOpen = false;
    el.cartDrawer.classList.remove('is-open');
    hideBackdropIfIdle();
    updateBodyScrollLock();
    window.setTimeout(function () {
      if (!cartOpen) {
        el.cartDrawer.hidden = true;
      }
    }, 260);
  }

  function handleWhatsAppCheckout(event) {
    event.preventDefault();
    if (!state.cart.length) return;

    const name = el.customerName.value.trim();
    if (!name) {
      el.nameError.hidden = false;
      el.customerName.focus();
      return;
    }
    el.nameError.hidden = true;

    const delivery = el.deliveryType.value;
    const address = el.customerAddress.value.trim();

    const lines = [
      `Hola ${state.config.storeName}, me gustaría hacer el siguiente pedido:`,
      ''
    ];

    state.cart.forEach(function (item) {
      const variantText = item.variant ? ` (${item.variant})` : '';
      const subtotal = formatPrice(Number(item.price) * Number(item.qty));
      lines.push(`• ${item.qty}x ${item.name}${variantText} — ${subtotal}`);
    });

    lines.push('');
    lines.push(`Total estimado: ${formatPrice(getCartTotal())}`);
    lines.push(`Nombre: ${name}`);
    lines.push(`Entrega: ${delivery}`);
    if (delivery === 'Envío a domicilio' && address) {
      lines.push(`Dirección/Ref: ${address}`);
    }

    const encodedMessage = encodeURIComponent(lines.join('\n'));
    const whatsappUrl = `https://wa.me/${state.config.whatsappNumber}?text=${encodedMessage}`;
    window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
  }

  // Navigation Menus
  function closeDesktopDropdown() {
    el.desktopDropdown.classList.remove('is-open');
    el.desktopDropdownBtn.setAttribute('aria-expanded', 'false');
  }

  function openMobileMenu() {
    if (mobileMenuOpen) return;
    mobileMenuOpen = true;
    el.mobileDrawer.hidden = false;
    el.menuToggle.setAttribute('aria-expanded', 'true');
    showBackdrop();
    updateBodyScrollLock();
    window.requestAnimationFrame(function () {
      el.mobileDrawer.classList.add('is-open');
    });
  }

  function closeMobileMenu() {
    if (!mobileMenuOpen) return;
    mobileMenuOpen = false;
    el.menuToggle.setAttribute('aria-expanded', 'false');
    el.mobileDrawer.classList.remove('is-open');
    hideBackdropIfIdle();
    updateBodyScrollLock();
    window.setTimeout(function () {
      if (!mobileMenuOpen) {
        el.mobileDrawer.hidden = true;
      }
    }, 220);
  }

  // Event Listeners
  function bindEvents() {
    // Desktop dropdown hover & click
    el.desktopDropdownBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      const open = el.desktopDropdown.classList.toggle('is-open');
      el.desktopDropdownBtn.setAttribute('aria-expanded', String(open));
    });

    el.desktopDropdown.addEventListener('mouseenter', function () {
      el.desktopDropdown.classList.add('is-open');
      el.desktopDropdownBtn.setAttribute('aria-expanded', 'true');
    });

    el.desktopDropdown.addEventListener('mouseleave', closeDesktopDropdown);

    document.addEventListener('click', function (e) {
      if (!el.desktopDropdown.contains(e.target)) {
        closeDesktopDropdown();
      }
    });

    // Category buttons (navbar dropdown, mobile accordion, catalog pills)
    document.querySelectorAll('[data-category]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const category = btn.getAttribute('data-category');
        const shouldScroll = !el.filterPills.contains(btn);
        selectCategory(category, shouldScroll);
      });
    });

    // Mobile drawer toggle & accordion
    el.menuToggle.addEventListener('click', function () {
      if (mobileMenuOpen) closeMobileMenu();
      else openMobileMenu();
    });

    el.mobileProductsToggle.addEventListener('click', function () {
      const expanded = el.mobileProductsToggle.getAttribute('aria-expanded') === 'true';
      el.mobileProductsToggle.setAttribute('aria-expanded', String(!expanded));
      el.mobileProductsPanel.hidden = expanded;
    });

    el.mobileDrawer.querySelectorAll('a.mobile-nav-link').forEach(function (link) {
      link.addEventListener('click', closeMobileMenu);
    });

    el.backdrop.addEventListener('click', function () {
      closeMobileMenu();
      closeCartDrawer();
    });

    // Search
    el.searchInput.addEventListener('input', function () {
      state.searchQuery = el.searchInput.value;
      renderCatalog();
    });

    // Scroll smoothly to the very top for all "Inicio" / brand links
    document.querySelectorAll('a[href="#inicio"]').forEach(function (link) {
      link.addEventListener('click', function (e) {
        e.preventDefault();
        closeDesktopDropdown();
        closeMobileMenu();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });

    // Carousel controls, swipe support & hover pause
    el.carouselPrev.addEventListener('click', function () {
      goToSlide(state.carouselIndex - 1, true);
    });

    el.carouselNext.addEventListener('click', function () {
      goToSlide(state.carouselIndex + 1, true);
    });

    el.carouselDots.addEventListener('click', function (e) {
      const dot = e.target.closest('.carousel-dot');
      if (!dot) return;
      goToSlide(Number(dot.getAttribute('data-slide-index')), true);
    });

    const carouselBlock = el.carouselViewport.closest('.carousel-block') || el.carouselViewport;
    carouselBlock.addEventListener('mouseenter', function () {
      carouselPaused = true;
      stopCarouselAutoplay();
    });

    carouselBlock.addEventListener('mouseleave', function () {
      carouselPaused = false;
      startCarouselAutoplay();
    });

    el.carouselViewport.addEventListener('touchstart', function (e) {
      touchStartX = e.changedTouches[0].clientX;
    }, { passive: true });

    el.carouselViewport.addEventListener('touchend', function (e) {
      const diff = touchStartX - e.changedTouches[0].clientX;
      if (Math.abs(diff) > 45) {
        goToSlide(diff > 0 ? state.carouselIndex + 1 : state.carouselIndex - 1, true);
      }
    }, { passive: true });

    // Open product modal from carousel or catalog grid
    el.carouselTrack.addEventListener('click', function (e) {
      const card = e.target.closest('[data-product-id]');
      if (card) openProductModal(card.getAttribute('data-product-id'));
    });

    el.productGrid.addEventListener('click', function (e) {
      const card = e.target.closest('[data-product-id]');
      if (card) openProductModal(card.getAttribute('data-product-id'));
    });

    // Modal controls
    el.modalCloseBtn.addEventListener('click', closeProductModal);
    el.modal.addEventListener('click', function (e) {
      if (e.target === el.modal) closeProductModal();
    });

    el.modalVariantPills.addEventListener('click', function (e) {
      const pill = e.target.closest('.variant-pill');
      if (!pill) return;
      state.selectedVariant = pill.getAttribute('data-variant');
      el.modalVariantPills.querySelectorAll('.variant-pill').forEach(function (p) {
        p.classList.toggle('is-active', p === pill);
      });
    });

    el.modalQtyMinus.addEventListener('click', function () {
      if (state.modalQty > 1) {
        state.modalQty -= 1;
        el.modalQtyValue.textContent = String(state.modalQty);
      }
    });

    el.modalQtyPlus.addEventListener('click', function () {
      state.modalQty += 1;
      el.modalQtyValue.textContent = String(state.modalQty);
    });

    el.modalAddBtn.addEventListener('click', addActiveProductToCart);

    // Cart drawer controls
    el.cartOpenBtn.addEventListener('click', openCartDrawer);
    el.cartCloseBtn.addEventListener('click', closeCartDrawer);

    el.cartItemsArea.addEventListener('click', function (e) {
      const removeBtn = e.target.closest('[data-remove-index]');
      if (removeBtn) {
        removeCartItem(Number(removeBtn.getAttribute('data-remove-index')));
        return;
      }

      const qtyBtn = e.target.closest('[data-qty-index]');
      if (qtyBtn) {
        updateCartItemQty(
          Number(qtyBtn.getAttribute('data-qty-index')),
          Number(qtyBtn.getAttribute('data-qty-delta'))
        );
      }
    });

    el.deliveryType.addEventListener('change', function () {
      el.addressWrap.hidden = el.deliveryType.value !== 'Envío a domicilio';
    });

    el.customerName.addEventListener('input', function () {
      if (el.customerName.value.trim()) {
        el.nameError.hidden = true;
      }
    });

    el.checkoutForm.addEventListener('submit', handleWhatsAppCheckout);

    // Global keyboard escape & resize handling
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        closeDesktopDropdown();
        closeProductModal();
        closeCartDrawer();
        closeMobileMenu();
      }
    });

    window.matchMedia('(min-width: 768px)').addEventListener('change', function (e) {
      if (e.matches) closeMobileMenu();
    });
  }

  init();
})();
