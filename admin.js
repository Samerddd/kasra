const SUPABASE_URL = 'https://axrxmnmldebwxvvsgilu.supabase.co';
const SUPABASE_KEY = 'sb_publishable_2U7JNtOnGI0178zARDEh3A_XhwFAPQ5';
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// لا تحفظ كلمات المرور أو بيانات دخول ثابتة في JavaScript.
// صلاحيات الكتابة الفعلية تُفرض بواسطة Row Level Security في Supabase.

// تفعيل القائمة الجانبية (الشرطات الثلاث)
document.addEventListener('DOMContentLoaded', () => {
  const menuToggleBtn = document.querySelector('#menuToggleBtn');
  const sidebarDrawer = document.querySelector('#sidebarDrawer');
  const drawerOverlay = document.querySelector('#drawerOverlay');
  const closeDrawer = document.querySelector('#closeDrawer');

  if (menuToggleBtn && sidebarDrawer && drawerOverlay) {
    menuToggleBtn.onclick = () => {
      sidebarDrawer.classList.add('open');
      drawerOverlay.classList.add('open');
    };
    const closeNav = () => {
      sidebarDrawer.classList.remove('open');
      drawerOverlay.classList.remove('open');
    };
    if (closeDrawer) closeDrawer.onclick = closeNav;
    drawerOverlay.onclick = closeNav;
  }

  const selectAdminTab = tabName => {
    const isGallery = tabName === 'gallery';
    const postsPanel = document.querySelector('#postsAdminPanel');
    const galleryPanel = document.querySelector('#galleryAdminPanel');
    if (postsPanel) postsPanel.hidden = isGallery;
    if (galleryPanel) galleryPanel.hidden = !isGallery;
    document.querySelectorAll('[data-admin-tab]').forEach(item => {
      const active = item.dataset.adminTab === tabName;
      item.classList.toggle('active', active);
      if (item.matches('button')) item.setAttribute('aria-selected', String(active));
    });
  };
  document.querySelectorAll('[data-admin-tab]').forEach(item => item.addEventListener('click', event => {
    event.preventDefault();
    selectAdminTab(item.dataset.adminTab);
    window.location.hash = item.dataset.adminTab;
  }));
  selectAdminTab(window.location.hash === '#gallery' ? 'gallery' : 'posts');
});

// فحص حالة المستخدم عند فتح أي صفحة إدارية
async function checkAuth() {
  const { data: { session } } = await supabaseClient.auth.getSession();
  const authSection = document.querySelector('#authSection');
  const adminDashboard = document.querySelector('#adminDashboard');
  const authActionsContainer = document.querySelector('#authActionsContainer');

  if (session) {
    if(authSection) authSection.style.display = 'none';
    if(adminDashboard) adminDashboard.style.display = 'block';
    if(authActionsContainer) {
      authActionsContainer.innerHTML = `<span style="font-size: 13px; color: var(--muted);">أهلاً بالمدير: ${session.user.email}</span>`;
    }
    
    // تحميل البيانات بحسب الصفحة الموجود فيها الأدمن حالياً
    if (document.querySelector('#adminPostsList')) {
      loadAdminPosts();
    }
    if (document.querySelector('#adminGalleryList')) {
      loadAdminGallery();
    }
  } else {
    if(authSection) authSection.style.display = 'block';
    if(adminDashboard) adminDashboard.style.display = 'none';
    if(authActionsContainer) {
      authActionsContainer.innerHTML = `<span style="font-size: 13px; color: var(--muted);">غير مسجل دخول</span>`;
    }
  }
}

// تسجيل الدخول العادي عبر النموذج
const authForm = document.querySelector('#authForm');
if(authForm) {
  authForm.onsubmit = async (e) => {
    e.preventDefault();
    const email = document.querySelector('#authEmail').value;
    const password = document.querySelector('#authPassword').value;

    const { error } = await supabaseClient.auth.signInWithPassword({ email, password });
    if (error) {
      alert('خطأ في بيانات الدخول: ' + error.message);
    } else {
      alert('تم تسجيل الدخول بنجاح!');
      checkAuth();
    }
  };
}

// تسجيل الخروج من أزرار الصفحة والقائمة الجانبية
const logoutBtns = [document.querySelector('#logoutBtn'), document.querySelector('#drawerLogoutBtn')];
logoutBtns.forEach(btn => {
  if(btn) {
    btn.onclick = async () => {
      await supabaseClient.auth.signOut();
      checkAuth();
    };
  }
});

// ==================== إدارة النصوص ====================

