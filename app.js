const SUPABASE_URL = 'https://axrxmnmldebwxvvsgilu.supabase.co';
const SUPABASE_KEY = 'sb_publishable_2U7JNtOnGI0178zARDEh3A_XhwFAPQ5';
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

document.addEventListener('DOMContentLoaded', async () => {
  await updateNavbarState();
  await loadDatabasePosts();
});

// 1. تحديث شريط التنقل العلوي تلقائياً حسب حالة تسجيل الدخول
async function updateNavbarState() {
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
}

// 2. جلب النصوص المنشورة وحذف أي أثر للأعمال الافتراضية والثابتة
async function loadDatabasePosts() {
  // استهداف الحاويات التي تعرض النصوص في الصفحة الرئيسية أو الأقسام
  const containers = document.querySelectorAll('.posts-container, .grid-posts, #postsSection');
  
  const { data: posts, error } = await supabaseClient
    .from('posts')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('خطأ في جلب النصوص:', error.message);
    return;
  }

  containers.forEach(container => {
    if (!container) return;
    
    // تفريغ الحاوية تماماً من أي محتوى افتراضي قديم مكتوب في الـ HTML
    container.innerHTML = '';

    if (!posts || posts.length === 0) {
      container.innerHTML = '<p style="text-align: center; color: var(--muted); padding: 30px; width: 100%;">لا توجد نصوص منشورة حالياً في هذا القسم.</p>';
      return;
    }

    // بناء البطاقات ديناميكياً من قاعدة البيانات حصراً
    container.innerHTML = posts.map(p => `
      <div class="post-card" style="background: var(--card-bg); border: 1px solid var(--line); padding: 24px; border-radius: 8px; margin-bottom: 20px;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
          <span style="font-size: 12px; color: var(--accent); font-weight: bold; background: rgba(0,0,0,0.03); padding: 4px 8px; border-radius: 4px;">${p.category}</span>
          <button onclick="addToFavorites('${p.id}')" style="background: none; border: none; cursor: pointer; font-size: 18px;" title="إضافة إلى المفضلة">❤️</button>
        </div>
        <h3 style="font-family: var(--font-serif); font-size: 22px; margin-bottom: 8px; color: var(--text);">${p.title}</h3>
        <p style="color: var(--muted); font-size: 15px; line-height: 1.7; margin-bottom: 16px;">${p.excerpt || p.body}</p>
        
        <!-- نظام التقييم الفعّال بالنجوم -->
        <div style="display: flex; align-items: center; justify-content: space-between; border-top: 1px solid var(--line); padding-top: 12px;">
          <div class="stars-wrapper" style="direction: ltr; display: inline-flex; gap: 4px;">
            ${[1, 2, 3, 4, 5].map(star => `
              <span onclick="ratePostItem('${p.id}', ${star})" style="cursor: pointer; font-size: 18px; color: #d1d5db; transition: color 0.2s;" onmouseover="this.style.color='#f59e0b'" onmouseout="this.style.color='#d1d5db'">★</span>
            `).join('')}
          </div>
          <span style="font-size: 12px; color: var(--muted);">تقييم تفاعلي</span>
        </div>
      </div>
    `).join('');
  });
}

// 3. تفعيل حفظ التقييم في جدول Supabase
window.ratePostItem = async function(postId, score) {
  const { data: { session } } = await supabaseClient.auth.getSession();
  if (!session) {
    alert('يجب تسجيل الدخول أولاً لكي تتمكن من تقييم النصوص.');
    window.location.href = 'login.html';
    return;
  }

  const { error } = await supabaseClient.from('ratings').upsert({
    post_id: postId,
    user_id: session.user.id,
    rating: score
  }, { onConflict: 'post_id,user_id' });

  if (error) {
    alert('حدث خطأ أثناء حفظ التقييم: ' + error.message);
  } else {
    alert(`شكراً لك! تم تسجيل تقييمك (${score}/5) بنجاح.`);
  }
};

// 4. تفعيل نظام المفضلة (مخصص للمستخدمين المسجلين فقط)
window.addToFavorites = async function(postId) {
  const { data: { session } } = await supabaseClient.auth.getSession();
  if (!session) {
    alert('عذراً، خاصية المفضلة مخصصة للمستخدمين المسجلين فقط. يرجى تسجيل الدخول.');
    window.location.href = 'login.html';
    return;
  }

  const { error } = await supabaseClient.from('favorites').insert({
    post_id: postId,
    user_id: session.user.id
  });

  if (error) {
    if (error.code === '23505') {
      alert('هذا النص موجود بالفعل في قائمة مفضلتك.');
    } else {
      alert('خطأ: ' + error.message);
    }
  } else {
    alert('تم إضافة النص إلى صفحة مفضلتك بنجاح!');
  }
};