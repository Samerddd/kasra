const SUPABASE_URL = 'https://axrxmnmldebwxvvsgilu.supabase.co';
const SUPABASE_KEY = 'sb_publishable_2U7JNtOnGI0178zARDEh3A_XhwFAPQ5';
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

let posts = [];
let galleryItems = [];
let ratings = {};
let favoritesSet = new Set();
let currentCategory = 'home';
let activePostId = null; // لتتبع النص المفتوح كصفحة مستقلة

// متغيرات معرض الصور المنبثق (Lightbox)
let allGalleryImages = [];
let currentImageIndex = 0;
let readerScrollHandler = null;
let readerFullscreenHandler = null;

const mainContainer = document.querySelector('#mainContainer');
const esc = value => String(value || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));

async function loadAppData() {
  const { data: { session } } = await supabaseClient.auth.getSession();
  
  const navBtn = document.querySelector('#navAuthBtn');
  if (navBtn) {
    if (session) {
      navBtn.textContent = 'لوحة التحكم';
      navBtn.href = 'admin.html';
    } else {
      navBtn.textContent = 'تسجيل دخول';
      navBtn.href = 'login.html';
    }
  }

  if (session) {
    const { data: userRatings, error: rateErr } = await supabaseClient
      .from('ratings')
      .select('post_id, rating')
      .eq('user_id', session.user.id);
    
    ratings = {};
    if (!rateErr && userRatings) {
      userRatings.forEach(r => { ratings[r.post_id] = r.rating; });
    }

    const { data: userFavs, error: favErr } = await supabaseClient
      .from('favorites')
      .select('post_id')
      .eq('user_id', session.user.id);
    
    favoritesSet.clear();
    if (!favErr && userFavs) {
      userFavs.forEach(f => favoritesSet.add(String(f.post_id)));
    }
  } else {
    ratings = JSON.parse(localStorage.getItem('kasra-ratings') || '{}');
    const localFavs = JSON.parse(localStorage.getItem('kasra-favorites') || '[]');
    favoritesSet = new Set(localFavs.map(String));
  }

  await fetchAppDataFromDB();
}

async function fetchAppDataFromDB() {
  try {
    const { data: postsData, error: postsErr } = await supabaseClient
      .from('posts')
      .select('*')
      .order('created_at', { ascending: false });
    
    if(postsErr) throw postsErr;
    posts = postsData || [];

    const { data: galleryData, error: galleryErr } = await supabaseClient
      .from('gallery')
      .select('*')
      .order('created_at', { ascending: false });
    
    if(!galleryErr) {
      galleryItems = galleryData || [];
    }

    render();
  } catch (err) {
    console.error('خطأ في جلب البيانات:', err.message);
    render();
  }
}

function getPostRatingAverage(postId) {
  return ratings[postId] || 0;
}

// دالة توليد النجوم بحيث لا يتم تفعيل التقييم إلا عند النقر الفعلي (Click)
function stars(id){
  const score = getPostRatingAverage(id);
  return `<div class="rating-container" data-id="${id}" style="direction: ltr; display: inline-flex; gap: 6px; align-items: center; margin-top: 15px;">
    ${[1,2,3,4,5].map(n=>`<span class="star-btn" data-star="${n}" role="button" style="cursor: pointer; font-size: 22px; color: ${n<=score?'#f59e0b':'#d1d5db'}; transition: color 0.2s;">★</span>`).join('')}
    <small style="direction: rtl; margin-right: 8px; color: var(--muted); font-size: 12px;" class="rating-text">${score?`تقييمك ${score}/5`:'اضغط للتقييم'}</small>
  </div>`;
}

