// WSD Speed Dial - Copyright (C) 2026 muttixp
//
// Bu program ozgur yazilimdir: Free Software Foundation tarafindan
// yayimlanan GNU Genel Kamu Lisansi'nin 3. surumu ya da (tercihinize
// bagli olarak) daha sonraki bir surumu kosullariyla yeniden
// dagitabilir ve/veya degistirebilirsiniz.
//
// Bu program faydali olacagi umuduyla dagitilmaktadir; ancak HICBIR
// GARANTI VERILMEZ. Ayrintilar icin GNU Genel Kamu Lisansi'na bakin.
// Lisans metni: LICENSE dosyasi - https://www.gnu.org/licenses/

// WSD Speed Dial - etkilesim katmani
// Grup ekleme, kart ekleme/duzenleme/silme, gorsel yenileme, sag tik menuleri.

import { grupEkle, grupSil, kartEkle, kartGuncelle, kartSil, kartGuncelleBaslik,
         urlNormalle } from './yerimi.js';
import { c } from './dil.js';
import { ayarlariAl } from './ayar.js';
import { aktifGrup, aktifSekme, arayuzuKur, grubuAc, kartGorseliniTazele } from './cizim.js';
import { klasorleriKur, klasorIsaretiniTemizle, yeniKlasor, klasoruTasi, klasoruDuzenle, klasorEylemiDisaridan,
    anaSayfayaTasi, anaSayfaGorunur } from './klasor.js';
import { gruplariAl, gorunurGruplariAl, kokKlasoruAl, tumKlasorleriAl } from './yerimi.js';
import { RENKLER, renkleriAl, renkYaz } from './renk.js';
import { karuseliKur, karuseliYukle, adayEkle, zeminAyarla, secimDurumu, yerlesimDegistir, kendiResmeGoreYerlesim, seciliKaynak } from './karusel.js';
import { gorselFiltreKur, filtrePaneliniKapat, bekleyenFiltreyiUygula } from './gorselfiltre.js';
import { adaylariYaz } from './gorsel.js';
import { onayPenceresiniKur, onaySor, metinSor, listeSor } from './onay.js';
import { bildir, pencereAc, pencereKapat, sayfaKaydirmasiniTazele,
         pencereIzleyiciyiKur, kacisliMetin, acikPencereyiKapat,
         tazelemeyiBastir, menuTazele } from './arayuz.js';
import { notAl, notYaz } from './not.js';
import { sayacArtir, sayacAl, sayacSifirla, tarihMetni } from './sayac.js';
import { copeAt } from './cop.js';
import { copPenceresiniKur, copPenceresiniAc,
         kartiYedekle, kartiGeriAl, grubuYedekle, grubuGeriAl } from './copekrani.js';

import { grupPenceresiniKur, grupPenceresiniAc, ikonYaz, gorunumYaz } from './gruppencere.js';
import { yonetPenceresiniKur, yonetPenceresiniAc } from './gruplariyonet.js';

let menuKartId = null;
let menuKartUrl = null;
let menuGrupId = null;
let duzenlenenKartId = null;      // null ise "ekle", doluysa "duzenle"
let duzenlenenUrl = null;         // renk kaydinda kullaniliyor
let secilenRenk = null;
let kpEtiketler = [];              // pencerede secili adli etiket id'leri (1.5.1)

const el = id => document.getElementById(id);

export function etkilesimiKur() {
    yanAraclariKur();
    seritDugmeleriniKur();
    karsilamaKur();
    onayPenceresiniKur();
    grupPenceresiniKur();
    yonetPenceresiniKur();
    copPenceresiniKur();
    import('./kopyalar.js').then(m => m.kopyaEkraniniKur()).catch(() => {});
    siralaPenceresiniKur();
    pencereIzleyiciyiKur();
    kartPenceresiniKur();
    menuleriKur();
    klasorleriKur({
        grubuAc, aktifGrup, menuyuAc, menuleriKapat, bildir, onaySor, metinSor,
        klasorHedefiSec, grubunGorselleriniYenile, grubuYedekle, grubuGeriAl, notPenceresiniAc,
        copeAt, tazelemeyiBastir,
        seritTazele: async () => { await arayuzuKur(); menuTazele(); }
    });
    import('./klasorpencere.js')
        .then(m => m.klasorPenceresiKur({ grubuAc, klasorEylemi: klasorEylemiDisaridan }))
        .catch(e => console.log('[WSD] klasor penceresi:', e));


    // "+" karti ve arac seridi - kap uzerinden dinliyoruz cunku kartlar
    // her grup degisiminde yeniden ciziliyor; kart basina dinleyici baglamak
    // hem israf hem sizinti kaynagi olurdu.
    // ORTA TIK: tarayici chrome:// adreslerini bagalanti olarak acmiyor,
    // orta tikta da sessizce hicbir sey olmuyor. Ozel semalarda olayi
    // devralip arka planda sekme aciyoruz. Normal adreslerde tarayicinin
    // kendi davranisina KARISMIYORUZ.
    // Yan seritten hizli erisim. Hepsi ACIP KAPATIYOR: ayni dugmeye
    // tekrar basinca ekran kapanip kadrana donuluyor.
    const ekranAcik = sinif => document.body.classList.contains(sinif);

    el('copBtn')?.addEventListener('click', async () => {
        if (ekranAcik('copAcik')) {
            const { copuKapat } = await import('./copekrani.js');
            return copuKapat();
        }
        await copPenceresiniAc();
    });

    el('kopyaBtn')?.addEventListener('click', async () => {
        const m = await import('./kopyalar.js');
        if (ekranAcik('kopyaAcik')) return m.kopyaEkraniniKapat();
        await m.kopyaEkraniniAc();
    });

    el('kirikBtn')?.addEventListener('click', async () => {
        const m = await import('./kirik.js');
        if (ekranAcik('kirikAcik')) {
            m.kirikEkraniniKapat();
            return grubuAc(aktifGrup());
        }
        await m.kirikEkraniniAc();
    });

    el('grupYonetBtn')?.addEventListener('click', () => gruplariYonetDis());

    el('kopyaTekille')?.addEventListener('click', async () => {
        const m = await import('./kopyalar.js');
        const sayi = el('kartKabi').querySelectorAll('.kart[data-anahtar]').length;
        if (!sayi) return;

        if (!await onaySor({
            baslik: c('tekleDusur'),
            metin: c('tekleDusurOnay'),
            evet: c('sil'), tehlikeli: true
        })) return;

        const btn = el('kopyaTekille');
        const sayac = el('kopyaSayi');
        btn.disabled = true;
        try {
            const s = await m.kopyalariTekilleStir(d => {
                sayac.textContent = `${d.yapilan} / ${d.toplam}`;
            });
            await m.kopyaEkraniniAc();
            bildir(c('nKartCopeTasindi', s.silinen));
        } catch (e) {
            console.log('[WSD] tekillestirme hatasi:', e);
            bildir(c('silinemedi'));
        } finally {
            btn.disabled = false;
        }
    });

    // Kiriklar ve ulasilamayanlar AYRI dugmelerle siliniyor (1.5.2)
    const kirikTopluSil = (dugmeId, tur) => el(dugmeId)?.addEventListener('click', async () => {
        const secici = tur === 'supheli' ? '.kart[data-anahtar].supheliKart' : '.kart[data-anahtar]:not(.supheliKart)';
        const sayi = el('kartKabi').querySelectorAll(secici).length;
        if (!sayi) return bildir(c('silinecekKirikYok'));

        if (!await onaySor({
            baslik: c(tur === 'supheli' ? 'ulasilamayanlariSil' : 'kiriklariSil'),
            metin: c(tur === 'supheli' ? 'nUlasilamayanCopeTasinacak' : 'nKirikKartCopeTasinacak', sayi),
            evet: c('sil'), tehlikeli: true
        })) return;

        const btn = el(dugmeId);
        const sayac = el('kirikSayi');
        btn.disabled = true;
        try {
            const { kirikleriTumdenSil, kirikEkraniniYenile } = await import('./kirik.js');
            const s = await kirikleriTumdenSil(d => {
                sayac.textContent = `${d.yapilan} / ${d.toplam}`;
            }, tur);
            await kirikEkraniniYenile();
            bildir(c('nKartCopeTasindi', s.silinen));
        } catch (e) {
            console.log('[WSD] toplu silme hatasi:', e);
            bildir(c('silinemedi'));
        } finally {
            btn.disabled = false;
        }
    });
    kirikTopluSil('kirikHepsiniSil', 'kirik');
    kirikTopluSil('kirikSupheliSil', 'supheli');

    el('kirikTekrarTara')?.addEventListener('click', async () => {
        const btn = el('kirikTekrarTara');
        const sayi = el('kirikSayi');
        btn.disabled = true;
        try {
            const { kirikleriYenidenTara, kirikTara, kirikEkraniniYenile,
                    kirikEkraninaEkle } = await import('./kirik.js');
            const ilerle = d => {
                sayi.textContent = `${d.yapilan} / ${d.toplam}`;
                if (d.yeni) kirikEkraninaEkle(d.yeni);      // bulundukca ekle
            };

            const s = await kirikleriYenidenTara(ilerle);

            if (s.toplam === 0) {
                // Isaretli kart kalmamis (kullanici temizlemis olabilir):
                // yalnizca isaretlileri yoklamanin anlami yok, TUMUNU tara
                const tam = await kirikTara(ilerle);
                await kirikEkraniniYenile();
                bildir(tam.kirik.length
                    ? c('nKirik', tam.kirik.length)
                    : c('kirikBaglantiYok', tam.toplam));
            } else {
                await kirikEkraniniYenile();
                bildir(s.duzelen ? c('nKartDuzelmis', s.duzelen) : c('degisiklikYok'));
            }
        } catch (e) {
            console.log('[WSD] yeniden tarama hatasi:', e);
        } finally {
            btn.disabled = false;
        }
    });

    el('kirikEkranKapat')?.addEventListener('click', async () => {
        const { kirikEkraniniKapat } = await import('./kirik.js');
        kirikEkraniniKapat();
        const { grubuAc, aktifGrup } = await import('./cizim.js');
        await grubuAc(aktifGrup());
    });

    // Ana izgara ve KLASOR PENCERESI (1.7.0) ayni kart davranisi
    for (const kap of [el('kartKabi'), el('kfpKabi')]) {
        kap?.addEventListener('auxclick', e => {
            if (e.button !== 1) return;
            const kart = e.target.closest('.kart:not(.ekleKart)');
            if (!kart || e.target.closest('.kartArac')) return;
            if (!OZEL_SEMA.test(kart.href)) return;
            e.preventDefault();
            sayacArtir(kart.dataset.anahtar).catch(() => {});
            ozelSemaAc(kart.href, 'arkaplan');
        });

        // Orta tikin otomatik kaydirma imlecini ve varsayilan gezinmeyi engelle
        kap?.addEventListener('mousedown', e => {
            if (e.button !== 1) return;
            const kart = e.target.closest('.kart:not(.ekleKart)');
            if (kart && OZEL_SEMA.test(kart.href)) e.preventDefault();
        });

        kap?.addEventListener('click', async e => {
            // Basit modda Ana Sayfa'da "+" : site mi klasor mu (1.7.0)
            if (e.target.closest('.klasorIpucuEkle')) return yeniKlasor(await kokKlasoruAl());
            const ekleK = e.target.closest('.ekleKart');
            if (ekleK) {
                // Klasor penceresindeki "+": o klasore ekle (1.7.0)
                if (kap === el('kfpKabi')) {
                    const kp = await import('./klasorpencere.js');
                    const hedef = kp.acikKlasor();
                    kp.eklemeIcinGizle();
                    return kartPenceresiniAc(null, hedef);
                }
                if (kap === el('kartKabi') && await basitAnaSayfadaMi()) {
                    const r = ekleK.getBoundingClientRect();
                    return menuyuAc(el('ekleMenu'), e.clientX || r.left + r.width / 2, e.clientY || r.top + r.height / 2);
                }
                return kartPenceresiniAc(null);
            }

            // Ziyaret sayaci - arac dugmesine basildiysa saymiyoruz
            const acilanKart = e.target.closest('.kart:not(.ekleKart)');
            if (acilanKart && !e.target.closest('.kartArac')) {
                sayacArtir(acilanKart.dataset.anahtar).catch(() => {});

                // Ctrl/Cmd/orta tik zaten tarayicinin kendi davranisi -
                // ona KARISMIYORUZ, yoksa iki sekme aciliyor.
                const ozelTik = e.ctrlKey || e.metaKey || e.shiftKey || e.button === 1;
                const kip = document.body.dataset.kartAcilis || 'ayni';

                // chrome:// vb. adresler bagalanti olarak acilamiyor
                if (OZEL_SEMA.test(acilanKart.href)) {
                    e.preventDefault();
                    ozelSemaAc(acilanKart.href, ozelTik ? 'yeni' : kip);
                    return;
                }

                if (!ozelTik && kip !== 'ayni') {
                    e.preventDefault();
                    if (kip === 'arkaplan') {
                        // Arka planda acmak icin tarayici API'si gerekiyor:
                        // window.open odagi hedefe veriyor.
                        chrome.tabs.create({ url: acilanKart.href, active: false })
                            .catch(() => window.open(acilanKart.href, '_blank'));
                    } else {
                        window.open(acilanKart.href, '_blank');
                    }
                    return;
                }
            }

            const aracBtn = e.target.closest('.kartArac');
            if (!aracBtn) return;

            // Kart bir <a>: aracin tiklamasi sayfayi acmasin
            e.preventDefault();
            e.stopPropagation();

            const kart = aracBtn.closest('.kart');
            await kartAraciCalistir(aracBtn.dataset.arac, kart);
        });
    }
}

