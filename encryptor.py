from cryptography.fernet import Fernet
import os

# 1. توليد مفتاح سري وحفظه (يجب الاحتفاظ بهذا الملف في مكان آمن وعدم ضياعه)
def generate_key():
    key = Fernet.generate_key()
    with open("secret.key", "wb") as key_file:
        key_file.write(key)
    print("تم إنشاء وحفظ مفتاح التشفير في ملف secret.key بنجاح.")

# 2. قراءة المفتاح المخزن
def load_key():
    if not os.path.exists("secret.key"):
        raise FileNotFoundError("ملف المفتاح (secret.key) غير موجود! قم بتوليد المفتاح أولاً.")
    return open("secret.key", "rb").read()

# 3. تشفير ملف معين
def encrypt_file(file_path):
    key = load_key()
    f = Fernet(key)
    
    with open(file_path, "rb") as file:
        file_data = file.read()
    
    encrypted_data = f.encrypt(file_data)
    
    with open(file_path, "wb") as file:
        file.write(encrypted_data)
    print(f"تم تشفير الملف بنجاح: {file_path}")

# 4. فك تشفير الملف
def decrypt_file(file_path):
    key = load_key()
    f = Fernet(key)
    
    with open(file_path, "rb") as file:
        encrypted_data = file.read()
    
    decrypted_data = f.decrypt(encrypted_data)
    
    with open(file_path, "wb") as file:
        file.write(decrypted_data)
    print(f"تم فك تشفير الملف بنجاح: {file_path}")

if __name__ == "__main__":
    # طريقة الاستخدام:
    
    # الخطوة الأولى: قم بإلغاء التعليق (أزل الـ #) عن السطر التالي وشغل السكريبت "مرة واحدة فقط" لإنشاء المفتاح:
    # generate_key()
    
    # الخطوة الثانية: حدد اسم أو مسار الملف المراد تشفيره (تأكد من وجود الملف في نفس المجلد)
    target_file = "my_secure_data.txt"
    
    # لتشفير الملف:
    # encrypt_file(target_file)
    
    # لفك تشفيره لاحقاً:
    # decrypt_file(target_file)