function render(){
  document.body.classList.remove('reader-focus');
  if (readerScrollHandler) {
    window.removeEventListener('scroll', readerScrollHandler);
    readerScrollHandler = null;
  }
  if (readerFullscreenHandler) {
    document.removeEventListener('fullscreenchange', readerFullscreenHandler);
    readerFullscreenHandler = null;
  }
  document.querySelectorAll('nav a.nav-link, .site-nav a').forEach(a => {
    if(a.dataset.page === currentCategory){
      a.classList.add('active');
    } else {
      a.classList.remove('active');
    }
  });

  if(!mainContainer) return;

  if(activePostId){
    const post = posts.find(p => String(p.id) === String(activePostId));
    if(post){
      renderFullPostPage(post);
      return;
    } else {
      activePostId = null;
    }
  }

  if(currentCategory === 'home'){
    mainContainer.innerHTML = `
      <section class="hero">
        <p class="eyebrow">مساحة أدبية شخصية</p>
        <h1>لكلّ كلمةٍ <em>كسرة</em><br>تدلّ عليها.</h1>
        <p class="lead">مدوّنة تحتفي بالشعر والحكايات والخواطر؛ حيث تجد النصوص مكانًا هادئًا لتُقرأ وتبقى.</p>
        <a class="primary-btn" href="#latest">اقرأ الأحدث <span>←</span></a>
      </section>

      <section class="categories" aria-label="الأقسام">
        <div class="category-card" data-cat="شعر" style="cursor: pointer;">
          <span>01</span>
          <h2>الشعر</h2>
          <p>قصائد تلتقط ما لا يُقال.</p>
          <b>استكشف ←</b>
        </div>
        <div class="category-card" data-cat="حكايات" style="cursor: pointer;">
          <span>02</span>
          <h2>الحكايات</h2>
          <p>سردٌ من الحياة وإليها.</p>
          <b>استكشف ←</b>
        </div>
        <div class="category-card" data-cat="خواطر" style="cursor: pointer;">
          <span>03</span>
          <h2>الخواطر</h2>
          <p>ومضات عابرة لا تُنسى.</p>
          <b>استكشف ←</b>
        </div>
        <div class="category-card" data-cat="هل ينال المرء ما يود ؟" style="cursor: pointer;">
          <span>04</span>
          <h2>هل ينال المرء ما يود ؟</h2>
          <p>تأملات في رحلة السعي واليقين.</p>
          <b>استكشف ←</b>
        </div>
        <div class="category-card" data-cat="معرض كسرة" style="cursor: pointer;">
          <span>05</span>
          <h2>معرض كسرة</h2>
          <p>مرئيات وصور توثق اللحظة.</p>
          <small style="display: block; margin-top: 6px; font-size: 11px; color: #4a5d4e; font-style: italic;">حيث الكلمات وحدها لا تكفي</small>
          <b style="margin-top: 4px; display: inline-block;">استكشف ←</b>
        </div>
      </section>

      <section class="content-section" id="latest" style="margin-top: 50px;">
        <div class="section-heading">
          <div>
            <p class="eyebrow">من المدونة</p>
            <h2>أحدث النصوص</h2>
          </div>
          <button class="text-button" id="showAllCat">عرض الكل ←</button>
        </div>
        <div class="posts" id="postGrid"></div>
      </section>
    `;
    
    renderPostsGrid(posts.slice(0, 6), '#postGrid');

    document.querySelectorAll('.category-card').forEach(card => {
      card.onclick = () => {
        currentCategory = card.dataset.cat;
        activePostId = null;
        render();
        window.scrollTo({top: 0, behavior: 'smooth'});
      };
    });

    const showAllBtn = document.querySelector('#showAllCat');
    if(showAllBtn){
      showAllBtn.onclick = () => {
        document.querySelector('#postGrid').scrollIntoView({behavior:'smooth', block:'center'});
      };
    }

  } else if(currentCategory === 'هل ينال المرء ما يود ؟'){
    mainContainer.innerHTML = `
      <section class="wish-page" style="text-align: center; padding: 100px 20px;">
        <h2 style="font-size: clamp(60px, 12vw, 120px); font-family: var(--font-serif); margin-bottom: 20px;">لا</h2>
      </section>
    `;
  } else if(currentCategory === 'favorites'){
    renderFavoritesPage();
  } else if(currentCategory === 'معرض كسرة'){
    renderGalleryPage();
  } else {
    const filteredPosts = posts.filter(p => p.category === currentCategory);
    
    mainContainer.innerHTML = `
      <section class="content-section" style="padding-top: 20px;">
        <div class="section-heading">
          <div>
            <p class="eyebrow">قسم مستقل</p>
            <h2>${currentCategory}</h2>
          </div>
          <span style="font-size: 13px; color: var(--muted);">${filteredPosts.length} نص</span>
        </div>
        <div class="posts" id="postGrid"></div>
      </section>
    `;

    renderPostsGrid(filteredPosts, '#postGrid');
  }
}