/* ---------- Yan arac seridi ---------- */

// Her seyi gizle kipi: kartlar, grup seridi ve arac dugmeleri gizlenip
// yalnizca duvar kagidi kaliyor. Goz butonu KENDI gorunur kaliyor,
// yoksa kullanici geri donemez.
let icerikGizli = false;

function karsilamaKur() {
    el('karsilamaEkle')?.addEventListener('click', () => kartPenceresiniAc(null));
    // Dogrudan dosya seciciyi ac.
    // Once ayar panelini acip Yedekleme bolumune goturuyordu; kullanici
    // "ice aktar" deyip ayar paneliyle karsilasinca bir adim daha
    // atmak zorunda kaliyordu.
    el('karsilamaAktar')?.addEventListener('click', () => {
        el('ayYedekSecici')?.click();
    });

    // Hizli Basla (1.6.1): bilinen siteler + logolari
    el('karsilamaHizli')?.addEventListener('click', async () => {
        const { hizliBasla } = await import('./basitmod.js');
        await hizliBasla();
    });

    // Yer imlerinden ice aktarma - bos kadranda en hizli baslangic
    el('karsilamaYerimi')?.addEventListener('click', async () => {
        const { ictarPenceresiniAc } = await import('./yerimiictar.js');
        await ictarPenceresiniAc('tarayici');
    });

    // ARAYUZ SECIMI (1.6.1, deneysel): Basit | Gelismis - secim hemen uygulanir
    const modKartlari = [...document.querySelectorAll('#karsilamaMod .karsilamaModKart')];
    const modGoster = basit => modKartlari.forEach(b => b.classList.toggle('secili', (b.dataset.deger === 'basit') === basit));
    import('./ayar.js').then(async m => modGoster((await m.ayarlariAl()).basitMod === true)).catch(() => {});
    for (const b of modKartlari) {
        b.addEventListener('click', async () => {
            const basit = b.dataset.deger === 'basit';
            modGoster(basit);
            const { moduDegistir } = await import('./basitmod.js');
            await moduDegistir(basit);
            document.dispatchEvent(new CustomEvent('wsd-ayar-tazele'));
        });
    }

    // CIKIS (1.5.3): karsilama yalnizca kart eklenince kayboluyordu;
    // bos kadranla baslamak isteyen kullanici "cikamadim" diyordu.
    // Gecilince bir daha gosterilmiyor, izgarada "+" karti kaliyor.
    el('karsilamaGec')?.addEventListener('click', async () => {
        try { await chrome.storage.local.set({ karsilamaGecildi: true }); } catch (e) { /* */ }
        el('karsilama').hidden = true;
        document.body.classList.remove('bosDurum');
    });
}


function seritDugmeleriniKur() {
    // Serit yeniden ciziliyor - dinleyici KAP uzerinde
    el('grupSeridi')?.addEventListener('click', e => {
        if (e.target.closest('.grupEkle')) grupEklePenceresi();
    });
}

function yanAraclariKur() {
    el('gozBtn')?.addEventListener('click', e => {
        e.stopPropagation();
        icerikGizli = !icerikGizli;
        document.body.classList.toggle('icerikGizli', icerikGizli);

        // Ikon durumu yansitsin: acik goz -> gizle, cizgili goz -> goster
        el('gozBtn').querySelector('.gozAcik').hidden = icerikGizli;
        el('gozBtn').querySelector('.gozKapali').hidden = !icerikGizli;
        el('gozBtn').title = icerikGizli ? c('iceriginiGoster') : c('herSeyiGizle');
    });

    // Gizli kipteyken Escape geri getirsin - buton kacirilirsa cikis yolu
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && icerikGizli) el('gozBtn').click();
    });
}

/**
 * Bir grubun TUM kartlarinin gorselini yeniden yakalatir.
 * Hem grup menusunden hem Gruplari Yonet penceresinden cagriliyor.
 */
export async function grubunGorselleriniYenile(grupId) {
    // Alt klasorler DAHIL
    const { grubunTumKartlari } = await import('./yerimi.js');
    const kartlar = await grubunTumKartlari(grupId);
    if (!kartlar.length) { bildir(c('buGrupBos')); return; }

    if (!await onaySor({
        baslik: c('gorselleriYenile'),
        metin: c('nKartGorseliYenilenecek', kartlar.length),
        evet: c('baslat')
    })) return;
    await bekleyenleriSor();

    // SIRA: once EKRANDA gorunen kartlar (izgara sirasiyla), sonra alt
    // klasorlerdekiler. Agac sirasinda alt klasorlerin kartlari one
    // dusebiliyordu; kullanici donenceyi goruyor ama baska kartlar
    // yenileniyordu.
    const ekran = [...document.querySelectorAll('#kartKabi .kart[data-kart-id]')].map(a => a.dataset.kartId);
    const sira = new Map(ekran.map((id, i) => [id, i]));
    kartlar.sort((a, b) => (sira.has(a.id) ? sira.get(a.id) : 1e9) - (sira.has(b.id) ? sira.get(b.id) : 1e9));

    // Aktif grupta degilsek de calisir: kartlarin DOM karsiligi
    // olmayabilir, o yuzden dogrudan URL uzerinden istiyoruz.
    // Kendi gorseli olan kartlar ATLANIR (1.6.3) - toplu yenileme
    // kullanicinin sectigi resimleri silip yeniden yakaliyordu
    let atlanan = 0;
    for (const k of kartlar) {
        const temiz = urlNormalle(k.url);
        if (!await gorseliYenile(k.id, temiz, true)) atlanan++;
    }
    bildir(c('nKartKuyrugaAlindi', kartlar.length - atlanan)
        + (atlanan ? ' ' + c('nKendiGorselKorundu', atlanan) : ''), { sure: 6000 });
}

/**
 * TOPLU GORSEL KILIDI (1.6.4): yuzlerce karti tek tek kilitlemek zahmetli.
 * grupId verilirse o grup (alt klasorler dahil), verilmezse tum koleksiyon.
 * Yalnizca gorseli olan kartlar; tek okuma + tek yazma. "Geri al" onceki
 * durumu aynen geri koyar.
 */
export async function gorselleriKilitle(grupId, kilitle = true) {
    const { grubunTumKartlari, tumKartlariAl } = await import('./yerimi.js');
    const kartlar = grupId ? await grubunTumKartlari(grupId) : await tumKartlariAl();
    const anahtarlar = [...new Set(kartlar.map(k => urlNormalle(k.url)).filter(Boolean))];
    const kayitlar = anahtarlar.length ? await chrome.storage.local.get(anahtarlar) : {};
    const yeni = {}, eski = {};
    for (const a of anahtarlar) {
        const k = kayitlar[a];
        if (!k || !(k.gorsel || (k.adaylar && k.adaylar.length))) continue;
        if (!!k.elle === kilitle) continue;
        eski[a] = k;
        const d = { ...k };
        if (kilitle) d.elle = true; else delete d.elle;
        yeni[a] = d;
    }
    const n = Object.keys(yeni).length;
    if (!n) { bildir(c(kilitle ? 'kilitlenecekGorselYok' : 'acilacakKilitYok')); return; }
    await chrome.storage.local.set(yeni);
    bildir(c(kilitle ? 'nGorselKilitlendi' : 'nKilitAcildi', n), {
        etiket: c('geriAl'),
        calistir: async () => { await chrome.storage.local.set(eski); bildir(c('geriAlindi')); }
    });
}

/** Kisayollardan cagrilan sarmalayicilar. */
export function kartEklePenceresi() { kartPenceresiniAc(null); }
export function grupEklePenceresiDis() { grupEklePenceresi(); }

export function gruplariYonetDis() {
    yonetPenceresiniAc(async degisti => {
        if (!degisti) return;
        await arayuzuKur();
        menuTazele();
        bildir(c('gruplarGuncellendi'));
    });
}

/* ---------- Grup ---------- */

async function grupEklePenceresi() {
    tazelemeyiBastir();
    const sonuc = await grupPenceresiniAc(null);
    if (!sonuc) return;
    try {
        const g = await grupEkle(sonuc.ad);
        await ikonYaz(g.id, sonuc.ikon);
        await gorunumYaz(g.id, { gosterim: sonuc.gosterim, renk: sonuc.renk, aciklama: sonuc.aciklama });
        await arayuzuKur();
        await grubuAc(g.id);
        menuTazele();
        bildir(c('grupOlusturuldu'));
    } catch (e) {
        bildir(c('grupOlusturulamadi'));
    }
}

/**
 * ACIK SEKMELERI GRUBA KAYDET (1.5.4, deneysel).
 *
 * Yalnizca BU PENCEREnin sekmeleri: ayri pencereleri tarayici ayirt
 * ediyor. Vivaldi/Opera calisma alanlari ayni pencerede oldugu icin
 * eklentiye hepsi birden gelebiliyor; liste isaretli geliyor, kullanici
 * istemediklerini kaldiriyor. WSD sekmesi ve http/https/file disi
 * adresler (chrome://, vivaldi:// ...) alinmiyor; ayni adres bir kez.
 * Gorseller her zamanki gibi arka plandaki onCreated ile kuyruga giriyor.
 */
async function sekmeleriGrubaKaydet() {
    // Sekme secimi calisma alanlariyla ORTAK (bloklar, Vivaldi alanlari)
    const { sekmeSec } = await import('./calismaalani.js');
    const tarih = new Date().toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' });
    const varsayilan = c('sekmelerGrupAdi', tarih);
    const sonuc = await sekmeSec({
        baslik: c('sekmeleriKaydetBaslik'),
        deger: varsayilan,
        evet: c('grupOlustur')
    });
    if (!sonuc || !sonuc.sekmeler.length) return;

    tazelemeyiBastir(5000);
    try {
        const g = await grupEkle(sonuc.ad || varsayilan);
        for (const s of sonuc.sekmeler) {
            await kartEkle(g.id, s.title || s.url, s.url);
        }
        await arayuzuKur();
        await grubuAc(g.id);
        menuTazele();
        bildir(c('nSekmeKaydedildi', sonuc.sekmeler.length));
    } catch (e) {
        console.log('[WSD] sekmeler kaydedilemedi:', e);
        bildir(c('grupOlusturulamadi'));
    }
}

/* ---------- Kart penceresi ---------- */

/** Renk noktalarini cizer. Bir kez kuruluyor, secim `secilenRenk`te. */
function renkSeciciyiKur() {
    const kap = el('kpRenkler');
    if (!kap || kap.children.length) return;

    for (const r of RENKLER) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'renkNokta' + (r.deger ? '' : ' bos');
        b.dataset.renk = r.deger || '';
        b.title = c('renk_' + r.ad) || r.ad;
        if (r.deger) b.style.backgroundColor = r.deger;
        else b.textContent = '\u2715';

        b.addEventListener('click', () => {
            secilenRenk = r.deger;
            renkSeciminiGoster();
        });
        kap.appendChild(b);
    }
}

