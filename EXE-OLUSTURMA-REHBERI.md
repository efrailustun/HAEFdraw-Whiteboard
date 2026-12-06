# 🚀 Tecton Canvas - Tek Tıkla Windows .EXE Oluşturma Rehberi

Tüm yapılandırma (Electron, Vite derlemesi, pencere ayarları ve Windows paketleyicisi) projenize önceden entegre edilmiştir. Sizin yapmanız gereken işlem yalnızca bir tık kadar basittir.

---

## ⚡ En Kolay Yol: Tek Tıkla Otomatik Oluşturma (Önerilen)

1. Projeyi bilgisayarınıza indirin (AI Studio sağ üst menüsünden **Download / Export ZIP** seçeneğiyle).
2. ZIP dosyasını klasöre çıkartın.
3. Klasörün içindeki **`build-exe.bat`** dosyasına **çift tıklayın**.
4. Script otomatik olarak:
   - Gerekli paketleri kontrol eder.
   - Uygulamanızı derler.
   - **`dist-electron`** klasörü içinde **Setup `.exe`** (kurulum dosyası) ve **Portable `.exe`** (kurulumsuz tek tıkla çalışan) dosyalarını oluşturur ve klasörü doğrudan önünüze açar!

---

## 💻 Alternatif: Terminal / Komut Satırı ile Oluşturma

Terminal üzerinden çalıştırmak isterseniz proje dizininde şu iki komutu yazmanız yeterlidir:

```bash
# 1. Bağımlılıkları yükleyin (sadece ilk seferde gerekir)
npm install

# 2. EXE dosyasını oluşturun
npm run electron:build
```

### Çıktı Dosyaları Nerede Olur?
İşlem bittiğinde proje ana dizininde açılan **`dist-electron`** klasöründe şu iki dosya yer alır:
- **`Tecton Canvas Setup 1.0.0.exe`**: Klasik Windows kurulum sihirbazı (Masaüstüne kısayol atar, Başlat menüsüne ekler).
- **`Tecton Canvas 1.0.0.exe`**: Kurulum gerektirmeyen **Portable** (Taşınabilir) sürüm. USB belleğe atıp istediğiniz bilgisayarda doğrudan çalıştırabilirsiniz.

---

## 🛠️ Masaüstü Modunda Geliştirme Yapmak / Test Etmek İsterseniz:
```bash
npm run electron:dev
```
Bu komut Vite sunucusunu ve Electron masaüstü penceresini aynı anda başlatır.
