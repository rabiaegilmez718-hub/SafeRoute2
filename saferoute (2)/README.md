# SafeRoute - Güvenli Yolculuk & Acil Takip Sistemi

SafeRoute, kullanıcıların seyahat rotalarını güvenlik skorlarına (aydınlatma, kalabalık düzeyi) göre seçebildiği, akıllı SOS sayacı, sahte çağrı simülasyonu ve güvenli SMS bildirim sistemine sahip kapsamlı bir seyahat güvenliği uygulamasıdır.

Bu proje **React + Vite + Tailwind CSS** ve **Firebase** altyapısıyla geliştirilmiştir.

---

## 🚀 Yerel Kurulum (Local Setup)

1. **Projeyi İndirin:**
   AI Studio editörünün sağ üst kısmında yer alan Ayarlar (Settings) menüsünden **Export ZIP** seçeneğini seçerek veya GitHub entegrasyonuyla projeyi yerel bilgisayarınıza indirin.

2. **Bağımlılıkları Yükleyin:**
   Proje ana klasöründe terminalinizi açıp şu komutu çalıştırın:
   ```bash
   npm install
   ```

3. **Geliştirme Sunucusunu Başlatın:**
   ```bash
   npm run dev
   ```
   Uygulama yerel bilgisayarınızda `http://localhost:3000` adresinde çalışacaktır.

---

## ⚙️ Firebase Ayarlarının Yapılandırılması

Projeyi yerelinizde veya başka bir sunucuda çalıştırırken Firebase bağlantınızın aktif kalması için proje ayarlarınızı iki şekilde tanımlayabilirsiniz:

### Seçenek A: `firebase-applet-config.json` Dosyası
Proje kök dizininde `firebase-applet-config.json` adında bir dosya oluşturup (veya var olanı kullanarak) içerisine kendi Firebase bilgilerinizi girebilirsiniz:

```json
{
  "projectId": "melodic-nation-tn56p",
  "appId": "1:909318866792:web:4fb5c9ee93e5ca108d38dd",
  "apiKey": "AIzaSyAAjuvE3u1XpsggHhvCPLwf4dr087Ls6ns",
  "authDomain": "melodic-nation-tn56p.firebaseapp.com",
  "firestoreDatabaseId": "ai-studio-8b4a2da9-6e2a-4d57-ba5f-5e33e3d535ea",
  "storageBucket": "melodic-nation-tn56p.firebasestorage.app",
  "messagingSenderId": "909318866792",
  "measurementId": ""
}
```

### Seçenek B: `.env` Dosyası (Çoklu Ortam & Güvenli Kurulum)
Proje kök dizininde `.env` isminde bir dosya oluşturun ve `.env.example` içindeki değişkenleri doldurun:

```env
VITE_FIREBASE_API_KEY="Sizin_API_Keyiniz"
VITE_FIREBASE_AUTH_DOMAIN="Sizin_Auth_Domaininiz"
VITE_FIREBASE_PROJECT_ID="Sizin_Project_IDniz"
VITE_FIREBASE_STORAGE_BUCKET="Sizin_Bucket_Adresiniz"
VITE_FIREBASE_MESSAGING_SENDER_ID="Sizin_Sender_IDniz"
VITE_FIREBASE_APP_ID="Sizin_App_IDniz"
VITE_FIREBASE_DATABASE_ID="Sizin_Database_IDniz"
```

---

## 🔐 Firebase Konsolunda Açılması Gereken Ayarlar

Kayıt olma ve giriş hatası yaşanmasını engellemek için Firebase Konsolunuzda (`https://console.firebase.google.com/`) şu özellikleri açmalısınız:

1. **Anonim Girişi Aktifleştirin:**
   * Firebase Console > **Authentication** > **Sign-in method** sekmesine gidin.
   * **Anonymous** (Anonim) seçeneğini bularak aktifleştirin ve kaydedin.
   * *Not:* Uygulama, kayıt ol tuşuna tıklandığında geçici şifresiz anonim oturum açarak verilerinizi güvenle ve bulutta saklamanızı sağlar.

2. **Firestore Database Kuralları:**
   * Projede bulunan `firestore.rules` kurallarını, Firebase Console > **Firestore Database** > **Rules** sekmesine kopyalayıp yayınlayın (Publish).
   * Bu kurallar, kişisel profil verilerinizin ve acil durum rehberinizin sadece sizin tarafınızdan okunmasını ve yazılmasını garanti altına alır (Zero-Trust Security).

---

## 📱 Android Studio ve Mobil Entegrasyon

Eğer bu web arayüzünü Android uygulamanıza gömmek istiyorsanız:
* Bir Android WebView projesi kurarak bu web uygulamasını `URL` adresi üzerinden yükleyebilir veya static build ederek Android asset klasörüne gömebilirsiniz.
* Yerel GPS takibi koordinat izinleri için `AndroidManifest.xml` dosyanızda ACCESS_FINE_LOCATION izinlerini vermeyi unutmayın.