/* ---- Adli etiketler (1.5.1) ---- */
async function etiketCipleriniCiz() {
    const kap = el('kpEtiketler');
    if (!kap) return;
    const { etiketTanimlariAl } = await import('./etiket.js');
    const t = await etiketTanimlariAl();
    kap.textContent = '';
    for (const id of kpEtiketler) {
        if (!t[id]) continue;
        const cip = document.createElement('span');
        cip.className = 'etiketCip';
        const n = document.createElement('i');
        n.style.backgroundColor = t[id].renk;
        const ad = document.createElement('span');
        ad.textContent = t[id].ad;
        const x = document.createElement('button');
        x.type = 'button';
        x.className = 'etiketCipSil';
        x.textContent = '\u00d7';
        x.title = c('kaldir');
        x.addEventListener('click', () => {
            kpEtiketler = kpEtiketler.filter(e => e !== id);
            etiketCipleriniCiz();
        });
        cip.append(n, ad, x);
        kap.appendChild(cip);
    }
    kap.hidden = !kap.children.length;
    // Oneri listesi: var olan etiket adlari
    const dl = el('kpEtiketOneri');
    dl.textContent = '';
    for (const id of Object.keys(t)) {
        if (kpEtiketler.includes(id)) continue;
        const o = document.createElement('option');
        o.value = t[id].ad;
        dl.appendChild(o);
    }
}

function etiketGirisiniKur() {
    const ad = el('kpEtiketAd');
    if (!ad || ad.dataset.kuruldu) return;
    ad.dataset.kuruldu = '1';
    const ekle = async () => {
        const { etiketHazirla } = await import('./etiket.js');
        const e = await etiketHazirla(ad.value, el('kpEtiketRenk').value);
        if (!e) return ad.focus();
        if (!kpEtiketler.includes(e.id)) kpEtiketler.push(e.id);
        ad.value = '';
        await etiketCipleriniCiz();
        ad.focus();
    };
    el('kpEtiketEkle').addEventListener('click', ekle);
    ad.addEventListener('keydown', e => {
        if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); ekle(); }
    });
    // Var olan bir etiketin adi yazilinca rengi de onunki olsun
    ad.addEventListener('input', async () => {
        const { etiketBul } = await import('./etiket.js');
        const v = await etiketBul(ad.value);
        if (v) el('kpEtiketRenk').value = v.renk;
    });
}

function renkSeciminiGoster() {
    for (const b of el('kpRenkler').children) {
        b.classList.toggle('secili', (b.dataset.renk || null) === secilenRenk);
    }
}

/** Grup acilir listesini doldurur, kartin mevcut grubunu secer. */
async function grupListesiniDoldur(seciliId) {
    const sec = el('kpGrup');
    if (!sec) return;
    sec.textContent = '';
    // Gizli Ana Sayfa listede YOK: gizlenmis bir grubu secenek olarak
    // sunmak celiskili olurdu.
    // Alt klasorler de listede: yoksa alt klasordeki bir karti
    // duzenleyip kaydedince secenek bulunamiyor ve kart ILK GRUBA
    // tasiniyordu.
    const gruplar = await tumKlasorleriAl();
    const istenen = seciliId || aktifGrup();
    const hedefId = gruplar.some(g => g.id === istenen)
        ? istenen
        : (gruplar[0]?.id || aktifGrup());
    for (const g of gruplar) {
        if (g.ayrac) {                               // Ana Sayfa blogu / gruplar (1.7.5)
            const a = document.createElement('option');
            a.disabled = true;
            a.textContent = '\u2500'.repeat(12);
            sec.appendChild(a);
        }
        const o = document.createElement('option');
        o.value = g.id;
        o.textContent = (g.derinlik ? '\u00a0\u00a0'.repeat(g.derinlik) : '') + g.yol;
        sec.appendChild(o);
    }
    sec.value = hedefId;
    kpIlkGrup = sec.value;
}

// Pencere acildigindaki grup: kaydederken "grup degisti mi" buna gore.
// Once aktif gruba bakiliyordu; aramadan duzenlenen kart baska gruptan
// geldiginde grubu degismese de aktif gruba tasiniyordu.
let kpIlkGrup = null;

function kartPenceresiniKur() {
    renkSeciciyiKur();
    karuseliKur();
    gorselFiltreKur();
    gorselAraclariniKur();
    notPenceresiniKur();
    tasiPenceresiniKur();
    el('kpIptal')?.addEventListener('click', kartPenceresiniKapat);
    el('kpKaydet')?.addEventListener('click', kartiKaydet);
    // SITE ADI (1.7.0): baslik bos/adres ise adresten ve siteden doldur
    el('kpBaslik')?.addEventListener('input', () => { delete el('kpBaslik').dataset.oto; });
    el('kpUrl')?.addEventListener('change', () => baslikDoldur());

    el('kartPencere')?.addEventListener('click', e => {
        if (e.target.id === 'kartPencere') kartPenceresiniKapat();
    });

    // Enter ile kaydet, Escape ile kapat
    for (const id of ['kpBaslik', 'kpUrl']) {
        el(id)?.addEventListener('keydown', e => {
            if (e.key === 'Enter') kartiKaydet();
            if (e.key === 'Escape') kartPenceresiniKapat();
        });
    }
}

/**
 * Bulunan logolari kucuk izgarada gosterir; tiklanan karusele girer.
 * Kart penceresi acilip kapanirken temizleniyor - yoksa onceki kartin
 * adaylari yeni kartta duruyordu.
 */
function logoAdaylariniGoster(kartlar) {
    const liste = el('kpLogoListe');
    if (!liste) return;
    liste.textContent = '';
    for (const veri of kartlar) {
        const dugme = document.createElement('button');
        dugme.type = 'button';
        dugme.className = 'logoAday';
        const gorsel = document.createElement('img');
        gorsel.src = veri;
        dugme.appendChild(gorsel);
        dugme.addEventListener('click', () => {
            adayEkle(veri);                       // SADECE tiklanan eklenir
            logoAdaylariniGizle();
            bildir(c('logoEklendi'));
        });
        liste.appendChild(dugme);
    }
    el('kpLogoIzgara').hidden = false;
}

function logoAdaylariniGizle() {
    const izgara = el('kpLogoIzgara');
    if (!izgara) return;
    izgara.hidden = true;
    el('kpLogoListe').textContent = '';
}

/**
 * chrome:// edge:// about: gibi adresler BAGLANTI TIKLAMASIYLA
 * acilamiyor - tarayici engelliyor, sessizce hicbir sey olmuyor.
 * Bunlari yalnizca eklenti API'siyle acabiliyoruz.
 */
const OZEL_SEMA = /^(chrome|edge|brave|vivaldi|opera|about|chrome-extension|chrome-search|devtools|view-source|file):/i;

function ozelSemaAc(url, kip) {
    if (kip === 'ayni') {
        chrome.tabs.update({ url }).catch(() => {});
    } else {
        chrome.tabs.create({ url, active: kip !== 'arkaplan' }).catch(() => {});
    }
}

/** @param hedef  yeni kart icin secili klasor (bos: aktif grup) */
async function kartPenceresiniAc(kart, hedef = null) {
    duzenlenenKartId = kart ? kart.id : null;
    duzenlenenUrl    = kart ? kart.url : null;

    el('kartPencereBaslik').textContent = kart ? c('kartiDuzenle') : 'Kart Ekle';
    el('kpBaslik').value = kart ? kart.baslik : '';
    el('kpUrl').value    = kart ? kart.url : '';
    delete el('kpBaslik').dataset.oto;
    // Adi adres olan eski kart: duzenlerken adi oner (1.7.0)
    if (kart && (!kart.baslik || kart.baslik === kart.url)) baslikDoldur();

    // Ziyaret bilgisi - yalnizca duzenlemede anlamli
    const sayacEl = el('kpSayac');
    if (kart) {
        const sy = await sayacAl(kart.url);
        if (sy.adet) {
            const ne = tarihMetni(sy.son);
            sayacEl.innerHTML = c('nKezAcildi', sy.adet) +
                (ne ? ` \u00B7 ${c('sonAcilis', ne)}` : '') +
                ` \u00B7 <button type="button" class="metinDugme" id="kpSayacSifirla">${c('sifirlaKucuk')}</button>`;
            el('kpSayac').hidden = false;
            setTimeout(() => {
                document.getElementById('kpSayacSifirla')?.addEventListener('click', async () => {
                    await sayacSifirla(kart.url);
                    sayacEl.hidden = true;
                });
            }, 0);
        } else {
            sayacEl.innerHTML = c('henuzAcilmadi');
            sayacEl.hidden = false;
        }
    } else {
        sayacEl.hidden = true;
    }

    await grupListesiniDoldur(kart ? kart.grupId : (hedef || aktifGrup()));

    const renkler = await renkleriAl();
    secilenRenk = kart ? (renkler[kart.url] || null) : null;
    renkSeciminiGoster();

    etiketGirisiniKur();
    {
        const { kartEtiketleriAl } = await import('./etiket.js');
        kpEtiketler = kart ? [...((await kartEtiketleriAl())[kart.url] || [])] : [];
        el('kpEtiketAd').value = '';
        await etiketCipleriniCiz();
    }

    filtrePaneliniKapat();
    await karuseliYukle(kart ? kart.url : null);
    logoAdaylariniGizle();          // onceki kartin logo adaylari duruyordu

    pencereAc('kartPencere', kart ? kart.url : null);
    el('kpUrl').focus();
}

function kartPenceresiniKapat() {
    pencereKapat('kartPencere');
    logoAdaylariniGizle();
    filtrePaneliniKapat();
    duzenlenenKartId = null;
}

/**
 * SITE ADI (1.7.0): baslik bossa, adresin kendisiyse ya da daha once
 * kendimiz doldurduysak -> once adresten tahmin, sonra sitenin bildirdigi
 * ad. Kullanici yazmaya baslarsa dokunulmaz.
 */
async function baslikDoldur() {
    const b = el('kpBaslik');
    const ham = el('kpUrl').value.trim();
    if (!b || !ham) return;
    const url = /^[a-z][a-z0-9+.-]*:/i.test(ham) ? ham : 'https://' + ham;
    const simdi = b.value.trim();
    if (simdi && simdi !== ham && simdi !== url && !b.dataset.oto) return;
    const { otoAd, siteAdiBul } = await import('./siteadi.js');
    if (b.value.trim() !== simdi) return;       // bu arada kullanici yazdi
    const ilk = otoAd(url);
    b.value = ilk;
    b.dataset.oto = '1';
    const ad = await siteAdiBul(url);
    if (ad && b.dataset.oto && b.value === ilk && el('kpUrl').value.trim() === ham) b.value = ad;
}