async function loadAdminPosts() {
  const listContainer = document.querySelector('#adminPostsList');
  if(!listContainer) return;
  
  const { data, error } = await supabaseClient.from('posts').select('*').order('created_at', { ascending: false });

  if (error) {
    listContainer.innerHTML = `<p style="color: red;">خطأ في جلب النصوص: ${error.message}</p>`;
    return;
  }

  if (!data || data.length === 0) {
    listContainer.innerHTML = `<p style="color: var(--muted); font-size: 13px;">لا توجد نصوص مضافة بعد.</p>`;
    return;
  }

  listContainer.innerHTML = data.map(p => `
    <div style="background: var(--card-bg); border: 1px solid var(--line); padding: 16px 20px; border-radius: 8px; display: flex; justify-content: space-between; align-items: center;">
      <div>
        <span style="font-size: 11px; color: var(--accent); font-weight: bold;">${p.category}</span>
        <h4 style="font-family: var(--font-serif); font-size: 18px; margin: 4px 0;">${p.title}</h4>
      </div>
      <div style="display: flex; gap: 8px;">
        <button onclick="editPost('${p.id}', '${encodeURIComponent(p.title)}', '${p.category}', '${encodeURIComponent(p.excerpt)}', '${encodeURIComponent(p.body)}')" class="admin-btn" style="padding: 4px 12px; font-size: 12px; cursor: pointer;">تعديل</button>
        <button onclick="deletePost('${p.id}')" class="admin-btn" style="padding: 4px 12px; font-size: 12px; color: #b83333; border-color: #b83333; cursor: pointer;">حذف</button>
      </div>
    </div>
  `).join('');

}

const postForm = document.querySelector('#postForm');
if(postForm) {
  postForm.onsubmit = async (e) => {
    e.preventDefault();
    const id = document.querySelector('#editingPostId').value;
    const title = document.querySelector('#postTitle').value;
    const category = document.querySelector('#postCategory').value;
    const excerpt = document.querySelector('#postExcerpt').value;
    const body = document.querySelector('#postBody').value;

    if (id) {
      const { error } = await supabaseClient.from('posts').update({ title, category, excerpt, body }).eq('id', id);
      if (error) {
        alert('خطأ أثناء التعديل: ' + error.message);
      } else {
        alert('تم تعديل النص بنجاح!');
        resetPostForm();
        loadAdminPosts();
      }
    } else {
      const { error } = await supabaseClient.from('posts').insert([{ title, category, excerpt, body }]);
      if (error) {
        alert('خطأ أثناء النشر: ' + error.message);
      } else {
        alert('تم نشر النص الجديد بنجاح!');
        resetPostForm();
        loadAdminPosts();
      }
    }
  };
}

