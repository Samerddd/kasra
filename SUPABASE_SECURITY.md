# تأمين قاعدة بيانات كسرة

تمت إزالة كلمة مرور الأدمن من الواجهة. الخطوة الضرورية المتبقية هي تفعيل Row Level Security في مشروع Supabase؛ لا يمكن للواجهة الأمامية وحدها منع الكتابة المباشرة على قاعدة البيانات.

نفّذ السياسات من **Supabase Dashboard → SQL Editor** بعد التأكد من اسم البريد الإداري الصحيح. يجب أن يكون البريد الوارد أدناه مطابقاً لحساب المدير في Supabase.

```sql
alter table public.posts enable row level security;
alter table public.gallery enable row level security;
alter table public.ratings enable row level security;
alter table public.favorites enable row level security;

create policy "Public can read published content" on public.posts for select using (true);
create policy "Public can read gallery" on public.gallery for select using (true);
create policy "Only admin edits posts" on public.posts for all using (auth.jwt() ->> 'email' = 'admin@kasra.com') with check (auth.jwt() ->> 'email' = 'admin@kasra.com');
create policy "Only admin edits gallery" on public.gallery for all using (auth.jwt() ->> 'email' = 'admin@kasra.com') with check (auth.jwt() ->> 'email' = 'admin@kasra.com');

create policy "Users manage their own ratings" on public.ratings for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage their own favorites" on public.favorites for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
```

لا تنشر مفاتيح `service_role` في ملفات الموقع. المفتاح العام المستخدم في الواجهة مسموح فقط مع سياسات RLS الصحيحة.