async function kartiKaydet() {
    tazelemeyiBastir();
    let baslik = el('kpBaslik').value.trim();
    let url = el('kpUrl').value.trim();
    if (!url) return;

    // Sema yoksa https varsay - kullanici "site.com" yazabiliyor
    if (!/^[a-z][a-z0-9+.-]*:/i.test(url)) url = 'https://' + url;
    url = urlNormalle(url);

    // Baslik bos / adresin kendisi / bizim tahminimiz: kayittan sonra
    // sitenin adi arka planda gelir (pencere beklemesin)
    const otoBaslik = !baslik || baslik === url || baslik === el('kpUrl').value.trim() || !!el('kpBaslik').dataset.oto;
    if (otoBaslik) baslik = (await import('./siteadi.js')).otoAd(url);

    const hedefGrup = el('kpGrup')?.value || aktifGrup();

    try {
        // GORSEL ONCE (1.5.5): yer imi olusunca arka plan (onCreated) gorsel
        // yoksa yakalamayi baslatiyordu; kullanicinin sectigi yerel resim
        // biraz sonra yaziliyor, yakalama bitince de EZILIYORDU ("2-3
        // denemede tutuyor"). Once gorsel, sonra yer imi.
        await bekleyenFiltreyiUygula();      // onizlemede kalan filtre de kaydedilsin
        const { adaylar: kAdaylar, secim: kSecim, zemin: kZemin, elle: kElle, yerlesim: kYerlesim, boyut: kBoyut, kaynaklar: kKaynaklar } = secimDurumu();
        if (kAdaylar.length) {
            await adaylariYaz(url, kAdaylar, kSecim, kElle);
            const { yerlesimYaz, kaynaklarYaz, alanYaz } = await import('./gorsel.js');
            await yerlesimYaz(url, kYerlesim);
            await kaynaklarYaz(url, kKaynaklar);
            await alanYaz(url, 'boyut', kBoyut);
            // Buyutme icin gorsel orani
            await alanYaz(url, 'oran', kBoyut !== null && kBoyut > 0 ? await (await import('./karusel.js')).seciliOran() : null);
            if (kZemin) {
                const { zeminYaz } = await import('./gorsel.js');
                await zeminYaz(url, kZemin);
            }
        }

        if (duzenlenenKartId) {
            await kartGuncelle(duzenlenenKartId, { title: baslik || url, url });
            if (otoBaslik) siteAdiniSonra(url, baslik, duzenlenenKartId);
            // Grup degistiyse tasi
            const a = document.querySelector(`[data-kart-id="${duzenlenenKartId}"]`);
            if (a && hedefGrup !== kpIlkGrup) {
                await chrome.bookmarks.move(duzenlenenKartId, { parentId: hedefGrup });
            }
            // URL degistiyse eski renk kaydi oksuz kalmasin
            if (duzenlenenUrl && duzenlenenUrl !== url) {
                await renkYaz(duzenlenenUrl, null);
                // Kirik isareti eski adrese aitti - adres degisti, kalksin
                try {
                    const { kirikIsaretiKaldir, kirikDugmesiniTazele } = await import('./kirik.js');
                    await kirikIsaretiKaldir(duzenlenenUrl);
                    await kirikDugmesiniTazele();
                } catch (e) { /* onemli degil */ }
            }
        } else {
            const yeni = await kartEkle(hedefGrup, baslik || url, url);
            if (otoBaslik) siteAdiniSonra(url, baslik, yeni?.id);
        }

        await renkYaz(url, secilenRenk);
        {
            const { kartEtiketleriniYaz, etiketleriTasi } = await import('./etiket.js');
            if (duzenlenenKartId && duzenlenenUrl && duzenlenenUrl !== url) await etiketleriTasi(duzenlenenUrl, url);
            // Kutuda yazili kalan ad Ekle'ye basilmadan kaydedildiyse de eklensin
            const bekleyen = el('kpEtiketAd')?.value.trim();
            if (bekleyen) {
                const { etiketHazirla } = await import('./etiket.js');
                const e = await etiketHazirla(bekleyen, el('kpEtiketRenk').value);
                if (e && !kpEtiketler.includes(e.id)) kpEtiketler.push(e.id);
            }
            await kartEtiketleriniYaz(url, kpEtiketler);
        }

        const adresDegisti = duzenlenenKartId && duzenlenenUrl && duzenlenenUrl !== url;
        kartPenceresiniKapat();
        await grubuAc(aktifGrup());
        // Gorsel yoksa arka plan onCreated ile zaten yakalayacak. Duzenlemede
        // YALNIZCA adres degistiyse yeniden yakala (eskiden her kayitta).
        // Yakalanmis resim yeni sayfayla degisir; KENDI resmi varsa korunur,
        // yeni goruntu donenceye aday olarak eklenir (1.5.6).
        if (adresDegisti) gorselIste(url, kElle);
    } catch (e) {
        bildir(c('kaydedilemedi'));
    }
}

/* ---------- Cop kutusu ---------- */
//
// Ayri bir pencere DEGIL, arama gibi ana izgarada gosteriliyor:
// kartlar buyuk gorunuyor, hangi karti geri aldigin net oluyor.





















/* ---------- Kartlari sirala ---------- */
//
// Siralama KALICI BIR AYAR DEGIL, tek seferlik komut.
// Kalici olsaydi surukle-birak ile catisirdi: kullanicinin elle
// verdigi sira her acilista bozulurdu.

let siralanacakGrup = null;

export function siralaPenceresiniKur() {
    el('siralaIptal')?.addEventListener('click', () => pencereKapat('siralaPencere'));

    el('siralaSecenekler')?.addEventListener('click', async e => {
        const d = e.target.closest('.secenek');
        if (!d || !siralanacakGrup) return;
        pencereKapat('siralaPencere');
        await siralamayiUygula(siralanacakGrup, d.dataset.olcut);
    });
}

async function siralaPenceresiniAc(grupId) {
    siralanacakGrup = grupId;
    pencereAc('siralaPencere');
}

async function siralamayiUygula(grupId, olcut) {
    tazelemeyiBastir(3000);
    try {
        const { kartlariAl, sirayiUygula } = await import('./yerimi.js');
        const { sayaclariAl } = await import('./sayac.js');

        const kartlar = await kartlariAl(grupId);
        if (kartlar.length < 2) return bildir(c('siralanacakYeterliKartYok'));

        // Ekleme sirasi icin yer imi `dateAdded` degeri gerekiyor
        const dugumler = await chrome.bookmarks.getChildren(grupId);
        const tarih = {};
        for (const d of dugumler) if (d.url) tarih[d.id] = d.dateAdded || 0;

        const sayaclar = await sayaclariAl();
        const ziyaret = k => (sayaclar[urlNormalle(k.url)] || {}).adet || 0;
        const ad = k => (k.baslik || k.url).toLocaleLowerCase('tr');

        const siralayici = {
            az:      (a, b) => ad(a).localeCompare(ad(b), 'tr'),
            za:      (a, b) => ad(b).localeCompare(ad(a), 'tr'),
            ziyaret: (a, b) => ziyaret(b) - ziyaret(a) || ad(a).localeCompare(ad(b), 'tr'),
            yeni:    (a, b) => (tarih[b.id] || 0) - (tarih[a.id] || 0),
            eski:    (a, b) => (tarih[a.id] || 0) - (tarih[b.id] || 0)
        }[olcut];
        if (!siralayici) return;

        const eskiSira = kartlar.map(k => k.id);
        const yeni = [...kartlar].sort(siralayici).map(k => k.id);
        if (yeni.join() === eskiSira.join()) return bildir(c('kartlarZatenBuSirada'));

        // Elle verilmis bir sirayi bozmak geri alinamayan bir istek gibi
        // hissettiriyor - once soruyoruz
        if (!await onaySor({
            baslik: c('kartlariSirala'),
            metin: c('nKartSirasiDegisecek', kartlar.length),
            evet: c('sirala')
        })) return;

        await sirayiUygula(grupId, yeni);
        await grubuAc(aktifGrup());

        bildir(c('nKartSiralandi', kartlar.length), {
            etiket: c('geriAl'),
            // Uzun sure: kullanici siralamanin sonucunu gorup karar veriyor,
            // 8 saniye buna yetmiyor
            sure: 30000,
            calistir: async () => {
                await sirayiUygula(grupId, eskiSira);
                await grubuAc(aktifGrup());
                bildir(c('eskiSiraGeriAlindi'));
            }
        });
    } catch (e) {
        console.log('[WSD] siralanamadi:', e);
        bildir(c('siralanamadi'));
    }
}

/* ---------- Not penceresi ---------- */

let notUrl = null;

let notHedefi = null;

function notPenceresiniKur() {
    const yaz = m => notHedefi ? notHedefi.yaz(m) : notYaz(notUrl, m);
    el('notKaydet')?.addEventListener('click', async () => {
        await yaz(el('notAlan').value);
        pencereKapat('notPencere');
        await grubuAc(aktifGrup());
        bildir(c('notKaydedildi'));
    });
    el('notSil')?.addEventListener('click', async () => {
        await yaz('');
        pencereKapat('notPencere');
        await grubuAc(aktifGrup());
        bildir(c('notSilindi'));
    });
    el('notPencere')?.addEventListener('click', e => {
        if (e.target.id === 'notPencere') pencereKapat('notPencere');
    });
}

/**
 * @param hedef  { oku, yaz } verilirse not ONA okunup yaziliyor (klasor
 *               notlari gruplarin gorunum deposunda). Yoksa kart notu.
 */
export async function notPenceresiniAc(url, baslik, hedef = null) {
    notUrl = url;
    notHedefi = hedef;
    const mevcut = hedef ? await hedef.oku() : await notAl(url);
    el('notBaslik').textContent = mevcut ? c('notuDuzenle') : 'Not Ekle';
    el('notKartAdi').innerHTML = baslik ? `<b>${kacisliMetin(baslik)}</b>` : '';
    el('notKartAdi').hidden = !baslik;
    el('notAlan').value = mevcut;
    el('notSil').hidden = !mevcut;

    // Hangi kart uzerinde calisildigi belli olsun
    pencereAc('notPencere', url);
    setTimeout(() => el('notAlan').focus(), 30);
}


















/* ---------- Tasima penceresi ---------- */

let tasinanKartId = null;

let grupSecCozucu = null;

/**
 * Hedef grup sectirir.
 * @param haric  listeden cikarilacak grup id (zaten oradaysa)
 * @returns Promise<grupId|null>
 */
export async function grupSec(haric = null, baslik = 'Hedef Grup') {
    if (!await tasiListesiniDoldur(haric)) { bildir(c('baskaGrupYok')); return null; }
    return grupSecimiBekle(baslik);
}

/**
 * Klasor/grup tasimak icin hedef sectirir. Kok secenegi "ust duzey grup
 * olarak" etiketiyle gosteriliyor: klasor koke tasininca GRUP oluyor.
 * @param haric Set - hedef olamayacak klasorler (kendisi, alt klasorleri)
 */
export async function klasorHedefiSec(haric, baslik, anaSecenek = false) {
    const kok = await kokKlasoruAl();
    if (!await tasiListesiniDoldur(haric, { kokEtiketi: c('ustDuzeyGrupOlarak'), kokHer: kok,
        anaEtiketi: anaSecenek ? c('anaSayfaKlasoruOlarak') : null })) {
        bildir(c('baskaGrupYok'));
        return null;
    }
    return grupSecimiBekle(baslik);
}

function grupSecimiBekle(baslik) {
    el('tasiPencere').querySelector('h2').textContent = baslik;
    el('tasiPencere').hidden = false;
    el('perde').classList.add('acik');
    el('tasiSuz').focus();

    return new Promise(coz => { grupSecCozucu = coz; });
}

function grupSecKapat(sonuc) {
    const coz = grupSecCozucu;
    grupSecCozucu = null;
    el('tasiPencere').hidden = true;
    if (!el('ayarPanel').classList.contains('acik')) {
        el('perde').classList.remove('acik');
    }
    if (coz) coz(sonuc);
}

function tasiPenceresiniKur() {
    tasiAramasiniKur();
    el('tasiIptal')?.addEventListener('click', () => {
        if (grupSecCozucu) return grupSecKapat(null);
        el('tasiPencere').hidden = true;
        if (!el('ayarPanel').classList.contains('acik')) el('perde').classList.remove('acik');
    });
    // Pencere ici bosluk tiklamasi PERDEYE dusuyor (pencerede
    // `pointer-events: none` var), ayri dinleyiciye gerek yok.
    //
    // Onceki hali perdeyi KOSULSUZ kapatiyordu: acilir listeye tiklamak
    // bile golgeyi kaldiriyordu.
    el('tasiOnay')?.addEventListener('click', async () => {
        // Grup secici kipindeysek Promise'i coz, tasima yapma
        if (grupSecCozucu) return grupSecKapat(el('tasiGrup').value || null);

        const hedef = el('tasiGrup').value;
        if (!hedef) return;
        el('tasiPencere').hidden = true;
        if (!el('ayarPanel').classList.contains('acik')) el('perde').classList.remove('acik');
        try {
            await chrome.bookmarks.move(tasinanKartId, { parentId: hedef });
            await grubuAc(aktifGrup());
            bildir(c('kartTasindi'));
        } catch (e) {
            bildir(c('tasinamadi'));
        }
    });
}

async function tasiPenceresiniAc(kartId) {
    tasinanKartId = kartId;
    // zaten bu klasordeyiz - listeden cikar
    if (!await tasiListesiniDoldur(aktifGrup())) return bildir(c('baskaGrupYok'));
    el('tasiPencere').querySelector('h2').textContent = c('kartiTasi');
    el('tasiPencere').hidden = false;
    el('perde').classList.add('acik');
    el('tasiSuz').focus();
}

/**
 * Tasima penceresinin grup listesi. 450 grupluk kurulumda acilir liste
 * (select) ile hedef bulunamiyordu. Gruplari Yonet'teki aramanin AYNISI:
 * satirlar gizlenmiyor, eslesen satira kaydirilip vurgulaniyor ve SECILIYOR;
 * Enter sonraki eslesmeye atliyor. Tiklama secer, cift tiklama tasir.
 * Secilen grup id'si gizli `tasiGrup` alaninda - onay kodu degismedi.
 * @returns listedeki grup sayisi
 */
/*
 * TASIMA HEDEFI - AGAC (1.5.1)
 *
 * Alt klasoru olan gruplar/klasorler RENKLI ve oklu; tiklayinca
 * icindekiler acilir. Alt klasoru olmayan bir satira TEK TIKLAMA karti
 * oraya tasir. Alt klasoru olanin kendisine tasimak icin cift tiklama
 * ya da secip "Tasi". Arama eslesen satirin ust klasorlerini acar.
 *
 * HATIRLAMA: acik dallar ve son secilen hedef localStorage'da; pencere
 * bir dahaki acilista ayni yerde aciliyor.
 */
