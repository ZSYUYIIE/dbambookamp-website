// Public, server-rendered information for visitors and the Google OAuth consent screen.
const contact = '<a href="mailto:dr.dotiiee@gmail.com">dr.dotiiee@gmail.com</a>';
const pages = {
  about: {
    en: [
      "About the app",
      `
        <p>DBamboo Kamp Experiment helps farm staff record agricultural experiments, assess plants at each growth stage, and compare results using crop scoring guides and weights.</p>
        <p>Google sign-in verifies your email address.
        The farm administrator must register your email before you can access experiment records.
        The app requests only your Google email identity, with the <code>openid email</code> scopes.
        It does not request access to Gmail, Google Drive, Calendar, or your contacts.</p>
        <p>For access, support, or privacy requests, contact ${contact}.</p>
        <p><a href="/">Open the app</a></p>
      `,
    ],
    id: [
      "Tentang aplikasi",
      `
        <p>DBamboo Kamp Experiment membantu staf kebun mencatat percobaan pertanian, menilai tanaman pada setiap tahap pertumbuhan, dan membandingkan hasil menggunakan panduan serta bobot penilaian tanaman.</p>
        <p>Login Google memverifikasi alamat email Anda.
        Administrator kebun harus mendaftarkan email Anda sebelum Anda dapat mengakses catatan percobaan.
        Aplikasi hanya meminta identitas email Google melalui cakupan <code>openid email</code>.
        Aplikasi tidak meminta akses ke Gmail, Google Drive, Kalender, atau kontak Anda.</p>
        <p>Untuk akses, bantuan, atau permintaan privasi, hubungi ${contact}.</p>
        <p><a href="/">Buka aplikasi</a></p>
      `,
    ],
  },
  privacy: {
    en: [
      "Privacy policy",
      `
        <p>Updated 15 December 2026.
        This policy describes data use by DBamboo Kamp Experiment.</p>
        <h3>Information used</h3>
        <p>Google provides your verified email address during sign-in.
        The app uses it to check the farm's staff list, identify assessment authors, and manage administrator access.
        Google sign-in tokens are processed to establish a session.
        The app does not store your Google password or request access to other Google services.</p>
        <p>The app stores registered staff emails, experiment and plant records, scores, notes, assessment authors and timestamps, and the date and administrator of the latest recorded data export.
        If you ask for access, the app stores your email and when you asked until an administrator approves or declines the request, and for no more than 30 days.
        Avoid entering unrelated personal or sensitive information in notes.</p>
        <h3>Storage and access</h3>
        <p>Cloudflare Workers hosts the app and Cloudflare D1 stores its records.
        Google processes sign-in requests.
        Farm administrators can manage staff and access farm records, including assessment authors.
        Staff can read their own assessments and see whether a plant has already been scored. Scores, notes and the author of someone else's assessment remain private to that person and administrators.
        Administrators can download copies of farm data and are responsible for handling those copies.</p>
        <p>The app uses Google identity information for authentication and access management.
        It does not sell Google identity information or use it for advertising.
        Hosting providers may process technical request information and operational logs to run and troubleshoot the service.</p>
        <h3>Cookies and browser storage</h3>
        <p>A secure, HTTP-only session cookie keeps you signed in for 30 days and renews during use.
        A temporary sign-in cookie lasts up to ten minutes.
        Signing out clears the app's session cookie.
        Browser storage remembers your language and the screen to return to after sign-in. Unsubmitted score, experiment setup, and crop scoring drafts are stored in this browser for the signed-in email. They stay on this device and are separate from server backups. Submit or discard drafts to remove them. Clearing browser data also removes them.</p>
        <h3>Retention and your choices</h3>
        <p>Farm records remain until an administrator deletes them.
        Removing staff access does not automatically erase their historical assessment authorship.
        Exported copies and provider backups may retain records separately.
        Contact the administrator to request access, correction, removal of access, or deletion of personal information.
        The administrator will explain any records that need to be retained.</p>
        <p>You can also remove the app's Google connection in <a href="https://myaccount.google.com/connections">your Google account settings</a>.
        This does not delete existing farm records or immediately clear an existing app session.
        Sign out of the app as well.</p>
        <h3>Contact and updates</h3>
        <p>Contact ${contact} about privacy or data requests.
        Changes to this policy will be published on this page with an updated date.</p>
      `,
    ],
    id: [
      "Kebijakan privasi",
      `
        <p>Diperbarui 15 Desember 2026.
        Kebijakan ini menjelaskan penggunaan data oleh DBamboo Kamp Experiment.</p>
        <h3>Informasi yang digunakan</h3>
        <p>Google memberikan alamat email terverifikasi Anda saat masuk.
        Aplikasi menggunakannya untuk memeriksa daftar staf kebun, mengidentifikasi penulis penilaian, dan mengelola akses administrator.
        Token login Google diproses untuk membuat sesi.
        Aplikasi tidak menyimpan sandi Google atau meminta akses ke layanan Google lainnya.</p>
        <p>Aplikasi menyimpan email staf terdaftar, catatan percobaan dan tanaman, nilai, catatan, penulis dan waktu penilaian, serta tanggal dan administrator ekspor data terakhir yang dicatat.
        Jika Anda meminta akses, aplikasi menyimpan email Anda dan waktu permintaan sampai administrator menyetujui atau menolaknya, paling lama 30 hari.
        Hindari memasukkan informasi pribadi atau sensitif yang tidak berkaitan dalam catatan.</p>
        <h3>Penyimpanan dan akses</h3>
        <p>Cloudflare Workers menjalankan aplikasi dan Cloudflare D1 menyimpan catatannya.
        Google memproses permintaan masuk.
        Administrator kebun dapat mengelola staf dan mengakses catatan kebun, termasuk penulis penilaian.
        Staf dapat membaca penilaian mereka sendiri dan melihat apakah tanaman sudah dinilai. Skor, catatan, dan penulis penilaian orang lain hanya dapat dilihat oleh orang tersebut dan administrator.
        Administrator dapat mengunduh salinan data kebun dan bertanggung jawab menangani salinan tersebut.</p>
        <p>Aplikasi menggunakan informasi identitas Google untuk autentikasi dan pengelolaan akses.
        Aplikasi tidak menjual informasi identitas Google atau menggunakannya untuk iklan.
        Penyedia hosting dapat memproses informasi teknis permintaan dan log operasional untuk menjalankan layanan dan mengatasi masalah.</p>
        <h3>Cookie dan penyimpanan browser</h3>
        <p>Cookie sesi yang aman dan HTTP-only mempertahankan login selama 30 hari dan diperpanjang saat digunakan.
        Cookie login sementara berlaku hingga sepuluh menit.
        Keluar menghapus cookie sesi aplikasi.
        Penyimpanan browser mengingat bahasa Anda dan halaman tujuan setelah masuk. Draf penilaian yang belum dikirim, termasuk catatan, disimpan di browser ini untuk email yang masuk. Draf tidak dibagikan antarperangkat atau dimasukkan dalam cadangan server. Kirim atau buang draf untuk menghapusnya; menghapus data browser juga menghapus draf.</p>
        <h3>Penyimpanan data dan pilihan Anda</h3>
        <p>Catatan kebun disimpan hingga dihapus administrator.
        Menghapus akses staf tidak otomatis menghapus identitas penulis pada penilaian sebelumnya.
        Salinan ekspor dan cadangan penyedia dapat menyimpan catatan secara terpisah.
        Hubungi administrator untuk meminta akses, koreksi, pencabutan akses, atau penghapusan informasi pribadi.
        Administrator akan menjelaskan jika ada catatan yang perlu disimpan.</p>
        <p>Anda juga dapat menghapus koneksi aplikasi di <a href="https://myaccount.google.com/connections">setelan akun Google</a>.
        Tindakan ini tidak menghapus catatan kebun atau langsung mengakhiri sesi aplikasi yang masih aktif.
        Keluar juga dari aplikasi.</p>
        <h3>Kontak dan pembaruan</h3>
        <p>Hubungi ${contact} untuk pertanyaan privasi atau permintaan data.
        Perubahan kebijakan akan diterbitkan di halaman ini dengan tanggal yang diperbarui.</p>
      `,
    ],
  },
  terms: {
    en: [
      "Terms of use",
      `
        <p>Updated 14 December 2026.
        These terms describe use of DBamboo Kamp Experiment.</p>
        <h3>Purpose and access</h3>
        <p>This app supports the farm's agricultural experiment records and comparisons.
        Access is for people registered by the farm administrator using their own Google account.
        Google sign-in alone does not grant access to farm records.</p>
        <h3>Responsible use</h3>
        <p>Keep your account secure, enter records accurately, and only access or change information you are authorized to handle.
        Do not attempt to bypass access controls, disrupt the service, or enter unrelated confidential information.
        Tell the administrator about mistakes or suspected unauthorized access.</p>
        <h3>Records and results</h3>
        <p>Scores and comparisons depend on the observations, scoring guides, weights, and records entered by users.
        Review those inputs and the field conditions before making farm decisions.
        Administrators manage access and backups.
        Coordinate corrections and deletion requests with them.</p>
        <h3>Availability</h3>
        <p>Availability depends on the app, Google sign-in, and Cloudflare hosting, including their service limits.
        Interruptions and updates may occur.
        Keep appropriate copies of records needed for farm operations.</p>
        <h3>Privacy and contact</h3>
        <p>The <a href="/privacy">privacy policy</a> explains data use.
        For support, access, or questions about these terms, contact ${contact}.
        Updates to these terms will be posted here with a revised date.</p>
      `,
    ],
    id: [
      "Ketentuan penggunaan",
      `
        <p>Diperbarui 14 Desember 2026.
        Ketentuan ini menjelaskan penggunaan DBamboo Kamp Experiment.</p>
        <h3>Tujuan dan akses</h3>
        <p>Aplikasi ini mendukung pencatatan dan perbandingan percobaan pertanian kebun.
        Akses diberikan kepada orang yang didaftarkan administrator kebun dan menggunakan akun Google sendiri.
        Login Google saja tidak memberikan akses ke catatan kebun.</p>
        <h3>Penggunaan yang bertanggung jawab</h3>
        <p>Jaga keamanan akun, masukkan catatan dengan akurat, dan hanya akses atau ubah informasi sesuai wewenang Anda.
        Jangan mencoba melewati kontrol akses, mengganggu layanan, atau memasukkan informasi rahasia yang tidak berkaitan.
        Laporkan kesalahan atau dugaan akses tanpa izin kepada administrator.</p>
        <h3>Catatan dan hasil</h3>
        <p>Nilai dan perbandingan bergantung pada pengamatan, panduan penilaian, bobot, dan catatan yang dimasukkan pengguna.
        Tinjau masukan tersebut dan kondisi lapangan sebelum mengambil keputusan kebun.
        Administrator mengelola akses dan cadangan.
        Koordinasikan koreksi dan permintaan penghapusan dengan administrator.</p>
        <h3>Ketersediaan</h3>
        <p>Ketersediaan bergantung pada aplikasi, login Google, dan hosting Cloudflare, termasuk batas layanan mereka.
        Gangguan dan pembaruan dapat terjadi.
        Simpan salinan catatan yang diperlukan untuk operasional kebun.</p>
        <h3>Privasi dan kontak</h3>
        <p><a href="/privacy">Kebijakan privasi</a> menjelaskan penggunaan data.
        Untuk bantuan, akses, atau pertanyaan tentang ketentuan ini, hubungi ${contact}.
        Pembaruan ketentuan akan diterbitkan di halaman ini dengan tanggal yang diperbarui.</p>
      `,
    ],
  },
};

const page = (content) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="google-site-verification" content="11PkGG4u2IrfxDv78yojKb0aj7smLWEMEa-j5fQLZ5M">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${content.en[0]} · DBamboo Kamp Experiment</title>
<link rel="stylesheet" href="/style.css">
</head>
<body>
<main class="public-page">
<h1>DBamboo Kamp Experiment</h1>
<nav aria-label="Information pages">
<a href="/about">About / Tentang</a> ·
<a href="/privacy">Privacy / Privasi</a> ·
<a href="/terms">Terms / Ketentuan</a> ·
<a href="/">Open app / Buka aplikasi</a>
</nav>
<p><a href="#english">English</a> · <a href="#indonesia">Bahasa Indonesia</a></p>
<section id="english" lang="en"><h2>${content.en[0]}</h2>${content.en[1]}</section>
<hr>
<section id="indonesia" lang="id"><h2>${content.id[0]}</h2>${content.id[1]}</section>
</main>
</body>
</html>`;

export const publicPages = Object.fromEntries(
  Object.entries(pages).map(([path, content]) => [
    "/" + path,
    { type: "text/html; charset=utf-8", body: page(content) },
  ]),
);
