# PlayDay

Toshkentdagi PlayStation ijarasi uchun o‘zbekcha sayt. HTML, CSS, JavaScript, Three.js, Node.js va SQLite ishlatilgan. Shriftlar, 3D model, muqovalar va kutubxonalar loyiha ichida.

## Ishga tushirish

Node.js 24 yoki yangiroq versiya kerak. ZIP arxivini oching va `package.json` joylashgan papkada terminaldan quyidagini bajaring.

```sh
npm start
```

Brauzerda [PlayDay](http://localhost:3478/) sahifasini oching. PowerShell skriptlarni cheklasa, `npm.cmd start` yoki `node server.js` ishlaydi. Paket o‘rnatish shart emas. HTML faylini bevosita ochish yoki faqat statik serverdan foydalanish hisoblar va buyurtmalar API’sini ishga tushirmaydi.

- `npm test` besh guruh testni vaqtinchalik xotira bazasida ishlatadi.
- `npm run orders` buyurtmalarni server terminalida yangisidan boshlab ko‘rsatadi. Natijada mijoz ma’lumoti bor. Faqat mas’ul xodimlar ko‘rsin.
- Serverni to‘xtatish uchun terminalda Ctrl+C ni bosing.
- Sichqoncha yoki barmoq bilan geympadni aylantiring. Ikki marta bosish yoki klaviaturadagi Home dastlabki holatni tiklaydi. WebGL 2 yo‘q bo‘lsa Blender’da tayyorlangan statik render chiqadi.

## Buyurtma va narxlar

- PS3, PS4 va PS5 uchun berilgan 1, 2 va 3 sutkalik narxlar butun muddat uchun jami. PS5 3 sutka 180 000 so‘m. Yetkazish 0 so‘m.
- PS4 uchun o‘zi olib ketish faqat 1 sutkaga 130 000 so‘m. Boshqa muddatlarda bu tugma chiqmaydi.
- PS3 va PS5 konsollarida 0 dan 3 tagacha qo‘shimcha geympad tanlash mumkin. Har biri uchun ijara davomida bir marta tegishlicha 10 000 va 30 000 so‘m hisoblanadi. PS4 uchun qo‘shimcha geympad narxi ko‘rsatilmagan.
- 12 ta oflayn to‘plamda 82 ta alohida katalog nomi bor. Moslik PlayDay bergan ro‘yxatlar asosida hisoblanadi. O‘yin qaysi konsol to‘plamida tilga olingan bo‘lsa, o‘sha platformada mavjud deb olinadi. GTA 6 yettita PS5 to‘plamida ko‘rsatilgan. Ommaga ochishdan oldin haqiqiy mavjudlikni tasdiqlang.
- Qo‘shimcha o‘yinlar buyurtmada ro‘yxat sifatida saqlanadi. Narxi berilmagani sababli ijara summasiga haq qo‘shilmaydi. Shartlar, vaqt va mavjudlik telefon orqali kelishiladi.
- Bir savat bitta konsol ijarasi uchun. Mehmonning sevimli o‘yinlari va savati brauzerda saqlanadi. Tizimga kirganda sevimlilar birlashtiriladi va mehmonning to‘ldirilgan savati ustun turadi. Buyurtma uchun profil kerak. Telefon yoki email tasdiqlash xizmati ulanmagan.
- Buyurtma bazaga yoziladi va profil tarixida chiqadi. Avtomatik Telegram, SMS, email jo‘natish, onlayn to‘lov yoki ombordagi konsolni avtomatik band qilish sozlanmagan.

## Fayllar

- `index.html` — sahifa, navigatsiya, kontaktlar, narx kartalari va JSON-LD.
- `style.css` — moslashuvchan dizayn, dialoglar va animatsiyalar.
- `js/scene.js` — haqiqiy 3D geometriya, yoritish, scroll va interaktiv boshqarish.
- `js/catalog.js` — to‘plamlar, narxlar va brauzer bilan server uchun umumiy tekshiruv. Narx o‘zgarsa, `index.html` ichidagi kartalar va qidiruv ma’lumotlarini ham yangilang.
- `js/app.js` — savat, sevimlilar, profil va buyurtma oqimi. `js/covers.js` — o‘yin nomi va mahalliy rasm raqami.
- `server.js` — API, sessiyalar, statik fayllar va ma’lumotlar bazasi. `orders.js` — sotuvchi uchun buyurtmalar ro‘yxati.
- `credits.html` — 3D model, rasmlar va litsenziyalar manbalari. Geympad geometriyasi Taohid Animation’ning “PS5 Controller” modelidan moslashtirilgan, CC BY 4.0. Modelga oid manbalar sahifasini saqlang. Tijoriy foydalanishdan oldin o‘yin muqovalari bo‘yicha ruxsatlarni tekshiring yoki o‘zingizga tegishli tasvirlarga almashtiring.

## Internetga joylash

Sayt doimiy diskli Node.js serverida bitta jarayon sifatida ishlashi uchun tuzilgan. Standart manzil `127.0.0.1` va port `3478`. Server oldida HTTPS reverse proxy sozlang. Hostingga mos `PORT`, `HOST` va `SITE_URL` muhit o‘zgaruvchilarini bering. `SITE_URL` haqiqiy to‘liq HTTPS domen bo‘lishi kerak. Masalan, `https://playday.example` o‘rniga o‘z domeningizni yozing.

Ma’lumotlar standart holda `data/playday.sqlite` fayliga tushadi. `PLAYDAY_DB` bilan boshqa doimiy fayl yo‘lini ko‘rsatish mumkin. Serverga yozish huquqi bering. Bazani, uning WAL fayllarini va mijoz ma’lumotlarini ochiq repozitoriyga joylamang. Zaxira nusxasini rejalashtiring. Ommaga ochishdan oldin telefon va manzillarga ishlov berish bo‘yicha maxfiylik matnini, sessiya va kirish cheklovlarini hostingga moslang.

Server `SITE_URL` asosida canonical, Open Graph, `/robots.txt` va `/sitemap.xml` ni yaratadi. Domen ochilgach Google Search Console’da egalikni tasdiqlab, sitemap yuboring. Indekslash va qidiruv natijalaridagi o‘rinni Google belgilaydi.

# PlayDay