const TASI_ACIK = 'wsdTasiAcik';
const TASI_SON = 'wsdTasiSon';
let tasiAcik = new Set();
try { tasiAcik = new Set(JSON.parse(localStorage.getItem(TASI_ACIK) || '[]')); } catch (e) { /* bozuk */ }
const tasiAcikYaz = () => { try { localStorage.setItem(TASI_ACIK, JSON.stringify([...tasiAcik].slice(-300))); } catch (e) { /* */ } };

async function tasiListesiniDoldur(haric, { kokEtiketi = null, kokHer = null, anaEtiketi = null } = {}) {
    const liste = el('tasiListe');
    liste.textContent = '';
    el('tasiSuz').value = '';
    el('tasiGrup').value = '';
    const haricMi = id => haric instanceof Set ? haric.has(id) : id === haric;

    let klasorler = await tumKlasorleriAl();
    // Klasor tasirken kok hep secenek olmali (Ana Sayfa gizli olsa da):
    // koke tasinan klasor grup oluyor
    if (kokHer && !klasorler.some(k => k.id === kokHer)) {
        klasorler = [{ id: kokHer, baslik: '', yol: '', derinlik: 0, kokMu: true, ustId: null }, ...klasorler];
    }
    const cocukluId = new Set(klasorler.filter(k => k.ustId).map(k => k.ustId));

    let secilebilir = 0;
    for (const k of klasorler) {
        // Ana Sayfa blogu ile gruplar arasinda ayrac (1.7.5); pasif: tiklanmaz, aranmaz
        if (k.ayrac) {
            const a = document.createElement('li');
            a.className = 'tasiAyrac pasif';
            a.setAttribute('role', 'separator');
            liste.appendChild(a);
        }
        const li = document.createElement('li');
        li.dataset.id = k.id;
        if (k.ustId) li.dataset.ust = k.ustId;
        li.dataset.yol = k.yol;
        li.title = k.yol;
        li.style.paddingLeft = `calc(var(--b2) + ${k.derinlik * 18}px)`;

        const ok = document.createElement('span');
        ok.className = 'tasiOk';
        if (cocukluId.has(k.id)) {
            li.classList.add('dalli');
            ok.textContent = '▸';
        }
        const ad = document.createElement('span');
        ad.className = 'tasiAd';
        ad.textContent = (k.kokMu && kokEtiketi) ? kokEtiketi : (k.baslik || '—');
        li.append(ok, ad);

        // Haric (su anki yer / kendisi) GIZLENMIYOR, pasif: agac bozulmasin,
        // altindaki klasorlere yine ulasilabilsin
        if (haricMi(k.id)) li.classList.add('pasif');
        else secilebilir++;
        liste.appendChild(li);
    }
    // "Ana Sayfa'ya klasor olarak" (1.7.2): koke tasir + Ana Sayfa isareti.
    // Ust duzey grup seceneginin hemen altinda.
    if (anaEtiketi && kokHer) {
        const id = 'ana:' + kokHer;
        const li = document.createElement('li');
        li.dataset.id = id;
        li.dataset.yol = anaEtiketi;
        li.style.paddingLeft = 'var(--b2)';
        const ok = document.createElement('span');
        ok.className = 'tasiOk';
        const ad = document.createElement('span');
        ad.className = 'tasiAd';
        ad.textContent = anaEtiketi;
        li.append(ok, ad);
        if (haricMi(id)) li.classList.add('pasif');
        else secilebilir++;
        // Ana Sayfa blogunun sonunda (1.7.5: Ana Sayfa klasorleri artik
        // Ana Sayfa'nin altinda listeleniyor), yani ayractan hemen once
        const ayrac = liste.querySelector('.tasiAyrac');
        const kokLi = liste.querySelector(`li[data-id="${kokHer}"]`);
        if (ayrac) ayrac.before(li);
        else if (kokLi && kokLi === liste.lastElementChild) kokLi.after(li);
        else if (kokLi && !liste.querySelector(`li[data-ust]`)) kokLi.after(li);
        else liste.appendChild(li);
    }
    tasiGorunurlugu();

    // Son hedef: hala listede ve secilebilirse orada ac
    let son = null;
    try { son = localStorage.getItem(TASI_SON); } catch (e) { /* */ }
    const sonLi = son && liste.querySelector(`li[data-id="${son}"]:not(.pasif)`);
    if (sonLi) {
        tasiUstleriniAc(sonLi);
        tasiSec(sonLi, false);
        requestAnimationFrame(() => sonLi.scrollIntoView({ block: 'center' }));
    } else {
        const ilk = liste.querySelector('li:not(.pasif)');
        if (ilk) tasiSec(ilk, false);
        liste.scrollTop = 0;
    }
    return secilebilir;
}

/** Kapali bir dalin altindaki satirlari gizler, oklari gunceller. */
function tasiGorunurlugu() {
    const liste = el('tasiListe');
    const harita = new Map([...liste.children].map(li => [li.dataset.id, li]));
    for (const li of liste.children) {
        let gizli = false;
        for (let u = li.dataset.ust; u; u = harita.get(u)?.dataset.ust) {
            if (!tasiAcik.has(u)) { gizli = true; break; }
        }
        li.hidden = gizli;
        if (li.classList.contains('dalli')) {
            const acik = tasiAcik.has(li.dataset.id);
            li.classList.toggle('acik', acik);
            li.querySelector('.tasiOk').textContent = acik ? '▾' : '▸';
        }
    }
}

function tasiUstleriniAc(li) {
    const liste = el('tasiListe');
    for (let u = li.dataset.ust; u; u = liste.querySelector(`li[data-id="${u}"]`)?.dataset.ust) tasiAcik.add(u);
    tasiAcikYaz();
    tasiGorunurlugu();
}

function tasiDalDegistir(li) {
    const id = li.dataset.id;
    if (tasiAcik.has(id)) tasiAcik.delete(id); else tasiAcik.add(id);
    tasiAcikYaz();
    tasiGorunurlugu();
}

function tasiSec(li, kaydir = true) {
    if (!li || li.classList.contains('pasif')) return;
    for (const x of el('tasiListe').querySelectorAll('.secili')) x.classList.remove('secili');
    li.classList.add('secili');
    el('tasiGrup').value = li.dataset.id;
    try { localStorage.setItem(TASI_SON, li.dataset.id); } catch (e) { /* */ }
    if (kaydir) li.scrollIntoView({ block: 'center', behavior: 'smooth' });
}

function tasiAramasiniKur() {
    const alan = el('tasiSuz');
    const liste = el('tasiListe');
    if (!alan || !liste) return;
    let sira = 0;

    const eslesenler = () => {
        const t = alan.value.trim().toLocaleLowerCase('tr');
        if (!t) return [];
        // Kendi adi tam eslesen > adi terimle baslayan > adinda gecen > yolunda gecen
        const derece = li => {
            const ad = (li.querySelector('.tasiAd')?.textContent || '').trim().toLocaleLowerCase('tr');
            const yol = (li.dataset.yol || li.textContent).toLocaleLowerCase('tr');
            return ad === t ? 0 : ad.startsWith(t) ? 1 : ad.includes(t) ? 2 : yol.includes(t) ? 3 : -1;
        };
        return [...liste.children]
            .filter(li => !li.classList.contains('pasif'))
            .map((li, i) => ({ li, i, d: derece(li) }))
            .filter(x => x.d >= 0)
            .sort((a, b) => a.d - b.d || a.i - b.i)
            .map(x => x.li);
    };
    const goster = l => {
        for (const li of liste.querySelectorAll('.vurgulu')) li.classList.remove('vurgulu');
        if (!l.length) return;
        if (sira >= l.length) sira = 0;
        l[sira].classList.add('vurgulu');
        tasiUstleriniAc(l[sira]);            // kapali daldaysa gorunsun
        tasiSec(l[sira]);
    };

    alan.addEventListener('input', () => { sira = 0; goster(eslesenler()); });
    alan.addEventListener('keydown', e => {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        const l = eslesenler();
        sira = l.length ? (sira + 1) % l.length : 0;     // sonraki eslesme
        goster(l);
    });

    // TEK TIKLAMA: dalli satir acilir/kapanir (ve secilir); yaprak satir
    // secilip HEMEN tasinir. Ok isaretine basmak yalnizca acar/kapatir.
    liste.addEventListener('click', e => {
        const li = e.target.closest('li');
        if (!li) return;
        if (li.classList.contains('dalli')) {
            tasiDalDegistir(li);
            if (!e.target.closest('.tasiOk')) tasiSec(li, false);
            return;
        }
        if (li.classList.contains('pasif')) return;
        tasiSec(li, false);
        el('tasiOnay').click();
    });
    // CIFT TIKLAMA: dalli satirin KENDISINE tasi
    liste.addEventListener('dblclick', e => {
        const li = e.target.closest('li');
        if (!li || li.classList.contains('pasif') || !li.classList.contains('dalli')) return;
        tasiDalDegistir(li);                  // ilk tiklamanin actigini geri al
        tasiSec(li, false);
        el('tasiOnay').click();
    });
}

/* ---------- Gorsel araclari ---------- */

function gorselAraclariniKur() {
    // 1) Dosyadan gorsel
    el('kpDosya')?.addEventListener('click', () => el('kpDosyaSecici').click());
    el('kpDosyaSecici')?.addEventListener('change', async e => {
        const dosya = e.target.files && e.target.files[0];
        if (!dosya) return;
        try {
            const veri = await dosyayiOku(dosya);
            adayEkle(veri);
            kendiResmeGoreYerlesim(veri);
        } catch (err) {
            bildir(c('dosyaOkunamadi'));
        }
        e.target.value = '';           // ayni dosya tekrar secilebilsin
    });

    // 2) URL'den gorsel
    el('kpUrlGorsel')?.addEventListener('click', async () => {
        const adres = await metinSor({
            baslik: c('goruntuUrlSi'),
            metin: c('gorselAdresiniYapistirin'),
            deger: seciliKaynak(),           // daha once bu adresten eklendiyse (1.6.4)
            evet: c('ekle')
        });
        if (!adres) return;
        try {
            const yanit = await fetch(adres, { credentials: 'omit' });
            if (!yanit.ok) throw new Error('indirilemedi');
            const blob = await yanit.blob();
            if (!blob.type.startsWith('image/')) throw new Error(c('gorselDegil'));
            const veri = await blobOku(blob);
            await adayEkle(veri, adres.trim());
            kendiResmeGoreYerlesim(veri);
        } catch (err) {
            bildir(c('goruntuAlinamadi'));
        }
    });

    // 3) Arka plan rengi - gorsel seffafsa/kucukse arkasi bu renk olur
    // 1.7.0: kendi seciciyle - tarayicinin penceresi gizli kutu yuzunden
    // ekranin kosesinde aciliyordu; saydamlik da secilebilir (rgba)
    el('kpZemin')?.addEventListener('click', () =>
        import('./renksecici.js').then(m => m.renkSeciciAc(el('kpZeminSecici'), el('kpZemin'))));
    // Kart basina Sigdir/Doldur (1.6.3)
    el('kpYerlesim')?.addEventListener('click', () => yerlesimDegistir());
    el('kpZeminSecici')?.addEventListener('input', e => zeminAyarla(e.target.value));

    // Sahne Yakala: sayfayi acar, kullanici sahneyi secip ceker,
    // cekilen kare karusele aday olarak eklenir. Video sitelerinde
    // poster/placeholder yerine gercek bir sahne yakalamak icin.
    el('kpSahne')?.addEventListener('click', async () => {
        const url = el('kpUrl').value.trim();
        if (!url) return bildir(c('onceAdresGirin'));

        const btn = el('kpSahne');
        btn.disabled = true;
        // EMNIYET: yakalama bir sekilde asili kalirsa dugme kilitli
        // kalmasin; sayfa yenilemeden tekrar denenebilsin
        const kilitSayaci = setTimeout(() => { btn.disabled = false; }, 6 * 60 * 1000);
        try {
            const { elleYakala } = await import('./yakalama.js');
            const veri = await elleYakala(url);
            if (veri && veri.kapali) bildir(c('sahneKapali'));
            else if (veri) {
                adayEkle(veri);       // karusele ekle + secili yap
                bildir(c('sahneEklendi'));
            }
        } catch (e) {
            console.log('[WSD] sahne yakalanamadi:', e);
            bildir(c('yakalanamadi'));
        } finally {
            clearTimeout(kilitSayaci);
            btn.disabled = false;
        }
    });

    // Logo Yakala: sitenin kendi logosunu duz zemine ortalayip aday ekler.
    // Ekran goruntusu ile ayni akis, farkli kaynak.
    el('kpLogo')?.addEventListener('click', async () => {
        const url = el('kpUrl').value.trim();
        if (!url) return bildir(c('onceAdresGirin'));

        const btn = el('kpLogo');
        btn.disabled = true;
        try {
            const { logoYakala } = await import('./yakalama.js');
            // Kare kartta kare logo (1.6.1): kutuyu doldursun, bant kalmasin
            const { ayarlariAl } = await import('./ayar.js');
            const kartlar = await logoYakala(url, 8, (await ayarlariAl()).kartOrani === 'okare');
            if (kartlar.length) {
                logoAdaylariniGoster(kartlar);        // karusele DEGIL, secime sunuluyor
            } else {
                logoAdaylariniGizle();
                bildir(c('logoBulunamadi'));
            }
        } catch (e) {
            console.log('[WSD] logo yakalanamadi:', e);
            bildir(c('yakalanamadi'));
        } finally {
            btn.disabled = false;
        }
    });

    // 4) Gosterilen gorseli indir
    el('kpIndir')?.addEventListener('click', async () => {
        const { gorsel } = secimDurumu();
        if (!gorsel) return bildir(c('indirilecekGorselYok'));

        const ad = (el('kpBaslik').value || 'kart').replace(/[^\w\d-]+/g, '_').slice(0, 40);

        // Depoda WEBP tutuyoruz (yer kazanci) ama kullanici indirdiginde
        // AYARLARDAKI bicimi bekliyor - webp cogu goruntuleyicide acilmiyor
        const { ayarlariAl } = await import('./ayar.js');
        const ayar = await ayarlariAl();
        const hedef = ayar.gorselBicimi === 'png' ? 'png' : 'jpeg';

        let veri = gorsel;
        try {
            veri = await bicimeCevir(gorsel, hedef, ayar.jpegKalitesi);
        } catch (e) {
            console.log('[WSD] bicim cevrilemedi, ozgun hali iniyor:', e);
        }

        const a = document.createElement('a');
        a.href = veri;
        a.download = ad + uzanti(veri);
        a.click();
    });
}