// عرض صفحة العمل المنفرد بترتيب: العنوان أولاً، ثم الوصف ثانياً، ثم العمل نفسه ثالثاً
function renderFullPostPage(p) {
  const isFav = favoritesSet.has(String(p.id));
  mainContainer.innerHTML = `
    <div class="reading-progress" aria-hidden="true"><span id="readingProgressBar"></span></div>
    <section class="reading-page">
      <button type="button" id="readerExit" class="reader-exit" aria-label="الخروج من وضع القراءة" title="الخروج من وضع القراءة">×</button>
      <div class="reader-topbar">
        <button id="backToList" class="reader-back">
        ← العودة للقسم
        </button>
        <div class="reader-tools" aria-label="خيارات القراءة">
          <button type="button" id="readerFocus" title="وضع القراءة" aria-label="وضع القراءة">⛶ وضع القراءة</button>
        </div>
      </div>
      
      <article class="reader-surface">
        <div class="reader-meta">
          <span class="reader-category">${esc(p.category || '')}</span>
          <button class="fav-btn reader-favorite" data-fav-id="${p.id}">
            <span>${isFav ? '❤️ مفضل' : '🤍 مفضلة'}</span>
          </button>
        </div>

        <h1 class="reader-title">${esc(p.title || '')}</h1>

        ${p.excerpt ? `<div class="reader-excerpt">${esc(p.excerpt)}</div>` : ''}

        <div class="post-body-content reader-body">${esc(p.body || '')}</div>

        <div class="reader-rating">
          ${stars(p.id)}
        </div>
      </article>
    </section>
  `;

  document.querySelector('#backToList').onclick = () => {
    activePostId = null;
    render();
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const readingPage = document.querySelector('.reading-page');
  const readerFocusButton = document.querySelector('#readerFocus');
  const setReaderMode = active => {
    document.body.classList.toggle('reader-focus', active);
    readerFocusButton.textContent = active ? '× إنهاء القراءة' : '⛶ وضع القراءة';
    readerFocusButton.setAttribute('aria-label', active ? 'إنهاء وضع القراءة' : 'وضع القراءة');
  };
  readerFocusButton.onclick = async () => {
    const active = !document.body.classList.contains('reader-focus');
    setReaderMode(active);
    try {
      if (active && readingPage.requestFullscreen) await readingPage.requestFullscreen();
      if (!active && document.fullscreenElement) await document.exitFullscreen();
    } catch (_) {
      // يظل وضع القراءة متاحاً حتى في المتصفحات التي تمنع ملء الشاشة.
    }
  };
  document.querySelector('#readerExit').onclick = async () => {
    setReaderMode(false);
    if (document.fullscreenElement) await document.exitFullscreen();
  };
  readerFullscreenHandler = () => {
    if (!document.fullscreenElement) setReaderMode(false);
  };
  document.addEventListener('fullscreenchange', readerFullscreenHandler);
  const updateProgress = () => {
    const maximum = document.documentElement.scrollHeight - window.innerHeight;
    document.querySelector('#readingProgressBar').style.width = `${maximum > 0 ? (window.scrollY / maximum) * 100 : 0}%`;
  };
  readerScrollHandler = updateProgress;
  window.addEventListener('scroll', readerScrollHandler, { passive: true });
  updateProgress();
}

// عرض صفحة معرض كسرة مع الصور الكاملة والضغط للتنقل
function renderGalleryPage() {
  allGalleryImages = [];
  
  galleryItems.forEach(item => {
    [item.image_url_1, item.image_url_2, item.image_url_3].filter(Boolean).forEach(url => {
      allGalleryImages.push({
        url: url,
        title: item.title,
        description: item.description
      });
    });
  });

  mainContainer.innerHTML = `
    <section class="content-section" style="padding-top: 20px;">
      <div class="section-heading">
        <div>
          <p class="eyebrow">معرض الصور</p>
          <h2>معرض كسرة</h2>
          <p style="color: var(--muted); font-size: 14px; margin-top: 5px; font-style: italic;">حيث الكلمات وحدها لا تكفي</p>
        </div>
        <span style="font-size: 13px; color: var(--muted);">${galleryItems.length} عنصر</span>
      </div>
      <div id="galleryGrid" class="gallery-grid">
        ${galleryItems.length === 0 ? `<p style="grid-column: 1/-1; color: var(--muted); text-align: center; padding: 40px 0;">لا توجد صور منشورة في المعرض حالياً.</p>` : 
          galleryItems.map(item => {
            const validImages = [item.image_url_1, item.image_url_2, item.image_url_3].filter(Boolean);
            if (validImages.length === 0) return '';

            return `
              <article class="gallery-card">
                <div class="gallery-card-copy"><span class="gallery-label">${validImages.length}${validImages.length === 1 ? 'صورة' : 'صور'}</span><h3>${esc(item.title)}</h3>${item.description ? `<p>${esc(item.description)}</p>` : ''}</div>
                <div class="gallery-images gallery-images-${validImages.length}">
                  ${validImages.map(url => {
                    const globalIdx = allGalleryImages.findIndex(img => img.url === url);
                    return `<button type="button" class="gallery-image-button" aria-label="فتح صورة ${esc(item.title)}"><img src="${url}" alt="${esc(item.title)}" class="gallery-thumb-img" data-index="${globalIdx}" loading="lazy" decoding="async"></button>`;
                  }).join('')}
                </div>
              </article>
            `;
          }).join('')}
      </div>
    </section>
  `;

  document.querySelectorAll('.gallery-thumb-img').forEach(img => {
    img.onclick = (e) => {
      const idx = parseInt(e.target.dataset.index, 10);
      openLightbox(idx);
    };
  });
}

function openLightbox(index) {
  currentImageIndex = index;
  updateLightboxContent();
}

function updateLightboxContent() {
  const imgData = allGalleryImages[currentImageIndex];
  if (!imgData) return;

  const existing = document.querySelector('#lightboxModal');
  if (existing) existing.remove();

  const modal = document.createElement('div');
  modal.id = 'lightboxModal';
  modal.className = 'lightbox-modal';
  modal.innerHTML = `
    <div class="lightbox-content">
      <button class="lightbox-close" id="lbClose">&times;</button>
      <img src="${imgData.url}" alt="${esc(imgData.title)}" class="lightbox-image">
      <div style="color: #fff; text-align: center; margin-top: 15px;">
        <h3 style="font-size: 18px; margin-bottom: 4px;">${esc(imgData.title)}</h3>
        ${imgData.description ? `<p style="font-size: 14px; color: #ccc;">${esc(imgData.description)}</p>` : ''}
        <small style="color: #888; font-size: 12px; display: block; margin-top: 5px;">${currentImageIndex + 1} من ${allGalleryImages.length}</small>
      </div>
      ${allGalleryImages.length > 1 ? `
        <button class="lightbox-nav lightbox-prev" id="lbPrev">&#10095;</button>
        <button class="lightbox-nav lightbox-next" id="lbNext">&#10094;</button>
      ` : ''}
    </div>
  `;

  document.body.appendChild(modal);

  document.querySelector('#lbClose').onclick = () => modal.remove();
  modal.onclick = (e) => { if(e.target === modal) modal.remove(); };

  const prevBtn = document.querySelector('#lbPrev');
  const nextBtn = document.querySelector('#lbNext');

  if (prevBtn) {
    prevBtn.onclick = () => {
      currentImageIndex = (currentImageIndex - 1 + allGalleryImages.length) % allGalleryImages.length;
      updateLightboxContent();
    };
  }

  if (nextBtn) {
    nextBtn.onclick = () => {
      currentImageIndex = (currentImageIndex + 1) % allGalleryImages.length;
      updateLightboxContent();
    };
  }
}

async function renderFavoritesPage() {
  mainContainer.innerHTML = `
    <section class="content-section" style="padding-top: 20px;">
      <div class="section-heading">
        <div>
          <p class="eyebrow">المفضلة الشخصية</p>
          <h2>النصوص المحفوظة</h2>
        </div>
      </div>
      <div class="posts" id="favoritesGrid">
        <p style="color: var(--muted); text-align: center; grid-column: 1/-1;">جاري تحميل المفضلة...</p>
      </div>
    </section>
  `;

  const { data: { session } } = await supabaseClient.auth.getSession();
  const grid = document.querySelector('#favoritesGrid');
  if(!grid) return;

  let favPosts = [];
  if (!session) {
    const localFavsIds = Array.from(favoritesSet);
    favPosts = posts.filter(p => localFavsIds.includes(String(p.id)));
  } else {
    const { data, error } = await supabaseClient
      .from('favorites')
      .select('post_id, posts (*)')
      .eq('user_id', session.user.id);

    if (!error && data) {
      favPosts = data.map(item => item.posts).filter(Boolean);
    } else {
      const favIds = Array.from(favoritesSet);
      favPosts = posts.filter(p => favIds.includes(String(p.id)));
    }
  }

  if(favPosts.length === 0){
    grid.innerHTML = `<p style="grid-column: 1/-1; color: var(--muted); text-align: center; padding: 40px 0;">لا توجد نصوص في قائمة المفضلة حالياً.</p>`;
    return;
  }

  renderPostsGrid(favPosts, '#favoritesGrid');
}

// عرض شبكة النصوص: تفتح البطاقة كاملة عند النقر عليها.
function renderPostsGrid(listToRender, selector){
  const grid = document.querySelector(selector);
  if(!grid) return;

  if(listToRender.length === 0){
    grid.innerHTML = `<p style="grid-column: 1/-1; color: var(--muted); font-size: 13px; text-align: center; padding: 40px 0;">لا توجد نصوص منشورة في هذا القسم حالياً.</p>`;
    return;
  }

  grid.innerHTML = listToRender.map((p)=>{
    const toneClass = p.category === 'شعر'
      ? 'post--poetry'
      : p.category === 'حكايات'
        ? 'post--stories'
        : 'post--thoughts';
    return `
      <article class="post ${toneClass}" data-id="${p.id}" tabindex="0" role="button" aria-label="فتح نص ${esc(p.title || '')}" style="cursor: pointer; position: relative; padding: 25px; background: var(--bg-card, #fff); border: 1px solid var(--border, #e5e7eb); border-radius: 8px;">
        <div class="post-meta" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
          <span style="font-size: 12px; color: var(--muted);">${esc(p.category || '')}</span>
        </div>
        <h3 style="font-family: var(--font-serif); font-size: 20px; color: var(--text-main, #111); margin: 0;">${esc(p.title || '')}</h3>
      </article>
    `;
  }).join('');
}

mainContainer.addEventListener('click', async e => {
  // تفاعل النقر على زر وضع القراءة الجديد
  const readBtn = e.target.closest('.read-mode-btn');
  if(readBtn) {
    e.stopPropagation();
    activePostId = readBtn.dataset.id;
    render();
    window.scrollTo({top: 0, behavior: 'smooth'});
    return;
  }

  // تفاعل النقر على النجوم للتقييم الفعلي فقط
  const starBtn = e.target.closest('.star-btn');
  if(starBtn) {
    e.stopPropagation();
    const container = starBtn.closest('.rating-container');
    const postId = container.dataset.id;
    const ratingVal = parseInt(starBtn.dataset.star, 10);
    await handleRatePost(postId, ratingVal);
    return;
  }

  const favBtn = e.target.closest('.fav-btn');
  if(favBtn){
    e.stopPropagation();
    const postId = favBtn.dataset.favId;
    await handleToggleFavorite(postId);
    return;
  }

  const card = e.target.closest('.post');
  if(card) {
    activePostId = card.dataset.id;
    render();
    window.scrollTo({top: 0, behavior: 'smooth'});
  }
});

async function handleRatePost(postId, ratingVal) {
  const { data: { session } } = await supabaseClient.auth.getSession();
  const stringId = String(postId);

  if(session){
    const { error } = await supabaseClient.from('ratings').upsert({
      post_id: postId,
      user_id: session.user.id,
      rating: ratingVal
    }, { onConflict: 'user_id, post_id' });

    if(!error) {
      ratings[stringId] = ratingVal;
    }
  } else {
    ratings[stringId] = ratingVal;
    localStorage.setItem('kasra-ratings', JSON.stringify(ratings));
  }
  
  // تحديث واجهة النجوم مباشرة بعد الضغط
  const container = document.querySelector(`.rating-container[data-id="${postId}"]`);
  if(container) {
    container.querySelectorAll('.star-btn').forEach((s, idx) => {
      s.style.color = (idx < ratingVal) ? '#f59e0b' : '#d1d5db';
    });
    const textEl = container.querySelector('.rating-text');
    if(textEl) textEl.textContent = `تقييمك ${ratingVal}/5`;
  }
}

async function handleToggleFavorite(postId) {
  const { data: { session } } = await supabaseClient.auth.getSession();
  const stringId = String(postId);

  if(session){
    if(favoritesSet.has(stringId)){
      const { error } = await supabaseClient.from('favorites').delete().eq('user_id', session.user.id).eq('post_id', postId);
      if(!error) favoritesSet.delete(stringId);
    } else {
      const { error } = await supabaseClient.from('favorites').insert({
        post_id: postId,
        user_id: session.user.id
      });
      if(!error || error.code === '23505') favoritesSet.add(stringId);
    }
  } else {
    if(favoritesSet.has(stringId)){
      favoritesSet.delete(stringId);
    } else {
      favoritesSet.add(stringId);
    }
    localStorage.setItem('kasra-favorites', JSON.stringify(Array.from(favoritesSet)));
  }
  render();
}

document.querySelectorAll('nav a.nav-link, .brand, .site-nav a').forEach(link => {
  link.onclick = (e) => {
    e.preventDefault();
    const page = link.dataset.page || 'home';
    currentCategory = page;
    activePostId = null;
    render();
    window.scrollTo({top: 0, behavior: 'smooth'});
  };
});

const backToTopBtn = document.querySelector('#backToTop');
if(backToTopBtn) {
  backToTopBtn.onclick = (e) => {
    e.preventDefault();
    activePostId = null;
    window.scrollTo({top: 0, behavior: 'smooth'});
  };
}

const yearEl = document.querySelector('#year');
if(yearEl) yearEl.textContent = new Date().getFullYear();

loadAppData();
