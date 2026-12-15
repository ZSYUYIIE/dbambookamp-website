// Bahasa Indonesia text for every screen. web/i18n/en.js and web/i18n/id.js list the same keys
// in the same order, so the two files can be read side by side.
// {name} placeholders are filled in by t() in web/i18n.js.
export default {
  "setupDraft.saved": "Draf tersimpan di peramban ini.",
  "setupDraft.failed":
    "Peramban ini tidak dapat menyimpan draf. Simpan sebelum keluar agar perubahan tidak hilang.",
  "setupDraft.leave":
    "Keluar dari formulir ini? Peramban tidak dapat menyimpan draf, jadi perubahan Anda mungkin hilang.",
  "setupDraft.discard": "Perubahan pengaturan yang belum disimpan akan dihapus dari peramban ini.",
  "setupDraft.ruleChanged":
    "Draf ini memakai versi penilaian lama. Salin perubahan yang ingin disimpan, lalu buang draf untuk mulai dari versi terbaru.",
  "common.recordsChanged": "Data berubah saat dimuat. Coba lagi untuk melihat skor terbaru.",
  "experiments.groupUnavailable":
    "Kelompok perbandingan atau versi penilaian ini sudah tidak tersedia.",
  "experiments.pinnedGroup":
    "Perlakuan ini memakai versi penilaian yang sama dengan perlakuan lain dalam kelompok ini.",
  "draft.tag": "Draf",
  "draft.current":
    "Penilaian terkirim terbaru ({date}) — Produksi / Batang / Daun {scores}. Catatan {notes}.",
  "draft.saved":
    "Draf tersimpan di perangkat ini dan belum dikirim. Anda dapat berpindah tanaman atau kembali melalui peramban ini.",
  "draft.failed":
    "Peramban ini tidak dapat menyimpan draf. Biarkan tab terbuka dan kirim penilaian sebelum memuat ulang atau menutupnya.",
  "draft.conflict":
    "Skor tersimpan berubah sejak draf dibuat. Saya telah memeriksa skor terbaru dan ingin menggantinya dengan draf ini.",
  "draft.discard": "Buang draf",
  "draft.discardTitle": "Buang draf ini?",
  "draft.discardBody":
    "Menghapus perubahan yang belum dikirim untuk tanaman dan tahap ini dari perangkat. Skor yang sudah dikirim tetap tersimpan.",
  "score.occupied":
    "Orang lain sudah menilai tanaman ini pada tahap ini. Pilih tanaman lain atau hubungi administrator jika skor perlu diperbaiki.",
  "score.byAnother": "Dinilai oleh orang lain",
  "score.pickAnother": "Pilih percobaan lain",
  "score.viewResults": "Lihat hasil tahap ini",
  "export.grade": "Nilai huruf keseluruhan",
  "export.gradeOf": "Nilai huruf {measure}",
  "verdict.incompleteTitle": "Unggul sementara · {name}",
  "verdict.incomplete":
    "{a} sementara unggul {gap} poin dari {b}, tetapi masih ada penilaian atau skor perlakuan yang belum tersedia. Lengkapi perbandingan sebelum memilih pemenang.",
  "results.measure": "Tampilkan ukuran",
  "results.individualNote": "{crop}, {stage}. Skor setiap percobaan dari 100.",
  "results.individual": "Skor setiap percobaan",
  "results.addToGroup": "Tambah perlakuan ke kelompok ini",
  "results.groupOption": "{name} ({count})",
  "results.ungroupedHint":
    "Percobaan ini ditampilkan secara terpisah. Untuk membandingkan perlakuan, buka setiap percobaan dan pilih kelompok yang sama di Ubah detail.",
  "results.ungrouped": "Tanpa kelompok",
  "results.versionNotice":
    "Hanya menampilkan versi penilaian {version}. Perubahan aturan membuat kelompok perbandingan terpisah agar skor yang tidak sebanding tidak tercampur. Pilih kelompok lain di bawah.",
  "crops.versionNotice":
    "Menyimpan akan membuat versi penilaian {next} untuk uji coba baru. Percobaan yang ada tetap memakai versi {version}. Untuk menambah perlakuan pada versi lama, buka kelompok perbandingannya di Hasil.",
  "verdict.winner": "Pemenang jelas · {name}",
  "verdict.close": "Belum dapat ditentukan",
  "verdict.needTreatments":
    "Nilai setidaknya dua perlakuan pada tahap pertumbuhan ini untuk membandingkannya.",
  "verdict.needPlants":
    "{a} unggul {gap} poin dari {b}. Nilai setidaknya dua tanaman independen pada masing-masing dari dua perlakuan teratas sebelum memilih pemenang.",
  "verdict.smallGap":
    "{a} unggul {gap} poin dari {b}. Pemenang jelas membutuhkan selisih setidaknya 10 poin.",
  "verdict.uncertain":
    "{a} unggul {gap} poin dari {b}, tetapi interval 95% untuk selisihnya ({interval}) mencakup nol. Nilai lebih banyak tanaman independen untuk mengurangi ketidakpastian.",
  "verdict.winnerReason":
    "{a} unggul {gap} poin dari {b}. Selisihnya setidaknya 10 poin dan interval 95%-nya ({interval}) di atas nol.",
  "verdict.scope":
    "Perbandingan ini memakai dua rata-rata teratas pada tahap yang dipilih. Hasil masih sementara jika ada penilaian yang belum selesai.",
  "chart.legend":
    "Panjang setiap bar menunjukkan rata-rata dari 100. Garis berujung menunjukkan interval 95%. Garis berhenti di tepi grafik. Interval lengkap ditampilkan di bawah setiap bar.",
  "chart.description": "Rata-rata {mean}, nilai huruf {grade}, interval 95% {interval}.",
  "chart.grade": "Nilai huruf {grade}",
  "chart.stats": "{n} dinilai · SD {sd} · Interval 95% {interval}",
  "chart.pending": "{count} belum dinilai",
  "chart.unscored": "Belum ada skor untuk ukuran ini.",
  "chart.unavailable": "tidak tersedia jika kurang dari dua tanaman dinilai",
  "method.verdict":
    "Pemenang jelas membutuhkan setidaknya dua tanaman dinilai pada masing-masing dari dua perlakuan teratas, selisih rata-rata setidaknya 10 poin, dan interval Welch 95% untuk selisih yang seluruhnya di atas nol. Aturan ini berlaku untuk skor berbobot dan setiap ukuran.",
  "method.grades":
    "Nilai huruf memakai skor asli sebelum pembulatan. Mencapai target percobaan (50) mendapat B. Rentang sementara ini masih perlu persetujuan pemilik kebun.",
  "method.exploratory":
    "Ini perbandingan eksploratif dua rata-rata teratas tanpa penyesuaian karena memilihnya dari beberapa perlakuan. Diasumsikan setiap tanaman mendapat perlakuan secara independen. Tanaman dalam satu petak dengan perlakuan bersama bukan ulangan independen. Hasil ini tidak menetapkan pemenang atas semua perlakuan.",

  // Page frame
  "app.skip": "Langsung ke isi",

  // Navigation
  "nav.menu": "Menu",
  "nav.language": "Bahasa",
  "nav.results": "Hasil",
  "nav.crops": "Jenis tanaman",
  "nav.score": "Penilaian",
  "nav.account": "Akun dan bahasa",
  "nav.team": "Akses staf",
  "nav.trail": "Posisi Anda",
  "nav.signOut": "Keluar",

  // Words and buttons used on several screens
  "common.cancel": "Batal",
  "common.na": "T/B",
  "common.version": "Versi {version}",
  "common.retry": "Coba lagi.",
  "common.reload": "{message} Muat ulang halaman untuk melihat data terbaru.",
  "common.dismiss": "Tutup",
  "common.save": "Simpan perubahan",
  "common.open": "Buka",
  "common.missing": "Halaman ini sudah tidak ada.",
  "common.home": "Ke awal",
  "common.optionalHint": "Opsional.",
  "common.loading": "Memuat…",

  // Form checks, worded in the app language rather than the browser language
  "validation.required": "Kolom ini wajib diisi.",
  "validation.choose": "Pilih salah satu.",
  "validation.range": "Isi angka {min} sampai {max}.",
  "validation.min": "Isi angka {min} atau lebih.",
  "validation.max": "Isi angka {max} atau kurang.",
  "validation.whole": "Isi bilangan bulat.",
  "validation.number": "Isi angka.",
  "validation.email": "Isi alamat email yang benar.",
  "validation.date": "Isi tanggal yang benar.",
  "validation.tooLong": "Maksimal {max} karakter.",
  "validation.invalid": "Periksa isian ini.",

  // Growth stages. Stored in English, translated only for display.
  "stage.Baseline": "Awal",
  "stage.Vegetative": "Vegetatif",
  "stage.Flowering": "Berbunga",
  "stage.Harvest": "Panen",
  "stage.Final review": "Tinjauan akhir",

  // The three measures every crop is scored on
  "measure.Production": "Produksi",
  "measure.Trunk": "Batang",
  "measure.Leaf": "Daun",

  // Scoring guides: what 0, 50 and 100 look like
  "guide.legacyTitle": "Panduan lama (0–10)",
  "guide.legacyHint": "Kalikan skor lama dengan 10 sebelum memasukkannya di sini.",
  "guide.method": "Cara mengukur",
  "guide.0": "Buruk",
  "guide.50": "Sesuai harapan",
  "guide.100": "Sangat baik",
  "guide.legacyEdit":
    "Panduan lama 0–10 disimpan di bawah. Periksa kata-katanya dan isi ketiga keterangan sebelum menyimpan.",

  // Experiment status
  "status.active": "Berjalan",
  "status.planned": "Direncanakan",
  "status.ended": "Selesai",

  // Crops screen
  "crops.title": "Jenis tanaman",
  "crops.note":
    "Setiap jenis tanaman punya cara penilaiannya sendiri. Percobaannya ada di halaman tanaman itu.",
  "crops.add": "Tambah jenis tanaman",
  "crops.firstTitle": "Tambahkan jenis tanaman pertama",
  "crops.pickNote": "Mulai dari tanaman Bintan lalu sesuaikan, atau buat sendiri dari awal.",
  "crops.alreadyAdded": "Sudah ditambahkan",
  "crops.custom": "Tanaman lain",
  "crops.customHint": "Beri nama dan atur bobotnya sendiri",
  "crops.experimentCount": "{count} percobaan",
  "crops.activeCount": "{count} berjalan",
  "crops.setUp": "Atur {name}",
  "crops.setUpNote": "Periksa bobot dan apa yang dicek staf. Semua bisa diubah nanti.",
  "crops.editTitle": "Ubah {name}",
  "crops.basics": "Jenis tanaman",
  "crops.name": "Nama jenis tanaman",
  "crops.weights": "Bobot",
  "crops.total": "Total {total}",
  "crops.weightsHint":
    "Atur setiap bobot secara terpisah. Total bobot harus 100% sebelum disimpan.",
  "crops.weightOf": "Bobot {name}",
  "crops.guides": "Yang dicek staf",
  "crops.changedParts": "Diubah orang lain: {parts}.",
  "crops.guidesHint":
    "Jelaskan cara memeriksa tiap ukuran dan seperti apa nilai 0, 50 dan 100. Staf melihat ini saat menilai.",
  "crops.measureNote": "Catatan singkat",
  "crops.noteHint": 'Opsional. Muncul di bawah nama ukuran, misalnya "Berat tandan layak jual".',
  "crops.tolerance": "Beda nyata",
  "crops.toleranceHint":
    "Perlakuan yang selisihnya sekian poin atau kurang dianggap sama, baik keseluruhan maupun per ukuran.",
  "crops.toleranceValue": "{tolerance} poin",
  "crops.points": "poin",
  "crops.saveNew": "Menyimpan jenis tanaman. Setelah itu Anda bisa memulai percobaan pertamanya.",
  "crops.saveSame":
    "Belum ada percobaan yang memakai versi {version}, jadi versi ini langsung diperbarui.",
  "crops.saveNewVersion":
    "{count} percobaan memakai versi {version} dan tetap memakainya. Percobaan baru memakai versi {next}.",
  "crops.saveChanges": "Simpan penilaian",
  "crops.create": "Simpan jenis tanaman",
  "crops.created": "Jenis tanaman disimpan. Mulai percobaan pertamanya kapan saja.",
  "crops.savedSame": "Penilaian diperbarui.",
  "crops.savedVersion":
    "Disimpan sebagai versi penilaian baru. Percobaan yang berjalan tetap memakai versinya.",
  "crops.edit": "Ubah penilaian",
  "crops.experiments": "Percobaan",
  "crops.seeResults": "Lihat hasil",
  "crops.noExperiments":
    "Belum ada percobaan. Satu percobaan berarti satu perlakuan pada sekelompok tanaman bertanda.",
  "crops.firstExperiment": "Mulai percobaan pertama",
  "crops.plantsStages": "{plants} tanaman, {stages} tahap dinilai",
  "crops.scoring": "Penilaian",
  "crops.showGuides": "Tampilkan yang dicek staf",
  "crops.versions": "{count} versi. Versi lama: {list}.",
  "crops.deleteTitle": "Hapus jenis tanaman",
  "crops.deleteHint": "Menghapus jenis tanaman dan penilaiannya. Belum ada percobaan.",
  "crops.deleteBlocked": "Tanaman ini punya {count} percobaan. Hapus percobaannya dulu.",
  "crops.delete": "Hapus jenis tanaman",
  "crops.deleteConfirm": "Hapus {name}?",
  "crops.deleteBody": "Jenis tanaman dan semua versi penilaiannya dihapus. Tidak bisa dibatalkan.",
  "crops.deleted": "{name} dihapus.",

  // Crop templates
  "templates.source": "Sumber:",
  "templates.sourceLink": "Data produksi Bintan (BPS)",

  // Experiments screen
  "experiments.groupExample": "Contoh: Petak utara, musim hujan 2026",
  "experiments.groupHint":
    "Gunakan kelompok yang sama untuk perlakuan dari uji coba, lokasi, dan musim yang sama. Kosongkan untuk mencatat percobaan tersendiri.",
  "experiments.group": "Kelompok perbandingan",
  "experiments.new": "Percobaan baru",
  "experiments.name": "Nama percobaan",
  "experiments.treatment": "Perlakuan",
  "experiments.site": "Lokasi",
  "experiments.start": "Tanggal mulai",
  "experiments.months": "{count} bulan",
  "experiments.end": "Tanggal selesai",
  "experiments.create": "Buat percobaan dengan {count} tanaman",
  "experiments.newNote":
    "Satu perlakuan pada sekelompok tanaman bertanda. Buat percobaan lain untuk setiap perlakuan yang dibandingkan.",
  "experiments.needCrop": "Tambahkan jenis tanaman dulu",
  "experiments.needCropHint": "Percobaan dinilai dengan bobot dan panduan dari jenis tanamannya.",
  "experiments.what": "Yang diuji",
  "experiments.crop": "Jenis tanaman",
  "experiments.cropHint": "Memakai penilaian versi {version}.",
  "experiments.namePlaceholder": "mis. Pisang blok A, kompos",
  "experiments.treatmentHint":
    'Apa yang diberikan ke tanaman ini, mis. "Kompos 5 kg" atau "Kontrol".',
  "experiments.when": "Waktu",
  "experiments.length": "Lama",
  "experiments.customEnd": "Pilih tanggal selesai",
  "experiments.endsOn": "Selesai {date}",
  "experiments.plants": "Tanaman",
  "experiments.plantsHint": "Pakai ID yang tertulis di label tanaman.",
  "experiments.created": "{name} dibuat. Nilai satu tahap saat staf di lapangan.",
  "experiments.edit": "Ubah detail",
  "experiments.editTitle": "Ubah percobaan",
  "experiments.datesNote": "Setiap skor harus berada di antara tanggal mulai dan selesai.",
  "experiments.updated": "Percobaan diperbarui.",
  "experiments.conflict": "{field}: disimpan orang lain sebagai {saved}; milik Anda {pending}.",
  "experiments.results": "Hasil",
  "experiments.status": "Status",
  "experiments.dates": "Tanggal",
  "experiments.scoring": "Penilaian",
  "experiments.stages": "Tahap pertumbuhan",
  "experiments.stageDone": "{done} dari {total} dinilai",
  "experiments.startStage": "Mulai menilai",
  "experiments.continueStage": "Lanjutkan",
  "experiments.reviewStage": "Lihat",
  "experiments.plantsTitle": "Tanaman ({count})",
  "experiments.deleteTitle": "Hapus percobaan",
  "experiments.deleteHint":
    "Menghapus percobaan, tanamannya, dan semua skor yang dicatat untuknya.",
  "experiments.delete": "Hapus percobaan",
  "experiments.deleteConfirm": "Hapus {name}?",
  "experiments.deleteBody":
    "Ini menghapus {plants} tanaman dan {scores} skor. Tidak bisa dibatalkan.",
  "experiments.deleted": "{name} dihapus.",

  // Plants in an experiment
  "plants.range": "Rentang nomor",
  "plants.list": "Daftar",
  "plants.prefix": "Awalan label",
  "plants.from": "Dari",
  "plants.to": "Sampai",
  "plants.listLabel": "ID tanaman",
  "plants.listHint": "Satu per baris, atau dipisah koma.",
  "plants.preview": "{count} tanaman: {first} … {last}",
  "plants.none": "Belum ada ID tanaman.",
  "plants.clash": "{label} sudah ada di percobaan ini.",
  "plants.add": "Tambah tanaman",
  "plants.addTitle": "Tambah tanaman",
  "plants.room": "{count} tanaman terdaftar. Masih bisa {room} lagi.",
  "plants.addCount": "Tambah {count} tanaman",
  "plants.added": "{count} tanaman ditambahkan.",
  "plants.tapHint":
    "Ketuk tanaman untuk mengganti nama atau menghapusnya. Label hijau sudah punya skor.",
  "plants.manage": "Kelola {label}",
  "plants.sheetTitle": "Tanaman {label}",
  "plants.label": "ID tanaman",
  "plants.rename": "Ganti nama",
  "plants.renamed": "Nama tanaman diganti menjadi {label}.",
  "plants.scores": "Skor",
  "plants.noScores": "Belum dinilai.",
  "plants.delete": "Hapus tanaman",
  "plants.deleteConfirm": "Hapus {label}?",
  "plants.deleteWithScores": "{count} skornya ikut terhapus. Tidak bisa dibatalkan.",
  "plants.deleteEmpty": "Belum ada skor. Tidak bisa dibatalkan.",
  "plants.deleted": "{label} dihapus.",
  "plants.renameTitle": "Ganti nama tanaman {label}",
  "plants.renameHint": "Nilainya tetap tersimpan pada tanaman ini.",

  // Score screen
  "score.title": "Penilaian",
  "score.chooseExperiment": "Percobaan mana yang dinilai?",
  "score.chooseStage": "Tahap pertumbuhan yang mana?",
  "score.lastStage": "{stage}: {done}/{total}",
  "score.suggested": "Tahap tim saat ini",
  "score.opensOn": "Penilaian dibuka pada {date}, tanggal mulai percobaan.",
  "score.endedDate": "Percobaan ini sudah selesai. Isi tanggal Anda mengamati tanaman.",
  "score.carriedDate":
    "Sama dengan tanaman sebelumnya. Ubah jika tanaman ini diamati di hari lain.",
  "score.move": "Pindahkan ke tahap lain",
  "score.moveTitle": "Pindahkan skor ini",
  "score.moveBody": "Tanggal, skor, dan catatan tetap sama. Hanya tahap pertumbuhan yang berubah.",
  "score.moveTo": "Tahap pertumbuhan",
  "score.moved": "{label} dipindahkan ke {stage}.",
  "score.done": "sudah dinilai",
  "score.recorded": "Dinilai {date}",
  "score.edit": "Perbaiki skor",
  "score.delete": "Hapus skor",
  "score.deleteConfirm": "Hapus skor ini?",
  "score.deleteBody": "Tanaman ini bisa dinilai lagi untuk tahap ini. Tidak bisa dibatalkan.",
  "score.deleted": "Skor dihapus.",
  "score.saved": "{label} disimpan.",
  "score.updated": "Skor {label} diperbaiki.",
  "score.saveEdit": "Simpan perbaikan",
  "score.saveNext": "Simpan, lalu {label}",
  "score.allDone": "Semua tanaman sudah dinilai untuk tahap {stage}.",
  "score.noExperiments": "Belum ada yang bisa dinilai",
  "score.noExperimentsAdmin": "Tambahkan jenis tanaman dan mulai percobaan dulu.",
  "score.noExperimentsStaff": "Minta manajer kebun menyiapkan percobaan.",
  "score.setUp": "Siapkan jenis tanaman",
  "score.noPlants": "Percobaan ini belum punya tanaman.",
  "score.addPlants": "Tambah tanaman",

  // Score screen: plant list and entry form
  "entry.limit": "Batas {max} tanaman",
  "entry.plants": "Tanaman",
  "entry.findId": "Cari ID tanaman",
  "entry.noMatch": "Tidak ada tanaman yang cocok",
  "entry.date": "Tanggal penilaian",
  "entry.ruleVersion": "Versi {version}",
  "entry.progressAdmin": "{done} dari {total} dinilai",
  "entry.progressStaff": "{done} dari {total} dinilai oleh Anda",
  "entry.stageProgress": "Kemajuan tahap",
  "entry.nextPlant": "Tanaman berikutnya · {label}",
  "entry.hideGuides": "Sembunyikan panduan",
  "entry.showGuides": "Panduan penilaian",
  "entry.notApplicable": "{name} tidak berlaku",
  "entry.hint": "Isi bilangan bulat 0 sampai 100. T/B berarti ukuran ini tidak dihitung.",
  "entry.notes": "Catatan lapangan",
  "entry.notesPlaceholder": "Catatan (opsional)",
  "entry.clear": "Hapus isian",
  "entry.save": "Simpan penilaian",

  // Score screen: plant picker
  "drawer.summary": "{treatment} · {stage} · {assessed} dari {total} dinilai",
  "drawer.find": "Cari tanaman",
  "drawer.none": "Tidak ada ID tanaman yang cocok.",
  "drawer.score": "Nilai {label}",
  "drawer.date": "Tanggal",

  // Results screen
  "results.title": "Hasil",
  "results.note": "{crop}, {stage}. Perlakuan diurutkan menurut rata-rata skor dari 100.",
  "results.noCrops": "Belum ada jenis tanaman",
  "results.noCropsHint":
    "Tambahkan jenis tanaman, mulai percobaan dan nilai satu tahap. Hasilnya muncul di sini.",
  "results.noExperiments": "Belum ada percobaan untuk {crop}",
  "results.noExperimentsHint":
    "Mulai percobaan untuk tanaman ini. Tambahkan percobaan kedua dengan perlakuan lain untuk membandingkan.",
  "results.crop": "Jenis tanaman",
  "results.stage": "Tahap pertumbuhan",
  "results.version": "Versi penilaian",
  "results.method": "Cara skor dihitung",
  "results.scoreNext": "Nilai tanaman yang tersisa",
  "results.scoreStage": "Buka penilaian",
  "results.weighted": "Keseluruhan",
  "results.noScores": "Belum ada skor",
  "results.oneScored": "Baru satu perlakuan dinilai",
  "results.within": "Tidak ada beda nyata",
  "results.above": "Ada yang jelas unggul",
  "results.allNa": "Semua nilai untuk ukuran ini T/B.",
  "results.first": "Nilai tanaman pertama pada tahap ini untuk melihat hasil.",
  "results.second": "Nilai perlakuan kedua untuk membandingkan.",
  "results.tied": "{a} dan {b} sama.",
  "results.apart": "{a} unggul {gap} poin dari {b}.",
  "results.tolerance": "Selisih {tolerance} poin atau kurang dianggap tidak berbeda nyata.",
  "results.coverage": "Tanaman dinilai",
  "results.assessed": "{done} dari {total} tanaman dinilai",
  "results.compare": "Perlakuan",
  "results.rankBy": "Urutkan menurut",
  "results.colRank": "#",
  "results.colExperiment": "Percobaan",
  "results.colMean": "Rata-rata / 100",
  "results.colScored": "Dinilai",
  "results.colSd": "SD",
  "results.colCi": "SK 95%",
  "results.colAction": "Tindakan",
  "results.meanOf": "{name}: rata-rata {mean}",
  "results.naCount": "{count} T/B",
  "results.scoreRow": "Nilai",
  "results.plants": "Tanaman",
  "results.plantsOf": "Skor tanaman di {name}",

  // Results screen: how scores work
  "method.title": "Cara skor dihitung",
  "method.scale":
    "Setiap ukuran dinilai 0 sampai 100. T/B mengeluarkan ukuran itu dan membagi bobotnya ke ukuran lain. Nol tetap dihitung.",
  "method.tolerance":
    "Selisih {tolerance} poin atau kurang antara dua perlakuan teratas dianggap tidak berbeda nyata. Ini berlaku untuk nilai keseluruhan dan untuk tiap ukuran.",
  "method.stats":
    "SD menunjukkan seberapa beragam tanaman. Selang 95% memperkirakan rata-rata, dengan anggapan tiap tanaman independen.",

  // Team screen
  "team.title": "Akses staf",
  "team.register": "Daftarkan staf lapangan",
  "team.email": "Email untuk masuk",
  "team.siteNote": "Mereka masuk dengan akun Google untuk email ini.",
  "team.submit": "Daftarkan staf",
  "team.accounts": "Akun terdaftar",
  "team.admin": "Administrator",
  "team.staff": "Staf lapangan",
  "team.note":
    "Staf bisa menilai tanaman. Hanya administrator yang menyiapkan jenis tanaman dan percobaan.",
  "team.added": "{email} sekarang bisa masuk.",
  "team.you": "Anda",
  "team.remove": "Hapus",
  "team.removeConfirm": "Hapus {email}?",
  "team.removeBody": "Akun ini tidak bisa masuk lagi. Skornya tetap tersimpan.",
  "team.removed": "{email} dihapus.",
  "team.fixed": "Selalu administrator",
  "team.requests": "Meminta akses",
  "team.requestsNote":
    "Orang-orang ini masuk dengan Google dan meminta bergabung. Setujui agar mereka bisa menilai sebagai staf lapangan.",
  "team.requestedOn": "Meminta {date}",
  "team.approve": "Setujui",
  "team.decline": "Tolak",
  "team.declined": "Permintaan dari {email} ditolak.",
  "team.waiting": "Permintaan akses menunggu: {count}.",
  "team.review": "Tinjau",

  // Team screen: copies of the data
  "backup.changed":
    "Catatan berubah saat ekspor. Coba lagi untuk mendapatkan cadangan yang konsisten.",
  "backup.jsonStarted":
    "Pengunduhan cadangan lengkap dimulai. Simpan berkas JSON di tempat yang aman.",
  "backup.csvStarted": "Pengunduhan lembar skor dimulai.",
  "backup.title": "Salinan data",
  "backup.note":
    "Unduh cadangan JSON lengkap untuk pemulihan. Lembar skor dapat diunduh secara terpisah untuk analisis.",
  "backup.none": "Belum ada ekspor cadangan lengkap yang tercatat.",
  "backup.last": "Ekspor cadangan lengkap terakhir pada {date} oleh {email}.",
  "backup.csv": "Unduh skor (spreadsheet)",
  "backup.json": "Unduh cadangan lengkap",
  "backup.keep":
    "Simpan setidaknya beberapa salinan terbaru. Data yang dihapus tidak bisa dipulihkan dari aplikasi setelah satu minggu.",
  "backup.saved": "Ekspor cadangan lengkap dicatat.",
  "backup.never": "Ekspor cadangan lengkap. Belum ada ekspor cadangan lengkap yang tercatat.",
  "backup.old": "Cadangan lengkap terakhir diekspor {days} hari lalu.",
  "backup.go": "Unduh cadangan lengkap",

  // Spreadsheet and backup downloads
  "export.crop": "Jenis tanaman",
  "export.version": "Versi penilaian",
  "export.experiment": "Percobaan",
  "export.treatment": "Perlakuan",
  "export.site": "Lokasi",
  "export.start": "Mulai",
  "export.end": "Selesai",
  "export.plant": "Tanaman",
  "export.stage": "Tahap pertumbuhan",
  "export.observed": "Tanggal pengamatan",
  "export.weighted": "Skor berbobot",
  "export.notes": "Catatan",
  "export.author": "Dinilai oleh",
  "export.recorded": "Disimpan pada",
  "export.measureNote": "Catatan {measure}",

  // Delete confirmations
  "delete.typeName": "Ketik {name} untuk memastikan",
  "delete.confirm": "Hapus",

  // Sign-in page
  "signin.title": "Masuk",
  "signin.description":
    "Catat percobaan kebun, nilai tanaman, dan bandingkan hasil dengan panduan penilaian tanaman.",
  "signin.note": "Gunakan akun Google untuk email yang didaftarkan administrator Anda.",
  "signin.google": "Masuk dengan Google",
  "signin.failed": "Proses masuk tidak selesai. Coba lagi.",
  "signin.notRegistered": "Akun ini belum terdaftar",
  "signin.other": "Gunakan akun Google lain",
  "signin.help": "Belum punya akses? Masuk dengan Google, lalu minta akses.",
  "signin.problem": "Aplikasi tidak bisa dibuka",
  "signin.retry": "Coba lagi",
  "signin.again": "Masuk lagi",
  "signin.signedInAs": "Masuk sebagai {email}.",
  "signin.request": "Minta akses",
  "signin.requestNote": "Pemilik kebun melihat permintaan Anda di Akses staf.",
  "signin.requested":
    "Permintaan terkirim. Anda bisa membuka aplikasi setelah pemilik kebun menyetujuinya.",
  "signin.check": "Periksa lagi",
  "signin.offline": "Tidak ada koneksi. Coba lagi saat ada sinyal.",

  // About, privacy and terms pages
  "public.information": "Informasi aplikasi",
  "public.about": "Tentang",
  "public.privacy": "Kebijakan privasi",
  "public.terms": "Ketentuan penggunaan",

  // Field names, used inside the error messages below
  "field.comparisonGroup": "Kelompok perbandingan",
  "field.name": "Nama",
  "field.plantType": "Jenis tanaman",
  "field.experimentName": "Nama percobaan",
  "field.treatment": "Perlakuan",
  "field.site": "Lokasi",
  "field.plantId": "ID tanaman",
  "field.experiment": "Percobaan",
  "field.notes": "Catatan lapangan",
  "field.email": "Email",
  "field.guide": "Setiap isian panduan penilaian",

  // Messages for server error codes (worker/*.js: problem(code, ...))
  "errors.full_backup_required": "Ekspor cadangan JSON lengkap untuk mengatur ulang pengingat.",
  "errors.assessment_changed": "Penilaian ini berubah. Periksa skor terbaru sebelum mengirim lagi.",
  "errors.assessment_stage_changed":
    "Skor ini sekarang ada di tahap {stage}. Buka tahap tersebut untuk memeriksa skor sebelum mengubahnya.",
  "errors.assessment_reload": "Muat ulang situs sebelum mengubah skor yang sudah tersimpan.",
  "errors.text_length": "{field} wajib diisi, maksimal {max} karakter.",
  "errors.text_length_optional": "{field} maksimal {max} karakter.",
  "errors.sign_in": "Masuk untuk membuka DBamboo Kamp Experiment.",
  "errors.not_registered": "Minta administrator ruang kerja mendaftarkan email Anda.",
  "errors.weights_total":
    "Total bobot harus 100%, dengan paling banyak dua angka di belakang koma.",
  "errors.rubric_count": "Tambahkan panduan untuk setiap ukuran.",
  "errors.guide_incomplete": "Lengkapi cara mengukur dan ketiga keterangan untuk setiap ukuran.",
  "errors.measure_names": "Isi yang diperiksa maksimal {max} karakter untuk setiap ukuran.",
  "errors.tolerance_range": "Batas toleransi harus antara 0 dan 100 poin.",
  "errors.type_invalid": "Pilih jenis tanaman yang valid.",
  "errors.type_name": "Isi nama jenis tanaman.",
  "errors.dates_invalid": "Isi tanggal mulai dan selesai yang valid.",
  "errors.dates_order": "Tanggal selesai harus setelah tanggal mulai.",
  "errors.plant_count": "Isi 1–{max} ID tanaman, maksimal 40 karakter per ID.",
  "errors.plant_unique": "ID tanaman dalam satu percobaan tidak boleh sama.",
  "errors.experiment_fields": "Isi nama percobaan dan perlakuan.",
  "errors.rule_invalid": "Pilih aturan penilaian.",
  "errors.experiment_invalid": "Pilih percobaan yang terdaftar.",
  "errors.plant_exists": "ID tanaman ini sudah terdaftar di percobaan.",
  "errors.plant_limit": "ID tanaman sudah ada atau percobaan sudah mencapai {max} tanaman.",
  "errors.plant_invalid": "Pilih tanaman.",
  "errors.stage_invalid": "Pilih tahap pertumbuhan.",
  "errors.date_window": "Tanggal penilaian harus berada dalam masa percobaan.",
  "errors.date_future": "Tanggal penilaian tidak boleh setelah hari ini.",
  "errors.scale_reload":
    "Muat ulang DBamboo Kamp Experiment sebelum menilai dengan skala 100 yang baru.",
  "errors.score_range": "Isi bilangan bulat 0 sampai 100 atau pilih T/B untuk setiap ukuran.",
  "errors.score_required": "Isi skor untuk minimal satu ukuran yang bobotnya lebih dari nol.",
  "errors.not_found": "Halaman tidak tersedia.",
  "errors.origin": "Permintaan ini harus berasal dari DBamboo Kamp Experiment.",
  "errors.bad_request": "Permintaan tidak valid.",
  "errors.admin_only": "Perlu akses administrator.",
  "errors.email_invalid": "Isi alamat email yang valid.",
  "errors.assessment_exists": "Tanaman ini sudah dinilai pada tahap pertumbuhan tersebut.",
  "errors.stage_taken":
    "Tanaman ini sudah punya skor pada tahap itu. Perbaiki atau hapus skor tersebut dulu; keduanya tetap tersimpan.",
  "errors.type_exists": "Jenis tanaman itu sudah ada. Tambahkan versi aturan dari pengaturannya.",
  "errors.server": "Permintaan tidak dapat diselesaikan. Coba lagi.",
  "errors.rate_limited": "Terlalu banyak permintaan. Tunggu satu menit lalu coba lagi.",
  "errors.end_before_assessment": "Tanggal selesai tidak boleh sebelum skor terakhir pada {date}.",
  "errors.start_after_assessment": "Tanggal mulai tidak boleh setelah skor pertama pada {date}.",
  "errors.experiment_changed":
    "Orang lain menyimpan perubahan pada percobaan ini saat Anda mengedit. Periksa nilainya lalu simpan lagi.",
  "errors.crop_changed":
    "Orang lain mengubah penilaian tanaman ini saat Anda mengedit. Periksa pengaturan Anda, lalu simpan lagi untuk memakainya.",
  "errors.scores_changed":
    "Ada skor baru sejak ini dibuka: sekarang ada {count}. Tutup ini dan periksa dulu sebelum menghapus.",
  "errors.plant_exists_named": "{label} sudah ada di percobaan ini.",
  "errors.plant_total": "Satu percobaan maksimal {max} tanaman. Masih bisa {room} lagi.",
  "errors.crop_in_use": "Hapus dulu percobaan untuk jenis tanaman ini.",
  "errors.assessment_invalid": "Skor itu tidak bisa diubah dari akun ini.",
  "errors.member_self": "Anda tidak bisa menghapus akses Anda sendiri.",
  "errors.signed_out":
    "Sesi masuk Anda telah berakhir, jadi ini belum tersimpan. Salin yang sudah Anda ketik, lalu masuk lagi.",
  "errors.member_fixed":
    "Administrator ini ditetapkan di pengaturan hosting dan tidak bisa dihapus di sini.",
  "errors.requests_full": "Terlalu banyak orang menunggu akses. Hubungi pemilik kebun langsung.",
  "errors.request_missing": "Permintaan ini sudah tidak menunggu.",
  "errors.offline": "Tidak ada koneksi. Isian Anda masih ada. Coba lagi saat ada sinyal.",
};