/**
 * Gorseli istenen bicime cevirir.
 *
 * Depoda WebP duruyor; JPEG'e cevirirken SAYDAMLIK kayboluyor ve
 * saydam alanlar siyah cikiyor - bu yuzden once beyaz zemin basiliyor.
 */
function bicimeCevir(dataUri, hedef, kalite = 85) {
    return new Promise((coz, red) => {
        const g = new Image();
        g.onload = () => {
            const t = document.createElement('canvas');
            t.width = g.naturalWidth;
            t.height = g.naturalHeight;
            const ctx = t.getContext('2d');

            if (hedef === 'jpeg') {
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, t.width, t.height);
            }
            ctx.drawImage(g, 0, 0);

            coz(hedef === 'png'
                ? t.toDataURL('image/png')
                : t.toDataURL('image/jpeg', Math.min(100, Math.max(1, kalite)) / 100));
        };
        g.onerror = () => red(new Error(c('gorselYuklenemedi')));
        g.src = dataUri;
    });
}

/**
 * Data URI'nin MIME turunden dosya uzantisi cikarir.
 *
 * Onceden yalnizca png/jpg ayrimi vardi; gorselleri WEBP'ye
 * kucuIttugumuz icin cogu kayit `.jpg` adiyla iniyordu ve dosya
 * gorsel goruntuleyicide acilmiyordu.
 */
function uzanti(dataUri) {
    const m = /^data:image\/([a-z0-9.+-]+)/i.exec(String(dataUri));
    if (!m) return '.png';
    const tur = m[1].toLowerCase();
    return {
        jpeg: '.jpg', jpg: '.jpg', png: '.png', webp: '.webp',
        gif: '.gif', 'svg+xml': '.svg', avif: '.avif', bmp: '.bmp'
    }[tur] || '.' + tur.replace(/[^a-z0-9]/g, '');
}

function dosyayiOku(dosya) {
    return blobOku(dosya);
}

function blobOku(blob) {
    return new Promise((coz, red) => {
        const o = new FileReader();
        o.onload  = () => coz(o.result);
        o.onerror = () => red(new Error('okunamadi'));
        o.readAsDataURL(blob);
    });
}

/**
 * Ekrani tazeler - HANGI EKRANDAYSAK ONU.
 *
 * `grubuAc()` her zaman normal izgaraya donuyordu; yinelenen kartlar
 * ya da cop ekranindayken bir kart silince o ekran kapanip gruba
 * donuyordu ve kullanici yerini kaybediyordu.
 */
async function ekraniTazele() {
    if (document.body.classList.contains('kopyaAcik')) {
        const { kopyaEkraniniAc } = await import('./kopyalar.js');
        return kopyaEkraniniAc();
    }
    if (document.body.classList.contains('copAcik')) {
        return copPenceresiniAc();
    }
    if (document.body.classList.contains('aramaAcik')) {
        const { aramayiTazele } = await import('./arama.js');
        return aramayiTazele();
    }
    // Kirik baglantilar ekrani listede yoktu; kart silinince alttaki
    // grup cizilip ekrandan dusuluyordu
    if (document.body.classList.contains('kirikAcik')) {
        const { kirikEkraniniYenile } = await import('./kirik.js');
        return kirikEkraniniYenile();
    }
    return grubuAc(aktifGrup());
}

/* ---------- Kart uzeri araclar ---------- */

/**
 * Kartin bulundugu grubu dondurur.
 *
 * Normal izgarada aktif gruptur, ama arama ve yinelenen kartlar
 * ekranlarinda kartlar baska gruplardan geliyor - yer iminin kendi
 * `parentId`'sine bakmak gerekiyor.
 */
async function kartinGrubu(kartId) {
    try {
        const [d] = await chrome.bookmarks.get(kartId);
        return d.parentId || aktifGrup();
    } catch (e) {
        return aktifGrup();
    }
}

async function kartAraciCalistir(arac, kart) {
    tazelemeyiBastir();
    if (!kart) return;
    const kartId = kart.dataset.kartId;
    const url    = kart.dataset.anahtar;
    const baslik = kart.querySelector('.kartBaslik')?.textContent || '';

    // Kartin GERCEK grubu - arama ve yinelenen kartlar ekranlarinda
    // aktif grup kartin bulundugu grup DEGIL
    const grupId = await kartinGrubu(kartId);

    switch (arac) {
        case 'duzenle':
            kartPenceresiniAc({ id: kartId, baslik, url, grupId });
            break;

        case 'not':
            await notPenceresiniAc(url, baslik);
            break;

        case 'yenile':
            await gorseliYenile(kartId, url);
            break;

        case 'tasi': {
            const gruplar = await gruplariAl();
            if (gruplar.length < 2) return bildir(c('baskaGrupYok'));
            await tasiPenceresiniAc(kartId);
            break;
        }

        case 'sil':
            if (!await onaySor({
                baslik: c('kartiSil'),
                metin: c('copeTasinacak', baslik),
                evet: c('sil'), tehlikeli: true,
                hatirla: 'kartSil'
            })) return;
            try {
                const yedek = await kartiYedekle(kartId, url);
                await copeAt(yedek);
                await kartSil(kartId);
                await ekraniTazele();
                bildir(c('kartSilindi'), {
                    etiket: c('geriAl'),
                    calistir: () => kartiGeriAl(yedek)
                });
            } catch (e) {
                bildir(c('silinemedi'));
            }
            break;
    }
}

/* ---------- Menuler ---------- */

function menuleriKur() {
    for (const kap of [el('kartKabi'), el('kfpKabi')]) kap?.addEventListener('contextmenu', async e => {
        const kart = e.target.closest('.kart:not(.ekleKart)');
        if (!kart) return;

        // COP KUTUSUNDA menu YANILTICI: kartlar artik yer imi degil,
        // "Düzenle" ya da "Taşı" hicbir sey yapamaz. Orada kartin
        // uzerindeki Geri Al / Kalıcı Sil dugmeleri gecerli olan.
        if (document.body.classList.contains('copAcik')) {
            e.preventDefault();
            return;
        }

        e.preventDefault();
        menuKartId  = kart.dataset.kartId;
        menuKartUrl = kart.dataset.anahtar;
        isaretle(kart);

        // Tek grup varsa "Tasi" anlamsiz - devre disi birak.
        // Gizlemek yerine soluk gostermek daha iyi: menu duzeni sabit kaliyor
        // ve kullanici ogenin var oldugunu biliyor.
        // "Kirik degil" yalnizca kirik baglantilar ekraninda (1.5.1):
        // arac seridi ayardan kapatilmissa tek yol bu menu
        const kirikOge = el('kartMenu').querySelector('[data-eylem="kirikDegil"]');
        if (kirikOge) kirikOge.hidden = !document.body.classList.contains('kirikAcik');

        const gruplar = await gruplariAl();
        const tasiOge = el('kartMenu').querySelector('[data-eylem="tasi"]');
        if (tasiOge) tasiOge.classList.toggle('pasif', gruplar.length < 2);

        menuyuAc(el('kartMenu'), e.clientX, e.clientY);
    });

    el('grupSeridi')?.addEventListener('contextmenu', async e => {
        const sekme = e.target.closest('.grupSekme');
        if (!sekme) return;
        e.preventDefault();
        menuGrupId = sekme.dataset.grupId;

        // "Ana Sayfa" kok klasor: silinemez, tasinamaz, adi degistirilemez;
        // DIGER islemler gecerli (simge, renk dahil - duzenle penceresinde
        // ad kutusu kilitli). "Sil" gizlenmiyor, KILITLI gorunuyor: neden
        // olmadigi tiklamadan belli olsun.
        const kok = await kokKlasoruAl();
        const kokMu = menuGrupId === kok;
        // "Ana Sayfa'ya tasi" (1.7.2): Ana Sayfa gorunurken, kok disindaki gruplarda
        const anaya = !kokMu && await anaSayfaGorunur();

        for (const li of el('grupMenu').children) {
            const eylem = li.dataset.eylem;
            li.hidden = (kokMu && eylem === 'grupTasi') || (!anaya && eylem === 'grupAnaSayfaya');
            const kilitli = kokMu && eylem === 'grupSil';
            li.classList.toggle('kilitli', kilitli);
            if (kilitli) li.title = c('anaSayfaSilinemez');
            else if (eylem === 'grupSil') li.removeAttribute('title');
        }

        menuyuAc(el('grupMenu'), e.clientX, e.clientY);
    });

    // Bos alan: kart, grup sekmesi, menu ya da pencere DISINDA sag tik.
    // Belge duzeyinde dinliyoruz - yoksa izgaranin disindaki bosluklarda
    // (kenar boslugu, alt bosluk) tarayici menusu cikiyordu.
    document.addEventListener('contextmenu', e => {
        // Gercek kart -> kart menusu (asagidaki kap dinleyicisi acar)
        // "+" karti .kart sinifini tasiyor ama BOS ALAN sayilmali:
        // uzerinde tarayici menusu cikiyordu.
        if (e.target.closest('.kart:not(.ekleKart)')) return;
        if (e.target.closest('.grupSekme, .klasorKart, .izgaraBolumUst, .menu, .pencere, #ayarPanel')) return;

        // Metin secimi / form alani varsa tarayici menusu isine yarar
        if (e.target.closest('input, textarea, select')) return;

        e.preventDefault();

        // COP ve YINELENEN KARTLAR ekranlarinda "Ekle" / "Yeni Grup"
        // anlamsiz: kullanici o an bir listeyi inceliyor, kart eklemiyor.
        // Tarayici menusu de cikmasin diye preventDefault ustte.
        // KIRIK BAGLANTILAR ve ARAMA sonuclari da ayni (1.5.1): ekranda
        // tek bir grup yok, "Kart ekle" nereye ekleyecegi belirsizdi.
        if (['copAcik', 'kopyaAcik', 'kirikAcik', 'aramaAcik', 'alanAcik']
            .some(s => document.body.classList.contains(s))) return;

        // Ana Sayfa'da (kok) klasor = grup: "Yeni Klasor" soluk.
        // Basit modda Ana Sayfa'ya klasor eklenebilir (1.7.0)
        Promise.all([kokKlasoruAl(), basitAnaSayfadaMi()]).then(([kok, basitAna]) => {
            el('bosMenu').querySelector('[data-eylem="yeniKlasor"]')
                ?.classList.toggle('pasif', aktifGrup() === kok && !basitAna);
            // "Duzenle" satiri bulunulan yere gore adlaniyor; Ana Sayfa'da yok
            const duzenle = el('bosMenu').querySelector('[data-eylem="buYeriDuzenle"]');
            if (duzenle) {
                duzenle.hidden = aktifGrup() === kok;
                const metin = duzenle.querySelector('span');
                if (metin) metin.textContent = aktifGrup() !== aktifSekme()
                    ? c('klasoruDuzenle') + '…' : c('mGrubuDuzenle');
            }
        }).catch(() => {});
        menuyuAc(el('bosMenu'), e.clientX, e.clientY);
    });

    el('kartMenu')?.addEventListener('click', e => kartMenuEylemi(e));
    el('grupMenu')?.addEventListener('click', e => grupMenuEylemi(e));
    el('bosMenu')?.addEventListener('click',  e => bosMenuEylemi(e));
    el('ekleMenu')?.addEventListener('click', e => bosMenuEylemi(e));
    // klasorMenu kendi dinleyicisini klasor.js'te kuruyor

    // Perdeye tiklama: ACIK PENCERE varsa onu, yoksa menuleri kapatir.
    // Pencerelere `pointer-events: none` verdigimiz icin bosluk tiklamasi
    // artik pencereye degil perdeye geliyor.
    //
    // TIKLAMA PERDEDE BASLAMALI: acilir liste (select) kapanirken olusan
    // tiklama perdeye dusuyor ve pencere kendiliginden kapaniyordu.
    // Ayni koruma metin secerken imleci disari kaydirmayi da kurtariyor.
    let perdedeBasladi = false;

    el('perde')?.addEventListener('mousedown', e => {
        perdedeBasladi = e.target === el('perde');
    });

    el('perde')?.addEventListener('click', e => {
        if (!perdedeBasladi || e.target !== el('perde')) {
            perdedeBasladi = false;
            return;
        }
        perdedeBasladi = false;
        if (acikPencereyiKapat()) return;
        menuleriKapat();
    });
    document.addEventListener('keydown', e => {
        if (e.key !== 'Escape') return;
        // Once acik menu (1.7.2): klasor penceresindeki menu Esc ile
        // kapatilinca pencere de kapaniyordu
        const menuAcik = ['kartMenu', 'grupMenu', 'bosMenu', 'klasorMenu', 'ekleMenu']
            .some(id => el(id) && !el(id).hidden);
        if (menuAcik) return menuleriKapat();
        if (acikPencereyiKapat()) return;
        menuleriKapat();
    });
    window.addEventListener('blur', menuleriKapat);

    // KAYDIRMA menuyu kapatir: menu `position: fixed`, sayfa kayarken
    // yerinde duruyor ve isaret ettigi karttan kopuyordu.
    // `capture` sart - kaydirma ic kaplarda da olabiliyor.
    //
    // YALNIZCA MENU ACIKKEN calisiyor: pencere acilinca `overflow: hidden`
    // uygulaniyor ve sayfa kaydirilmissa tarayici bir scroll olayi
    // uretiyor - o da perdeyi kaldiriyordu.
    window.addEventListener('scroll', () => {
        const menuAcik = ['kartMenu', 'grupMenu', 'bosMenu', 'klasorMenu', 'ekleMenu']
            .some(id => el(id) && !el(id).hidden);
        if (menuAcik) menuleriKapat();
    }, { capture: true, passive: true });
}