window.editPost = function(id, title, category, excerpt, body) {
  document.querySelector('#editingPostId').value = id;
  document.querySelector('#postTitle').value = decodeURIComponent(title);
  document.querySelector('#postCategory').value = category;
  document.querySelector('#postExcerpt').value = decodeURIComponent(excerpt);
  document.querySelector('#postBody').value = decodeURIComponent(body);
  document.querySelector('#formTitle').textContent = 'تعديل النص';
  document.querySelector('#cancelEditBtn').style.display = 'inline-block';
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

const cancelEditBtn = document.querySelector('#cancelEditBtn');
if(cancelEditBtn) {
  cancelEditBtn.onclick = () => { resetPostForm(); };
}

function resetPostForm() {
  document.querySelector('#postForm').reset();
  document.querySelector('#editingPostId').value = '';
  document.querySelector('#formTitle').textContent = 'إضافة نص جديد';
  document.querySelector('#cancelEditBtn').style.display = 'none';
}

window.deletePost = async function(id) {
  if (confirm('هل أنت متأكد من حذف هذا النص بشكل نهائي؟')) {
    const { error } = await supabaseClient.from('posts').delete().eq('id', id);
    if (error) {
      alert('خطأ أثناء الحذف: ' + error.message);
    } else {
      loadAdminPosts();
    }
  }
};


// ==================== إدارة معرض كسرة (إضافة، تعديل، حذف) ====================

async function loadAdminGallery() {
  const listContainer = document.querySelector('#adminGalleryList');
  if(!listContainer) return;
  
  const { data, error } = await supabaseClient.from('gallery').select('*').order('created_at', { ascending: false });

  if (error) {
    listContainer.innerHTML = `<p style="color: red;">خطأ في جلب عناصر المعرض: ${error.message}</p>`;
    return;
  }

  if (!data || data.length === 0) {
    listContainer.innerHTML = `<p style="color: var(--muted); font-size: 13px;">لا توجد عناصر مضافة في المعرض بعد.</p>`;
    return;
  }

  listContainer.innerHTML = data.map(item => `
    <div style="background: var(--card-bg); border: 1px solid var(--line); padding: 16px 20px; border-radius: 8px; display: flex; justify-content: space-between; align-items: center;">
      <div style="display: flex; align-items: center; gap: 15px;">
        ${item.image_url_1 ? `<img src="${item.image_url_1}" style="width: 50px; height: 50px; object-fit: cover; border-radius: 6px;" alt="">` : ''}
        <div>
          <h4 style="font-family: var(--font-serif); font-size: 18px; margin: 0 0 4px 0;">${item.title}</h4>
          <p style="font-size: 12px; color: var(--muted); margin: 0; max-width: 300px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${item.description || 'بدون وصف'}</p>
        </div>
      </div>
      <div style="display: flex; gap: 8px;">
        <button onclick="editGallery('${item.id}', '${encodeURIComponent(item.title || '')}', '${encodeURIComponent(item.description || '')}')" class="admin-btn" style="padding: 4px 12px; font-size: 12px; cursor: pointer;">تعديل</button>
        <button onclick="deleteGallery('${item.id}')" class="admin-btn" style="padding: 4px 12px; font-size: 12px; color: #b83333; border-color: #b83333; cursor: pointer;">حذف</button>
      </div>
    </div>
  `).join('');

}

const galleryForm = document.querySelector('#galleryForm');
if (galleryForm) {
  galleryForm.onsubmit = async (e) => {
    e.preventDefault();
    const id = document.querySelector('#editingGalleryId').value;
    const title = document.querySelector('#galleryTitle').value;
    const description = document.querySelector('#galleryDesc').value;
    const filesInput = document.querySelector('#galleryFiles');
    const files = filesInput.files;

    try {
      let imageUrls = [];

      // رفع الصور الجديدة إن وجدت
      if (files.length > 0) {
        if (files.length > 3) {
          alert('الحد الأقصى المسموح به هو 3 صور.');
          return;
        }
        for (let i = 0; i < files.length; i++) {
          const file = files[i];
          const fileName = `gallery_${Date.now()}_${i}.${file.name.split('.').pop()}`;
          
          const { error: uploadErr } = await supabaseClient.storage
            .from('posts') 
            .upload(fileName, file);

          if (uploadErr) throw uploadErr;

          const { data: { publicUrl } } = supabaseClient.storage
            .from('posts')
            .getPublicUrl(fileName);

          imageUrls.push(publicUrl);
        }
      }

      if (id) {
        // تحديث العنصر
        let updateData = { title, description };
        if (imageUrls.length > 0) {
          if (imageUrls[0]) updateData.image_url_1 = imageUrls[0];
          if (imageUrls[1]) updateData.image_url_2 = imageUrls[1];
          if (imageUrls[2]) updateData.image_url_3 = imageUrls[2];
        }

        const { error: updateErr } = await supabaseClient.from('gallery').update(updateData).eq('id', id);
        if (updateErr) throw updateErr;

        alert('تم تعديل عنصر المعرض بنجاح!');
        resetGalleryForm();
        loadAdminGallery();
      } else {
        if (files.length === 0) {
          alert('الرجاء اختيار صورة واحدة على الأقل للعنصر الجديد.');
          return;
        }

        const { error: insertErr } = await supabaseClient.from('gallery').insert({
          title,
          description,
          image_url_1: imageUrls[0] || null,
          image_url_2: imageUrls[1] || null,
          image_url_3: imageUrls[2] || null
        });

        if (insertErr) throw insertErr;

        alert('تم رفع ونشر العنصر في معرض كسرة بنجاح!');
        resetGalleryForm();
        loadAdminGallery();
      }
    } catch (err) {
      alert('حدث خطأ أثناء العملية: ' + err.message);
      console.error(err);
    }
  };
}

window.editGallery = function(id, title, description) {
  document.querySelector('#editingGalleryId').value = id;
  document.querySelector('#galleryTitle').value = decodeURIComponent(title);
  document.querySelector('#galleryDesc').value = decodeURIComponent(description);
  document.querySelector('#galleryFormHeading').textContent = 'تعديل عنصر المعرض';
  document.querySelector('#cancelGalleryEditBtn').style.display = 'inline-block';
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

const cancelGalleryEditBtn = document.querySelector('#cancelGalleryEditBtn');
if (cancelGalleryEditBtn) {
  cancelGalleryEditBtn.onclick = () => { resetGalleryForm(); };
}

function resetGalleryForm() {
  document.querySelector('#galleryForm').reset();
  document.querySelector('#editingGalleryId').value = '';
  document.querySelector('#galleryFormHeading').textContent = 'إضافة عنصر جديد لـ "معرض كسرة"';
  document.querySelector('#cancelGalleryEditBtn').style.display = 'none';
}

window.deleteGallery = async function(id) {
  if (confirm('هل أنت متأكد من حذف عنصر المعرض هذا بشكل نهائي؟')) {
    const { error } = await supabaseClient.from('gallery').delete().eq('id', id);
    if (error) {
      alert('خطأ أثناء الحذف: ' + error.message);
    } else {
      loadAdminGallery();
    }
  }
};

// تشغيل التحقق عند تحميل الملف
checkAuth();
