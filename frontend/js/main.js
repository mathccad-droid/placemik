document.addEventListener('DOMContentLoaded', () => {
  const API_URL = 'http://127.0.0.1:8000/api';
  const productsCache = new Map();

  const KEY = 'placemik_id';

  const getViewedIds = () =>
    JSON.parse(localStorage.getItem(KEY) || '[]');

  const saveViewedId = (id) => {
    const ids = [id, ...getViewedIds().filter((x) => x !== id)].slice(0, 10);
    localStorage.setItem(KEY, JSON.stringify(ids));
  };

  function formatPrice(value) {
    if (value === null || value === undefined) return '';
    const num = Math.round(Number(value));
    return num.toLocaleString('ru-RU') + ' ₽';
  }

  function pluralize(n, forms) {
    const mod10 = n % 10;
    const mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return forms[0];
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return forms[1];
    return forms[2];
  }


  const modal = document.getElementById('productModal');
  let modalImg, modalTitle, modalDesc, modalPrice, closeBtn, modalCartBtn;

  if (modal) {
    modalImg     = modal.querySelector('.modal__image');
    modalTitle   = modal.querySelector('.modal__title');
    modalDesc    = modal.querySelector('.modal__desc');
    modalPrice   = modal.querySelector('.modal__price');
    closeBtn     = modal.querySelector('.modal__close');
    modalCartBtn = modal.querySelector('.modal__btn');
  } else {
    console.error('Нет <dialog id="productModal"> в HTML');
  }

  function openProductModal(card, product) {
    if (!modal) return;

    let imgSrc, titleText, priceText, descText;

    if (product) {
      imgSrc = product.main_image || '';
      titleText = product.title || '';
      priceText = formatPrice(product.price);
      descText = product.description || '';
    } else {
      const img = card.querySelector('.product-card__image-wrapper img');
      const title = card.querySelector('.product-card__title');
      const price = card.querySelector('.product-price__current');
      imgSrc = img?.getAttribute('src') || '';
      titleText = title?.textContent.trim() || '';
      priceText = price?.textContent.trim() || '—';
      descText = '';
    }

    if (modalImg)   modalImg.src = imgSrc;
    if (modalTitle) modalTitle.textContent = titleText;
    if (modalDesc)  modalDesc.textContent = descText;
    if (modalPrice) modalPrice.textContent = 'Цена: ' + priceText;

    if (!modal.open) modal.showModal();
  }

  if (modal) {
    if (closeBtn) closeBtn.addEventListener('click', () => modal.close());

    modal.addEventListener('click', (e) => {
      const r = modal.getBoundingClientRect();
      const inside =
        e.clientX >= r.left && e.clientX <= r.right &&
        e.clientY >= r.top  && e.clientY <= r.bottom;
      if (!inside) modal.close();
    });

    if (modalCartBtn) {
      modalCartBtn.addEventListener('click', () => {
        console.log('Добавлено в корзину');
        modal.close();
      });
    }
  }


  document.addEventListener('click', (e) => {
  
    const cartBtn = e.target.closest('.product-card__cart-btn');
    if (cartBtn) {
      const original = cartBtn.textContent;
      cartBtn.textContent = 'Добавлено ✓';
      setTimeout(() => { cartBtn.textContent = original; }, 1200);
      return;
    }

  
    const card = e.target.closest('.product-card');
    if (!card) return;

    const id = Number(card.dataset.productId);
    const product = productsCache.get(id);

    saveViewedId(id);
    openProductModal(card, product);
  });


  const menuBtn   = document.querySelector('.menu-btn');
  const subheader = document.querySelector('.subheader');

  if (menuBtn && subheader) {
    menuBtn.addEventListener('click', () => {
      const isHidden = subheader.classList.toggle('subheader--catalog-hidden');
      menuBtn.setAttribute('aria-expanded', String(!isHidden));
    });
  }


  function renderProductCard(p) {
    const hasDiscount = p.old_price && Number(p.old_price) > Number(p.price);
    const badge = hasDiscount && p.discount_percent
      ? `<span class="product-card__badge">-${p.discount_percent}%</span>`
      : '';
    const oldPrice = hasDiscount
      ? `<span class="product-price__old">${formatPrice(p.old_price)}</span>`
      : '';
    const currentClass = hasDiscount
      ? 'product-price__current product-price__current--sale'
      : 'product-price__current';
    const hoverImg = p.hover_image
      ? `<div class="product-card__img-hover" style="background-image:url('${p.hover_image}')"></div>`
      : `<div class="product-card__img-hover"></div>`;

    const reviewsText = `${p.reviews_count} ${pluralize(p.reviews_count, ['отзыв', 'отзыва', 'отзывов'])}`;

    return `
      <article class="product-card" data-product-id="${p.id}">
        <div class="product-card__image-wrapper">
          ${badge}
          <img class="product-card__img" src="${p.main_image || ''}" alt="${p.title}">
          ${hoverImg}
        </div>
        <p class="product-card__title">${p.title}</p>
        <div class="product-price">
          <span class="${currentClass}">${formatPrice(p.price)}</span>
          ${oldPrice}
        </div>
        <div class="product-card__rating">
          <span>${p.rating}</span>
          <span class="product-card__star">★</span>
          <span class="product-card__reviews">${reviewsText}</span>
        </div>
        <button class="product-card__cart-btn">В корзину</button>
      </article>
    `;
  }


  async function loadProductsSection(url, containerSelector, fallbackUrl = null) {
    const container = document.querySelector(containerSelector);
    if (!container) return;

    try {
      let res = await fetch(url);
      if (!res.ok) return;
      let data = await res.json();
      let items = data.results || data;

      if (items.length === 0 && fallbackUrl) {
        res = await fetch(fallbackUrl);
        if (res.ok) {
          data = await res.json();
          items = data.results || data;
        }
      }

      items.forEach(p => productsCache.set(p.id, p));
      container.innerHTML = items.map(renderProductCard).join('');
    } catch (err) {
      console.error('Ошибка загрузки товаров:', url, err);
    }
  }


  async function loadCategories() {
    const list = document.querySelector('.catalog-nav__list');
    if (!list) return;

    try {
      const res = await fetch(`${API_URL}/categories/`);
      if (!res.ok) return;
      const data = await res.json();
      const items = data.results || data;

      list.innerHTML = items.map(c => `
        <li class="catalog-nav__item">
          ${c.icon ? `<img class="catalog-nav__icon" src="${c.icon}" alt="">` : ''}
          <a href="#" class="catalog-nav__link">${c.name}</a>
        </li>
      `).join('');
    } catch (err) {
      console.error('Ошибка загрузки категорий:', err);
    }
  }


  async function loadShops() {
    const grid = document.querySelector('.shops__grid');
    if (!grid) return;

    try {
      const res = await fetch(`${API_URL}/shops/`);
      if (!res.ok) return;
      const data = await res.json();
      const items = data.results || data;

      const bannerHtml = `
        <div class="shops__banner">
          <img class="shops__banner-img" src="img/image 14.png" alt="">
        </div>
      `;

      let html = '';
      items.forEach((s, idx) => {
        const previews = (s.preview_images || []).map(src =>
          `<img class="shop-card__product-img" src="${src}" alt="">`
        ).join('');

        html += `
          <article class="shop-card">
            <div class="shop-card__header">
              <div class="shop-card__logo">
                ${s.logo ? `<img src="${s.logo}" alt="">` : ''}
              </div>
              <div class="shop-card__name">
                <p class="shop-card__name-text">${s.name}</p>
              </div>
            </div>
            <div class="shop-card__products">
              ${previews}
            </div>
          </article>
        `;

        if ((idx + 1) % 3 === 0) html += bannerHtml;
      });

      if (items.length > 0 && items.length % 3 !== 0) html += bannerHtml;
      grid.innerHTML = html;
    } catch (err) {
      console.error('Ошибка загрузки магазинов:', err);
    }
  }


  loadCategories();
  loadProductsSection(
    `${API_URL}/products/?on_sale=true`,
    '.products .products-grid',
    `${API_URL}/products/`
  );
  loadProductsSection(
    `${API_URL}/products/?is_new=true`,
    '.new-products__grid'
  );
  loadProductsSection(
    `${API_URL}/products/?is_recommended=true`,
    '.recommendations .products-grid'
  );
  loadShops();
});