/**
 * Ayraclari duzenler: bazi ogeler gizlendiginde (or. Ana Sayfa grubunda
 * Duzenle/Tasi/Sil) iki ayrac yan yana, ya da menunun basinda/sonunda
 * kaliyordu.
 */
function ayraclariDuzenle(menu) {
    let oncekiAyrac = true;            // bastaki ayrac gorunmesin
    let sonAyrac = null;
    for (const li of menu.children) {
        if (li.classList.contains('menuAyrac')) {
            li.hidden = oncekiAyrac;
            if (!li.hidden) { oncekiAyrac = true; sonAyrac = li; }
            continue;
        }
        if (li.hidden) continue;
        oncekiAyrac = false;
        sonAyrac = null;
    }
    if (sonAyrac) sonAyrac.hidden = true;  // sondaki ayrac
}

function menuyuAc(menu, x, y) {
    menuleriKapat(false);
    ayraclariDuzenle(menu);
    menu.hidden = false;
    // Ekran disina tasmasin
    const k = menu.getBoundingClientRect();
    menu.style.left = Math.min(x, innerWidth  - k.width  - 8) + 'px';
    menu.style.top  = Math.min(y, innerHeight - k.height - 8) + 'px';
    el('perde').classList.add('acik');
}

function menuleriKapat(perdeyiDeKapat = true) {
    el('kartMenu').hidden = true;
    el('grupMenu').hidden = true;
    el('bosMenu').hidden = true;
    if (el('klasorMenu')) el('klasorMenu').hidden = true;
    if (el('ekleMenu')) el('ekleMenu').hidden = true;
    klasorIsaretiniTemizle();

    // ACIK PENCERE VARSA perde kalir.
    //
    // Dosya secici ya da indirme baslatinca pencere odagi kayboluyor,
    // `blur` menuleri kapatiyordu ve perde de gidiyordu - Duzenle
    // penceresi karartmasiz ortada kaliyordu.
    const pencereAcik = !!document.querySelector('.pencere:not([hidden])');
    const panelAcik = el('ayarPanel').classList.contains('acik');

    if (perdeyiDeKapat && !panelAcik && !pencereAcik) {
        el('perde').classList.remove('acik');
    }
    isaretiTemizle();
}

function isaretle(kart) {
    isaretiTemizle();
    kart.classList.add('menuHedef');
}
function isaretiTemizle() {
    document.querySelectorAll('.kart.menuHedef').forEach(k => k.classList.remove('menuHedef'));
}

async function kartMenuEylemi(e) {
    tazelemeyiBastir();
    const oge = e.target.closest('li');
    if (!oge || oge.classList.contains('pasif')) return;
    const eylem = oge.dataset.eylem;
    if (!eylem || !menuKartId) return;

    const a = document.querySelector(`[data-kart-id="${menuKartId}"]`);
    const url = menuKartUrl;
    const baslik = a?.querySelector('.kartBaslik')?.textContent || '';
    menuleriKapat();

    switch (eylem) {
        case 'kirikDegil': {
            const k = await import('./kirik.js');
            await k.kirikDegil(url);
            await k.kirikEkraniniYenile();
            bildir(c('kirikDegilBildir'));
            break;
        }
        case 'ac':
            if (OZEL_SEMA.test(url)) ozelSemaAc(url, 'ayni');
            else location.href = url;
            break;
        case 'yeniSekme':
            if (OZEL_SEMA.test(url)) ozelSemaAc(url, 'yeni');
            else window.open(url, '_blank');
            break;
        case 'gizliSekme':
            // Gizli pencere acmak icin arka plan gerekiyor: on yuzden
            // dogrudan incognito acilamiyor.
            chrome.runtime.sendMessage({ hedef: 'arkaplan', tur: 'gizliAc', url })
                .catch(() => bildir(c('gizliPencereAcilamadi')));
            break;

        case 'yenile':
            await gorseliYenile(menuKartId, url);
            break;

        case 'not':
            await notPenceresiniAc(url, baslik);
            break;

        case 'kopyala':
            try {
                await navigator.clipboard.writeText(url);
                bildir(c('adresKopyalandi'));
            } catch (err) {
                bildir(c('kopyalanamadi'));
            }
            break;

        case 'tasi':
            await tasiPenceresiniAc(menuKartId);
            break;
        case 'duzenle':
            kartPenceresiniAc({ id: menuKartId, baslik, url, grupId: await kartinGrubu(menuKartId) });
            break;
        case 'sil':
            if (!await onaySor({
                baslik: c('kartiSil'),
                metin: c('copeTasinacak', baslik),
                evet: c('sil'), tehlikeli: true,
                hatirla: 'kartSil'
            })) return;
            try {
                const yedek = await kartiYedekle(menuKartId, url);
                await copeAt(yedek);
                await kartSil(menuKartId);
                await ekraniTazele();
                bildir(c('kartSilindi'), {
                    etiket: c('geriAl'),
                    calistir: () => kartiGeriAl(yedek)
                });
            } catch (err) {
                bildir(c('silinemedi'));
            }
            break;
    }
}

async function grupMenuEylemi(e) {
    tazelemeyiBastir();
    const eylem = e.target.closest('li')?.dataset.eylem;
    if (!eylem || !menuGrupId) return;
    const id = menuGrupId;
    menuleriKapat();

    if (eylem === 'grupHepsiniAc' || eylem === 'grupYeniSekmeGrubu') {
        // Grubun kartlarini oku - aktif grup olmayabilir
        const { kartlariAl } = await import('./yerimi.js');
        const kartlar = await kartlariAl(id);
        if (!kartlar.length) return bildir(c('buGrupBos'));

        if (kartlar.length > 8 && !await onaySor({
            baslik: c('hepsiniAcBd'),
            metin: c('nSekmeAcilacak', kartlar.length),
            evet: c('ac')
        })) return;

        if (eylem === 'grupYeniSekmeGrubu') {
            // Yeni PENCEREDE ac: sekme gruplama API'si her tarayicida yok,
            // ayri pencere her yerde calisiyor ve ayni izolasyonu veriyor.
            chrome.windows.create({ url: kartlar.map(k => k.url) })
                .catch(() => bildir(c('pencereAcilamadi')));
        } else {
            for (const k of kartlar) window.open(k.url, '_blank');
        }
        return;
    }

    if (eylem === 'grupSirala') {
        await siralaPenceresiniAc(id);
        return;
    }

    if (eylem === 'grupKilitle') {
        await gorselleriKilitle(id, true);
        return;
    }

    if (eylem === 'grupYenile') {
        await grubunGorselleriniYenile(id);
        return;
    }

    // Grubu baska bir grubun ICINE tasi (alt klasor olur)
    if (eylem === 'grupTasi') {
        await klasoruTasi(id);
        return;
    }

    if (eylem === 'grupAnaSayfaya') {
        await anaSayfayaTasi(id);
        return;
    }

    if (eylem === 'gruplariYonet') {
        await yonetPenceresiniAc(async degisti => {
            if (!degisti) return;
            await arayuzuKur();
            menuTazele();
            bildir(c('gruplarGuncellendi'));
        });
        return;
    }

    if (eylem === 'grupYenidenAdlandir') {
        await grubuDuzenleAc(id);
    } else if (eylem === 'grupSil') {
        if (id === await kokKlasoruAl()) { bildir(c('anaSayfaSilinemez')); return; }
        if (!await onaySor({
            baslik: c('grubuSil'),
            metin: c('grupVeIcindekiTumKartlarCop'),
            evet: c('sil'), tehlikeli: true,
            hatirla: 'grupSil'
        })) return;

        try {
            const yedek = await grubuYedekle(id);
            if (yedek) await copeAt(yedek);

            // Silmeden ONCE sirayi al: komsu gruba donebilmek icin
            const oncekiler = await gruplariAl();
            const sira = oncekiler.findIndex(g => g.id === id);

            await grupSil(id);

            // Silinen grup aktifse KOMSUSUNA don (solundaki, yoksa
            // sagindaki). Eskiden hep ilk gruba gidiyordu; uzaktaki bir
            // grubu silince kullanici bastaki gruba firliyordu.
            if (aktifSekme() === id) {
                const kalanlar = await gruplariAl();
                const hedef = kalanlar[Math.max(0, Math.min(sira - 1, kalanlar.length - 1))];
                await grubuAc((hedef || kalanlar[0]).id);
            }
            await arayuzuKur();
            menuTazele();

            // NOT: oksuz temizligi YAPMIYORUZ - grup cop kutusunda ve
            // gorselleri orada duruyor. Temizlik onlari silerse geri
            // alinan kartlar gorselsiz doner.
            bildir(c('grupSilindiNKart', yedek ? yedek.kartlar.length : 0), {
                etiket: c('geriAl'),
                calistir: () => grubuGeriAl(yedek)
            });
        } catch (e) {
            console.log('[WSD] grup silinemedi:', e);
            bildir(c('grupSilinemedi') + (e.message || 'bilinmeyen hata'));
        }
    }
}

/**
 * Grup duzenleme penceresi. Grup sekmesinin sag tik menusunden ve
 * (1.5.3) bos alan menusundeki "Grubu duzenle"den cagriliyor.
 */
async function grubuDuzenleAc(id, baslik = null) {
    const mevcut = baslik || document.querySelector(`[data-grup-id="${id}"] .grupAd`)?.textContent || '';
    // Ana Sayfa = WSD kok klasoru. Adi degisirse yer imlerindeki "WSD"
    // klasorunun adi degisir ve WSD verisini bulamaz; ad kutusu kilitli.
    const kokMu = id === await kokKlasoruAl();
    const sonuc = await grupPenceresiniAc({ id, baslik: mevcut, adKilitli: kokMu });
    if (!sonuc) return;
    try {
        if (!kokMu) await kartGuncelleBaslik(id, sonuc.ad);
        await ikonYaz(id, sonuc.ikon);
        await gorunumYaz(id, { gosterim: sonuc.gosterim, renk: sonuc.renk, aciklama: sonuc.aciklama });
        await arayuzuKur();
        menuTazele();
        bildir(c('grupGuncellendi'));
    } catch (e) {
        console.log('[WSD] grup adi degistirilemedi:', e);
        bildir(c('yenidenAdlandirilamadi'));
    }
}

/** Gruplari Yonet'teki kalem (1.5.8): pencere sonucu da uygulansin */
export { grubuDuzenleAc as grubuDuzenle };

/** Basit mod ve Ana Sayfa acik mi (Ana Sayfa'ya klasor eklenebilir) */
async function basitAnaSayfadaMi() {
    try {
        if (aktifGrup() !== await kokKlasoruAl()) return false;
        if (document.body.classList.contains('klasorIcinde')) return false;
        return (await ayarlariAl()).basitMod === true || document.body.classList.contains('anaDuzenli');
    } catch (e) { return false; }
}

/** Kayittan sonra sitenin adi gelince: kart adi hala tahminse degistir */
async function siteAdiniSonra(url, tahmin, id) {
    try {
        const ad = await (await import('./siteadi.js')).siteAdiBul(url);
        if (!ad || ad === tahmin) return;
        const hedefler = id ? await chrome.bookmarks.get(id) : await chrome.bookmarks.search({ url });
        for (const b of hedefler) if (b.url && b.title === tahmin) await chrome.bookmarks.update(b.id, { title: ad });
    } catch (e) { /* ad tahminde kalir */ }
}

async function bosMenuEylemi(e) {
    const oge = e.target.closest('li');
    const eylem = oge && oge.dataset.eylem;
    if (!eylem) return;
    menuleriKapat();

    switch (eylem) {
        case 'ekle':
            kartPenceresiniAc(null);
            break;

        case 'yeniGrup':
            await grupEklePenceresi();
            break;

        case 'sekmeleriKaydet':
            await sekmeleriGrubaKaydet();
            break;

        // BULUNDUGUN YERI duzenle (1.5.3): klasorun icindeyken o klasoru,
        // grubun kokundeyken grubu. Once yalnizca bir ust duzeye cikip
        // klasor kutusuna sag tiklayarak ulasilabiliyordu.
        case 'buYeriDuzenle': {
            const kok = await kokKlasoruAl();
            if (aktifGrup() === kok) { await grubuDuzenleAc(kok); break; }   // ad kilitli
            if (aktifGrup() !== aktifSekme()) await klasoruDuzenle(aktifGrup());
            else await grubuDuzenleAc(aktifGrup());
            break;
        }

        case 'yeniKlasor': {
            const kok = await kokKlasoruAl();
            // kokte klasor = grup; Basit modda Ana Sayfa klasoru olur
            if (aktifGrup() === kok && !await basitAnaSayfadaMi()) return;
            await yeniKlasor(aktifGrup());
            break;
        }

        case 'hepsiniAc': {
            const kartlar = [...document.querySelectorAll('.kart:not(.ekleKart)')];
            if (!kartlar.length) return bildir(c('acilacakKartYok'));
            if (kartlar.length > 8 && !await onaySor({
                baslik: c('hepsiniAcBd'),
                metin: c('nSekmeAcilacakDevam', kartlar.length),
                evet: c('ac')
            })) return;
            for (const k of kartlar) window.open(k.href, '_blank');
            break;
        }

        case 'hepsiniYenile': {
            // ALT KLASORLER DAHIL (1.5.2): grup sekmesindeki "Gorselleri
            // yenile" ile ayni is. Eskiden yalnizca ekrandaki kartlar
            // yenileniyor, klasor kutularinin icindekiler atlaniyordu.
            // Ozel ekranlarda (arama, kirik...) liste tek bir klasor
            // degil: orada yalnizca gorunen kartlar yenilenir.
            const ozelEkran = ['aramaAcik', 'kirikAcik', 'kopyaAcik', 'copAcik', 'alanAcik']
                .some(x => document.body.classList.contains(x));
            if (!ozelEkran) { await grubunGorselleriniYenile(aktifGrup()); break; }

            const kartlar = [...document.querySelectorAll('.kart:not(.ekleKart)')];
            if (!kartlar.length) return bildir(c('yenilenecekKartYok'));
            if (!await onaySor({
                baslik: c('hepsiniYenile'),
                metin: c('nKartYenidenYakalanacak', kartlar.length),
                evet: c('baslat')
            })) return;
            await bekleyenleriSor();
            let atlanan = 0;
            for (const k of kartlar) {
                if (!await gorseliYenile(k.dataset.kartId, k.dataset.anahtar, true)) atlanan++;
            }
            bildir(c('nKartKuyrugaAlindi2', kartlar.length - atlanan)
                + (atlanan ? ' ' + c('nKendiGorselKorundu', atlanan) : ''), { sure: 6000 });
            break;
        }

        case 'gorselleriKilitle': {
            // Ozel ekranlarda (arama, kirik...) gorunen kartlar; yoksa aktif grup
            const ozelEkran = ['aramaAcik', 'kirikAcik', 'kopyaAcik', 'copAcik', 'alanAcik']
                .some(x => document.body.classList.contains(x));
            if (!ozelEkran) { await gorselleriKilitle(aktifGrup(), true); break; }
            const anahtarlar = [...new Set([...document.querySelectorAll('.kart:not(.ekleKart)')].map(k => k.dataset.anahtar).filter(Boolean))];
            const kayitlar = anahtarlar.length ? await chrome.storage.local.get(anahtarlar) : {};
            const yeni = {}, eski = {};
            for (const a of anahtarlar) {
                const k = kayitlar[a];
                if (!k || k.elle || !(k.gorsel || (k.adaylar && k.adaylar.length))) continue;
                eski[a] = k; yeni[a] = { ...k, elle: true };
            }
            const n = Object.keys(yeni).length;
            if (!n) { bildir(c('kilitlenecekGorselYok')); break; }
            await chrome.storage.local.set(yeni);
            bildir(c('nGorselKilitlendi', n), { etiket: c('geriAl'),
                calistir: async () => { await chrome.storage.local.set(eski); bildir(c('geriAlindi')); } });
            break;
        }

        case 'yinelenenler': {
            const { kopyaEkraniniAc } = await import('./kopyalar.js');
            await kopyaEkraniniAc();
            break;
        }

        case 'copKutusu':
            await copPenceresiniAc();
            break;

        case 'ayarlar':
            el('ayarPanel').classList.add('acik');
            el('perde').classList.add('acik');
            break;
    }
}

/* ---------- Gorsel yenileme ---------- */

// Donencenin en az ne kadar gorunecegi. Yakalama cok hizli basarisiz
// oldugunda donence bir anda kalkiyor ve kullanici "hicbir sey olmadi"
// saniyor. Alt sinir koyuyoruz ki islem yapildigi anlasilsin.
const DONENCE_EN_AZ_MS = 900;
const donenceBaslangic = new Map();

/**
 * Gorseli yeniden yakalar (1.6.3): kayit SILINMEZ, "yenile" isaretlenir -
 * yeni goruntu secilir, eskiler (kendi resmi dahil) karuselde kalir.
 * Kendi resmi olan kartta tek tek yenilemede sorulur; toplu yenilemede
 * (toplu=true) o kartlar atlanir. Atlandiysa false doner.
 */
async function gorseliYenile(kartId, url, toplu = false) {
    const a = document.querySelector(`[data-kart-id="${kartId}"]`);
    if (!url) return false;
    let kayit = {};
    try { kayit = (await chrome.storage.local.get(url))[url] || {}; } catch (e) { /* yok */ }
    if (kayit.elle) {
        if (toplu) return false;
        if (!await onaySor({
            baslik: c('gorseliYenile'),
            metin: c('kendiGorselYenileSor'),
            evet: c('gorseliYenile'),
        })) return false;
    }
    a?.classList.add('yenileniyor');
    donenceBaslangic.set(url, Date.now());
    if (Object.keys(kayit).length) {
        try { await chrome.storage.local.set({ [url]: { ...kayit, yenile: Date.now() } }); } catch (e) { /* */ }
    }

    gorselIste(url);
    return true;

    // Guvenlik: yakalama patlarsa donence sonsuza kadar donmesin
    setTimeout(() => donenceyiKaldir(url), 30000);
}

function donenceyiKaldir(url) {
    donenceBaslangic.delete(url);
    for (const a of document.querySelectorAll('.kart[data-anahtar]')) {
        if (a.dataset.anahtar === url) a.classList.remove('yenileniyor');
    }
}


/**
 * Toplu yenileme baslarken kuyrukta ONCEKI islerden kalan varsa sorar.
 * Kalan isler yeni istegin arkasinda islenmeye devam ediyordu ve
 * kullanici "Klasor 2'yi yeniledim, butun grup yenileniyor" saniyordu.
 * "Kalsin" (ya da Escape): bekleyenler de sirayla yenilenir.
 */
async function bekleyenleriSor() {
    let bekleyen = 0;
    try {
        const d = await chrome.storage.local.get('yakalamaKuyrugu');
        bekleyen = Array.isArray(d.yakalamaKuyrugu) ? d.yakalamaKuyrugu.length : 0;
    } catch (e) { /* okunamadi - sormadan devam */ }
    if (!bekleyen) return;

    if (!await onaySor({
        baslik: c('bekleyenYenilemeler'),
        metin: c('nBekleyenIptalEdilsinMi', bekleyen),
        evet: c('iptalEt'),
        hayir: c('kalsin')
    })) return;

    // Temizlendi mesajini BEKLE: sonradan gelirse yeni kartlarin
    // donencelerini de kaldiriyordu
    await new Promise(coz => {
        const zaman = setTimeout(bitir, 2000);
        function bitir() { clearTimeout(zaman); chrome.runtime.onMessage.removeListener(dinle); coz(); }
        function dinle(m) { if (m && m.hedef === 'sayfa' && m.tur === 'kuyrukTemizlendi') setTimeout(bitir, 0); }
        chrome.runtime.onMessage.addListener(dinle);
        chrome.runtime.sendMessage({ hedef: 'arkaplan', tur: 'kuyrugaTemizle' }).catch(bitir);
    });
    bildir(c('nBekleyenIptalEdildi', bekleyen));
}

/** Kullanicinin istedigi yenileme: kuyrukta arka plan islerinin onune gecer. */
function gorselIste(url, koru = false) {
    chrome.runtime.sendMessage({ hedef: 'arkaplan', tur: 'gorselIste', url, oncelik: true, koru })
        .catch(() => {});
}

/** Arka plan gorseli hazirlayinca donenceyi kaldirip karti tazeler. */
export async function gorselHazir(url, basarili = true) {

    // Donence alt sinirini doldur
    const bas = donenceBaslangic.get(url);
    const gecen = bas ? Date.now() - bas : DONENCE_EN_AZ_MS;
    if (gecen < DONENCE_EN_AZ_MS) {
        await new Promise(r => setTimeout(r, DONENCE_EN_AZ_MS - gecen));
    }

    donenceyiKaldir(url);

    if (basarili) {
        await kartGorseliniTazele(url);
        bildir(c('gorselYenilendi'));
    } else {
        bildir(c('gorselAlinamadi'));
    }
}

/* ---------- Bildirim ---------- */












// Cekirdek arayuz islevleri buradan da disari aciliyor: cagiran
// dosyalar (wsd.js, ayarpanel.js) tek noktadan almaya devam etsin
export { bildir, sayfaKaydirmasiniTazele, pencereIzleyiciyiKur } from './arayuz.js';
export { copPenceresiniAc } from './copekrani.js';
