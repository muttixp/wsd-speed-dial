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

// WSD Speed Dial - ayar paneli baglantilari

import { moduSinifla, etkinMod } from './tema.js';
import { tazelemeBastirildiMi, bildir, mesgulDugme } from './arayuz.js';
import { ayarlariAl, ayarYaz, ayarlariSifirla } from './ayar.js';
import { etkinAyar, anaDuzenGecerli } from './anaduzen.js';
import { renkCozumle, renkDegeri } from './renksecici.js';
import { c } from './dil.js';
import { filtreZinciri, ikiRenkKatmanlari } from './filtre.js';
import { yedegiIndir, yedegiYukle, yedekTuru, yapiOzeti, oksuzleriTemizle, herSeyiSil,
         silmeYedegiAl, silmeYedegiBilgisi, silmeYedeginiGeriAl } from './yedek.js';
import { depoDurumu, mb, UYARI_ESIGI } from './depo.js';
import { onaySor, onaylariGeriGetir } from './onay.js';

// NOT: dosyanin BASINDA tanimli olmali. `const` yukari tasinmadigi icin
// asagida tanimlandiginda gorunumuUygula() calisirken erisim hatasi
// veriyor ve panel hic uygulanmiyordu (TDZ).
const VARSAYILAN_DUVAR = 'radial-gradient(ellipse 60% 55% at 16% 18%, rgba(70,140,230,.38), transparent 70%), radial-gradient(ellipse 55% 60% at 88% 84%, rgba(120,80,220,.30), transparent 70%), radial-gradient(ellipse 38% 34% at 82% 10%, rgba(40,170,190,.20), transparent 70%), repeating-linear-gradient(135deg, rgba(255,255,255,.025) 0 1px, transparent 1px 14px), linear-gradient(135deg, #1a3a6e, #0d1730)';

/* HAZIR DUVAR KAGITLARI (1.6.1): paketteki gorseller, moda gore acik/koyu
   hali. Sira: kendi resmi > hazir > temanin zemini. */
export const HAZIR_DUVARLAR = ['dalga', 'ipek'];
const hazirAdres = (id, mod) => `/duvar/${id}-${mod === 'acik' ? 'acik' : 'koyu'}.webp`;
function hazirDuvar(ayar) {
    if (!HAZIR_DUVARLAR.includes(ayar.duvarHazir)) return null;
    const mod = etkinMod(ayar);
    return `url(${hazirAdres(ayar.duvarHazir, mod)}) center bottom / cover no-repeat, ${mod === 'acik' ? '#f7f9fd' : '#090c16'}`;
}

// [ayar anahtari, eleman id, deger okuyucu]
const ALANLAR = [
    ['yakalamaYontemi',  'ayYontem',    el => el.value],
    ['yakalamaEn',       'ayEn',        el => +el.value],
    ['yakalamaBoy',      'ayBoy',       el => +el.value],
    ['yakalamaKaydirma', 'ayKaydirma',  el => +el.value],
    ['yakalamaBekleme',  'ayBekleme',   el => +el.value],
    ['gorselBicimi',     'ayBicim',     el => el.value],
    ['jpegKalitesi',     'ayKalite',    el => +el.value],
    ['yakalamaKucuk',    'ayKucukPencere', el => el.checked],
    ['yakalamaOneAl',    'ayOneAl',     el => el.checked],
    ['aktarimdaYakala',  'ayAktarimdaYakala', el => el.checked],
    ['logoBoyutu',       'ayLogoBoyutu',   el => el.value],
    ['gorselBosluk',     'ayGorselBosluk', el => +el.value],
    ['camKart',          'ayCamKart',      el => el.checked],
    ['basitGorsel',      'ayBasitGorsel',  el => el.value],
    ['yakalamaKipi',     'ayYakalamaKipi', el => el.value],
    ['sagTikMenu',       'aySagTikMenu',     el => el.value],
    ['sagTikAlan',       'aySagTikAlan',     el => el.checked],
    ['kartAraclariGoster','ayKartAraclari', el => el.checked],
    ['ekleKartiGoster',  'ayEkleKarti',     el => el.checked],
    ['yanPanelGizle',    'ayYanPanel',      el => el.checked],
    ['baslikGoster',     'ayBaslikGoster',  el => el.checked],
    ['baslikKonum',      'ayBaslikKonum',   el => el.value],
    ['kartAcilis',       'ayKartAcilis',    el => el.value],
    ['otomatikYedek',    'ayOtoYedek',      el => el.checked],
    ['duvarAcik',        'ayDuvar',        el => el.checked],
    ['metinRengi',       'ayMetinRengi',   el => el.value],
    ['zeminRengi',       'ayZeminRengi',   el => el.value],
    ['baslikBoyut',      'ayBaslikBoyut',  el => +el.value],
    ['baslikRengi',      'ayBaslikRengi',  el => el.value],
    ['baslikStili',      'ayBaslikStili',  el => el.value],
    ['baslikGolge',      'ayBaslikGolge',  el => el.checked],
    ['baslikGolgeRengi', 'ayBaslikGolgeRengi', el => el.value],
    ['colorize',         'ayColorize',     el => el.checked],
    ['ton',              'ayTon',          el => +el.value],
    ['doygunluk',        'ayDoygunluk',    el => +el.value],
    ['aciklik',          'ayAciklik',      el => +el.value],
    ['golgeRengi',       'ayGolgeRengi',   el => el.value],
    ['isikRengi',        'ayIsikRengi',    el => el.value],
    ['siddet',           'aySiddet',       el => +el.value],
    ['grupIkonRengi',    'ayGrupIkonRengi',  el => el.value],
    // grupZeminRengi/Opaklik, grupAktifRengi/Opaklik: tek saydam renk kutusu (1.7.1, asagida)
    ['grupYaziRengi',    'ayGrupYaziRengi',    el => el.value],
    ['grupAktifYaziRengi','ayGrupAktifYaziRengi', el => el.value],
    ['grupAktifIkonRengi', 'ayGrupAktifIkonRengi', el => el.value],
    ['grupKose',         'ayGrupKose',       el => +el.value],
    ['grupBoyut',        'ayGrupBoyut',      el => +el.value],
    ['acilisGrubu',      'ayAcilisGrubu',    el => el.value],
    ['renkliSimgeler',   'ayRenkliSimgeler', el => el.checked],
    ['camGorunum',       'ayCamGorunum',     el => el.checked],
    ['simgeRenkA',       'aySimgeA',         el => el.value],
    ['simgeRenkB',       'aySimgeB',         el => el.value],
    ['simgeGolge',       'aySimgeGolge',     el => el.checked],
    ['simgeGolgeRengi',  'aySimgeGolgeRengi', el => el.value],
    ['simgeZemin',       'aySimgeZemin',     el => el.checked],
    ['simgeZeminRengi',  'aySimgeZeminRengi', el => el.value],
    ['anaSayfaGoster',   'ayAnaSayfa',       el => el.checked],
    ['kartOrani',        'ayKartOrani',        el => el.value],
    ['gorselYerlesim',   'ayGorselYerlesim',   el => el.value],
    ['maxSutun',         'ayMaxSutun',         el => +el.value],
    ['kartHizalama',     'ayKartHizalama',     el => el.value],
    ['kartDikey',        'ayKartDikey',        el => el.value],
    ['klasorPencere',    'ayKlasorPencere',    el => el.checked],
    ['klasorYeri',       'ayKlasorYeri',       el => el.value],
    ['anaBoyut',         'ayAnaBoyut',         el => el.value],
    ['kartZeminRengi',   'ayKartZemin',        el => el.value],
    ['kartEn',           'ayKartEn',           el => +el.value],
    ['kartBoslukYatay',  'ayBoslukYatay',      el => +el.value],
    ['kartBoslukDikey',  'ayBoslukDikey',      el => +el.value],
    ['kartCerceve',      'ayKartCerceve',      el => +el.value],
    ['kartCerceveRengi', 'ayKartCerceveRengi', el => el.value],
    ['kartCerceveHoverRengi','ayKartCerceveHover', el => el.value],
];

// Kaydiriciların yanindaki canli deger etiketleri
const CIKTILAR = {
    ayKaydirma: ['ayKaydirmaDeger', v => v + ' px'],
    ayBekleme:  ['ayBeklemeDeger',  v => (v / 1000).toFixed(1) + ' sn'],
    ayKalite:   ['ayKaliteDeger',   v => v + '%'],
    ayGorselBosluk: ['ayGorselBoslukDeger', v => v + '%'],
    ayBaslikBoyut: ['ayBaslikBoyutDeger', v => v + 'px'],
    ayTon:       ['ayTonDeger',       v => v],
    ayDoygunluk: ['ayDoygunlukDeger', v => v],
    ayAciklik:   ['ayAciklikDeger',   v => v],
    aySiddet:    ['aySiddetDeger',    v => v + '%'],
    ayKartEn:       ['ayKartEnDeger',       v => v + 'px'],
    ayMaxSutun:     ['ayMaxSutunDeger',     v => (v ? v : c('sinirsiz'))],
    ayBoslukYatay:  ['ayBoslukYatayDeger',  v => v + 'px'],
    ayBoslukDikey:  ['ayBoslukDikeyDeger',  v => v + 'px'],
    ayKartCerceve:  ['ayKartCerceveDeger',  v => v + 'px'],
    ayGrupKose:     ['ayGrupKoseDeger',     v => v + 'px'],
    ayGrupBoyut:    ['ayGrupBoyutDeger',    v => v + '%'],
    ayGrupZeminOpaklik: ['ayGrupZeminOpaklikDeger', v => v + '%'],
    ayGrupAktifOpaklik: ['ayGrupAktifOpaklikDeger', v => v + '%'],
};

// Kart oranlari - yukseklik = genislik * carpan
const ORANLAR = {
    o1610: 0.625,    // 16:10 - dengeli (varsayilan)
    o169:  0.5625,   // 16:9  - genis ekran
    o43:   0.75,     // 4:3   - 1024x768
    okare: 1         // kare
};

export async function ayarPaneliniKur() {
    const panel  = document.getElementById('ayarPanel');
    const perde  = document.getElementById('perde');
    const acBtn  = document.getElementById('ayarBtn');
    const kapat  = document.getElementById('ayarKapat');

    const ayar = await ayarlariAl();

    let sonAyar = null;
    const girdileriDoldur = a => {
        sonAyar = a;
        for (const [anahtar, id] of ALANLAR) {
            const el = document.getElementById(id);
            if (!el) continue;
            // Onay kutusu `value` degil `checked` kullaniyor
            if (el.type === 'checkbox') el.checked = !!a[anahtar];
            else el.value = a[anahtar];
            ciktiTazele(id);
        }
        // Baslik rengi secilmemisse kutu siyah gorunmesin: genel metin rengi
        for (const [anahtar, id] of [['baslikRengi', 'ayBaslikRengi'], ['grupYaziRengi', 'ayGrupYaziRengi'],
                                     ['grupAktifYaziRengi', 'ayGrupAktifYaziRengi']]) {
            if (a[anahtar]) continue;
            const kutu = document.getElementById(id);
            if (kutu) kutu.value = a.metinRengi || '#e8eaed';
        }
        // Aktif ikon rengi secilmemisse kutuda gercekte kullanilan renk
        if (!a.grupAktifIkonRengi) {
            const kutu = document.getElementById('ayGrupAktifIkonRengi');
            const v = getComputedStyle(document.documentElement).getPropertyValue('--vurgu-yazi').trim();
            if (kutu) kutu.value = a.grupAktifYaziRengi || (/^#[0-9a-f]{6}$/i.test(v) ? v : '#ffffff');
        }
        gizliBilgisi();
        renkDugmeleriniTazele();
    };
    // SAYDAM RENK (1.7.1): <input type=color> saydamlik tutamiyor; gizli
    // metin kutusu + renkli dugme. Secici rgba(...) yazar.
    function renkDugmeleriniTazele() {
        // Iki ayarli kutular (renk + saydamlik): kutuya rgba olarak yaz
        for (const g of document.querySelectorAll('#ayarPanel input[data-renk][data-opak]')) {
            const ayr = sonAyar || {};
            const hex = ayr[g.dataset.renk] || '#ffffff';      // ayarlariAl varsayilanlari zaten katiyor
            const op = ayr[g.dataset.opak] ?? 100;
            g.value = renkDegeri(hex, op / 100);
        }
        for (const d of document.querySelectorAll('#ayarPanel .renkDugme')) {
            const g = d.parentElement.querySelector('input[data-alfa]');
            if (g) d.style.setProperty('--secili', g.value || 'transparent');
        }
    }
    for (const d of document.querySelectorAll('#ayarPanel .renkDugme')) {
        const g = d.parentElement.querySelector('input[data-alfa]');
        if (!g) continue;
        d.addEventListener('click', e => {
            e.preventDefault();
            import('./renksecici.js').then(m => m.renkSeciciAc(g, d));
        });
        g.addEventListener('input', () => {
            if (!g.dataset.renk) { renkDugmeleriniTazele(); return; }
            // Iki ayarli: rengi hex, saydamligi % olarak ayri yaz
            const { hex, a } = renkCozumle(g.value);
            d.style.setProperty('--secili', g.value);
            ayarYaz({ [g.dataset.renk]: hex, [g.dataset.opak]: Math.round(a * 100) })
                .then(yeni => { sonAyar = yeni; gorunumuUygula(yeni); })
                .catch(() => {});
        });
    }
    // Gizli kip secilince tarayicinin gosterecegi uyari cubugunu onceden
    // acikla: "hata ayiklama" sozu kullaniciyi tedirgin ediyordu
    function gizliBilgisi() {
        const b = document.getElementById('ayGizliBilgi');
        if (b) b.hidden = !chromeTarayici || document.getElementById('ayYakalamaKipi')?.value !== 'gizli';
    }
    // Cubuk yalnizca Chrome'da cikiyor (Edge/Vivaldi sessiz)
    let chromeTarayici = false;
    import('./tarayici.js').then(m => m.chromeMu()).then(v => { chromeTarayici = v; gizliBilgisi(); }).catch(() => {});
    document.getElementById('ayYakalamaKipi')?.addEventListener('change', gizliBilgisi);
    girdileriDoldur(ayar);
    gorunumuUygula(ayar);
    acilisGrubuListesi();
    const acilisKutu = document.getElementById('ayAcilisGrubu');
    acilisKutu?.addEventListener('focus', acilisGrubuListesi);

    // Tema sablonu / geri al birden cok ayari degistirdi: kutular ve gorunum
    document.addEventListener('wsd-ayar-tazele', async () => {
        const a = await ayarlariAl();
        girdileriDoldur(a);
        gorunumuUygula(a);
        acilisGrubuListesi();
        hazirDuzeniGoster(a);
        anaDuzenSatirlari(a);
        import('./cizim.js').then(m => m.duzeniTazele()).catch(() => {});
    });

    // Degisiklikler aninda kaydediliyor - ayri "Kaydet" dugmesi yok
    for (const [anahtar, id, oku] of ALANLAR) {
        const el = document.getElementById(id);
        if (!el) continue;
        // <select> 'input' yerine 'change' tetikler (bazi tarayicilarda
        // 'input' hic gelmiyor). Ikisini de dinliyoruz.
        const olay = el.tagName === 'SELECT' ? 'change' : 'input';
        el.addEventListener(olay, async () => {
            ciktiTazele(id);
            const yeni = await ayarYaz({ [anahtar]: oku(el) });
            gorunumuUygula(yeni);
            if (['klasorYeri', 'anaDuzen', 'anaBoyut'].includes(anahtar)) import('./cizim.js').then(m => m.duzeniTazele()).catch(() => {});
            if (anahtar === 'anaDuzen') anaDuzenSatirlari(yeni);
            hazirDuzeniGoster(yeni);

            // Ana Sayfa gorunurlugu seridin yapisini degistiriyor -
            // CSS yetmez, yeniden cizilmeli
            if (anahtar === 'anaSayfaGoster') {
                // KORUMA: baska grup yoksa gizlenemez - hic grup kalmaz
                // ve kart eklenecek yer bulunamaz
                if (el.checked === false) {
                    const { gruplariAl, kartlariAl } = await import('./yerimi.js');
                    const hepsi = await gruplariAl();

                    // Baska grup yoksa gizlenemez - hic grup kalmaz
                    if (hepsi.length < 2) {
                        el.checked = true;
                        await ayarYaz({ anaSayfaGoster: true });
                        uyar(c('onceEnAzBirGrupOlusturun'));
                        return;
                    }

                    // Kartlari varsa gizliyoruz ama haber veriyoruz
                    const kartlar = await kartlariAl(hepsi[0].id);
                    if (kartlar.length) {
                        uyar(c('anaSayfaGizlendiNKart', kartlar.length));
                    }
                }
                const { arayuzuKur } = await import('./cizim.js');
                await arayuzuKur();
                chrome.runtime.sendMessage({ hedef: 'arkaplan', tur: 'menuTazele' })
                    .catch(() => {});
            }
        });
    }

    // `hidden` yerine sinif: display:none gecisi iptal ediyor, kapanis
    // animasyonu gorunmuyordu.
    const ac  = () => {
        panel.classList.add('acik');
        perde.classList.add('acik');
        document.body.classList.add('ayarAcik');
        // Depo tablosu yalnizca sayfa acilisinda hesaplaniyordu; arada
        // kart silinince "kullanilmayan" sayisi eski kaliyor ve ancak
        // sayfa yenilenince dogruyu gosteriyordu.
        depoDurumunuCiz();
    };
    const kap = () => {
        panel.classList.remove('acik');
        perde.classList.remove('acik');
        document.body.classList.remove('ayarAcik');
    };

    duvarAraclariniKur();
    yontemSegmentiniKur();
    bolumleriKur();
    import('./ayarara.js').then(m => m.ayarAramaKur()).catch(e => console.log('[WSD] ayar arama:', e));
    grupGosterimSegmenti();
    yedekAraclariniKur();
    depoDurumunuCiz();
    kurulumBolumunuKur();
    simgeAraclariniKur();
    hazirOlculeriKur();

    // Panel acikken yer imi degisirse (kart silme, ekleme, cop kutusu)
    // tablo aninda guncellensin
    //
    // 1.5.2: TOPLA VE BEKLET. Eskiden her olayda dogrudan ciziliyordu;
    // ayarlar aciikken 5000 kartlik bir ice aktarma 5000 kez depo olcumu
    // (her biri tum yer imi agacini geziyor) baslatiyor, aktarma
    // "5407 / 5407"de takiliyor ve sayfa yenilense bile tarayici bu
    // kuyrugu bitirene kadar siyah ekran kaliyordu.
    let yerimiZaman = null;
    const yerimiDegisti = () => {
        if (!panel.classList.contains('acik')) return;
        clearTimeout(yerimiZaman);
        const dene = () => {
            // Ice aktarma / yedek yukleme suruyorsa bitene kadar bekle
            if (tazelemeBastirildiMi()) { yerimiZaman = setTimeout(dene, 2000); return; }
            if (panel.classList.contains('acik')) depoDurumunuCiz();
        };
        yerimiZaman = setTimeout(dene, 600);
    };
    chrome.bookmarks.onRemoved.addListener(yerimiDegisti);
    chrome.bookmarks.onCreated.addListener(yerimiDegisti);
    chrome.bookmarks.onChanged.addListener(yerimiDegisti);

    if (acBtn) acBtn.addEventListener('click', ac);
    if (kapat) kapat.addEventListener('click', kap);
    // Perdeye tiklama paneli kapatir; tiklama alttaki kartlara GECMEZ
    if (perde) perde.addEventListener('click', kap);
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && panel.classList.contains('acik')) kap();
    });
}


/** Gorunum ayarlarini sayfaya uygular. */
/**
 * ZEMIN-MOD ZITLIGI (1.5.5): kart basliklari, klasor sayilari, yol seridi
 * ve "+" kutusu dogrudan duvar kagidinin USTUNDE duruyor ve renklerini
 * temadan aliyor. Acik temada koyu bir duvar kagidi (ya da koyu temada
 * acik bir resim) secilince bu yazilar zeminde kayboluyordu. Zeminin
 * parlakligi olculup gerekirse yalnizca bu yazilarin rengi ceviriliyor.
 */
let zeminOlcum = { anahtar: null, deger: null };
function renkParlakligi(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
    if (!m) return null;
    const n = parseInt(m[1], 16);
    return (0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
}
async function gorselParlakligi(src, filtre = 'none') {
    // Renklendirme de hesaba katiliyor (1.6.1): Koyulastir'da acik resim
    // koyu gorunuyor; ham resim olculunce yazilar yanlis renge donuyordu
    const anahtar = src.length + ':' + src.slice(-64) + ':' + filtre;
    if (zeminOlcum.anahtar === anahtar) return zeminOlcum.deger;
    try {
        const img = new Image();
        img.src = src;
        await img.decode();
        const N = 24, t = document.createElement('canvas');
        t.width = t.height = N;
        const x = t.getContext('2d', { willReadFrequently: true });
        x.filter = filtre;
        x.drawImage(img, 0, 0, N, N);
        const p = x.getImageData(0, 0, N, N).data;
        let top = 0;
        for (let i = 0; i < p.length; i += 4) top += 0.2126 * p[i] + 0.7152 * p[i + 1] + 0.0722 * p[i + 2];
        zeminOlcum = { anahtar, deger: top / (p.length / 4) / 255 };
    } catch (e) {
        zeminOlcum = { anahtar, deger: null };
    }
    return zeminOlcum.deger;
}
let zitlikSirasi = 0;
async function zeminZitliginiUygula(ayar, duvarKapali) {
    const sira = ++zitlikSirasi;
    let p = null;
    if (duvarKapali) p = renkParlakligi(ayar.zeminRengi);
    else if (ayar.duvarGorsel) p = await gorselParlakligi(ayar.duvarGorsel, filtreZinciri(ayar));
    else if (hazirDuvar(ayar)) p = await gorselParlakligi(hazirAdres(ayar.duvarHazir, etkinMod(ayar)), filtreZinciri(ayar));
    // Gorsel yoksa temanin kendi gradyani: mod ile zaten uyumlu
    if (sira !== zitlikSirasi) return;
    const acik = document.documentElement.classList.contains('acikMod');
    document.body.classList.toggle('zeminKoyu', p != null && acik && p < 0.42);
    document.body.classList.toggle('zeminAcik', p != null && !acik && p > 0.62);
}

/** Genel ayar degismeden gorunumu tazeler (Ana Sayfa'ya girip cikinca, 1.7.0) */
export async function gorunumuTazele() { gorunumuUygula(await ayarlariAl()); }

function gorunumuUygula(ayar) {
    if (!ayar) return;              // yazma sirasinda null gelebiliyordu
    // ANA SAYFA GORUNUMU (1.7.0): Ana Sayfa acikken onun duzeni gecerli
    document.body.classList.toggle('anaDuzenli', anaDuzenGecerli(ayar));
    duzenYeriniAyarla(ayar);
    ayar = etkinAyar(ayar);
    const kapali = ayar.kartAraclariGoster === false;
    document.body.classList.toggle('araclarKapali', kapali);
    document.body.classList.toggle('renkliSimgeler', ayar.renkliSimgeler !== false);
    document.body.classList.toggle('camGorunum', ayar.camGorunum !== false);
    document.body.classList.toggle('camKartYok', ayar.camKart === false);
    document.body.classList.toggle('seritUstte', ayar.seritUstte === true);
    moduSinifla(ayar);
    hazirSecimiGoster(ayar.yakalamaEn, ayar.yakalamaBoy);

    // Kart acilis sekli - tiklama isleyicisi bu veriden okuyor
    document.body.dataset.kartAcilis = ayar.kartAcilis || 'ayni';

    const basliklarKapali = ayar.baslikGoster === false;
    document.body.classList.toggle('basliklarKapali', basliklarKapali);
    document.body.classList.toggle('baslikAltta', ayar.baslikKonum === 'alt');
    // Kucuk kartta (Simge) alttaki baslik kart arasi boslugu da kullanir (1.6.1)
    document.body.classList.toggle('kucukKart', (ayar.kartEn || 250) <= 100);
    // BASIT MOD (1.6.1, deneysel)
    document.body.classList.toggle('basitMod', ayar.basitMod === true);
    for (const b of document.querySelectorAll('#ayArayuzModu .segBtn')) {
        b.classList.toggle('secili', b.dataset.deger === (ayar.basitMod === true ? 'basit' : 'gelismis'));
    }
    const hazir = document.getElementById('ayHazirBoyut');
    if (hazir) import('./basitmod.js').then(m => { hazir.value = m.hazirBoyutAdi(ayar); }).catch(() => {});
    document.body.classList.toggle('kartlarOrtada', ayar.kartHizalama !== 'sol');
    document.body.classList.toggle('kartlarDikeyOrta', ayar.kartDikey === 'orta');
    document.body.classList.toggle('ekleKartiKapali', ayar.ekleKartiGoster === false);
    // 1.5.1: "kapat" kalkti; anahtar artik OTOMATIK GIZLEME. Kapaliyken serit hep acik
    document.body.classList.toggle('yanPanelSabit', ayar.yanPanelGizle === false);
    // Ipucu basliklarin gorunurluguyle ters calisiyor - anahtar degisince tazele
    for (const a of document.querySelectorAll('.kart:not(.ekleKart)')) {
        const ad = a.querySelector('.kartBaslik')?.textContent || '';
        if (basliklarKapali) a.title = ad;
        else a.removeAttribute('title');
    }

    // --- Kartlar ---
    const kok = document.documentElement.style;
    const en = ayar.kartEn || 250;
    const carpan = ORANLAR[ayar.kartOrani] || ORANLAR.o1610;

    kok.setProperty('--kart-en', en + 'px');
    // Yukseklik ORANDAN: gorsel kutusu en * carpan, baslik ayrica yer kapliyor
    kok.setProperty('--kart-gorsel-boy', Math.round(en * carpan) + 'px');
    // Karusel onizleme ve baska yerler ayni orani kullansin - w/h
    const oranCss = { o1610: '16 / 10', o169: '16 / 9', o43: '4 / 3', okare: '1 / 1' };
    kok.setProperty('--kart-oran', oranCss[ayar.kartOrani] || '16 / 10');
    kok.setProperty('--gorsel-yerlesim', ayar.gorselYerlesim === 'contain' ? 'contain' : 'cover');
    // Kart basina yerlesim ayri; bosluk yalnizca SIGDIR'da (1.6.4)
    document.documentElement.classList.toggle('gorselSigdir', ayar.gorselYerlesim === 'contain');
    kok.setProperty('--gorsel-bosluk', (ayar.gorselBosluk || 0) + '%');
    // Kirpmada USTTEN hizala (menu/logo ustte), sigdirmada ortala
    kok.setProperty('--gorsel-konum', ayar.gorselYerlesim === 'contain' ? '50% 50%' : '50% 0');
    kok.setProperty('--kart-bosluk-yatay', (ayar.kartBoslukYatay ?? 3) + 'px');
    kok.setProperty('--kart-bosluk-dikey', (ayar.kartBoslukDikey ?? 12) + 'px');
    kok.setProperty('--kart-cerceve', (ayar.kartCerceve ?? 1) + 'px');
    kok.setProperty('--kart-cerceve-rengi', ayar.kartCerceveRengi || '#6a6a6a');
    kok.setProperty('--kart-cerceve-hover', ayar.kartCerceveHoverRengi || '#576a80');
    kok.setProperty('--kart-zemin', ayar.kartZeminRengi || '#22262e');

    // En fazla sutun: izgaranin toplam genisligini siniriyoruz.
    // `grid-template-columns`u sabit sayiya cevirmiyoruz - o, dar ekranda
    // kartlari tasirir. Genislik siniri dar ekranda kendiliginden azalir.
    const sut = ayar.maxSutun || 0;
    if (sut > 0) {
        const yatay = ayar.kartBoslukYatay ?? 3;
        kok.setProperty('--izgara-en',
            `calc(${sut} * ${en}px + ${sut - 1} * ${yatay}px)`);
    } else {
        kok.setProperty('--izgara-en', 'none');
    }

    // Grup seridi gorunumu
    document.documentElement.style.setProperty('--grup-ikon-rengi', ayar.grupIkonRengi || '#9db4cc');
    // Renk kutusu alfa TASIMIYOR (input[type=color] alfa desteklemiyor).
    // Rengi ve saydamligi ayri alip rgba'ya burada ceviriyoruz.
    document.documentElement.style.setProperty('--grup-zemin',
        rgba(ayar.grupZeminRengi || '#ffffff', ayar.grupZeminOpaklik ?? 6));
    document.documentElement.style.setProperty('--grup-aktif-rengi',
        rgba(ayar.grupAktifRengi || '#576a80', ayar.grupAktifOpaklik ?? 100));

    // ARAYUZUN VURGU RENGI de aktif grup renginden geliyor: dugmeler,
    // secili ogeler, kaydiricilar hep ayni tonda olsun.
    //
    // Saydamligi ALMIYORUZ - sekmede saydam zemin duvar kagidini
    // gosteriyor, ama dugmede okunaksizliga yol aciyor.
    const vurgu = ayar.grupAktifRengi || '#576a80';
    document.documentElement.style.setProperty('--vurgu', vurgu);
    import('./cizim.js').then(m => m.grupIkonCakismasi(vurgu)).catch(() => {});
    document.documentElement.style.setProperty('--vurgu-parlak', acikTon(vurgu, 18));
    // Vurgu zeminli dugmelerin YAZISI: acik vurguda (beyaz, sari) beyaz yazi
    // okunmuyordu.
    const vh = /^#?([0-9a-f]{6})$/i.exec(vurgu);
    const vn = vh ? parseInt(vh[1], 16) : 0x576a80;
    const parlaklik = (0.299 * (vn >> 16) + 0.587 * ((vn >> 8) & 255) + 0.114 * (vn & 255)) / 255;
    // Aktif Grup Yazi Rengi secildiyse o (sekmeyle ayni cift); secilmediyse
    // zemine gore kendiliginden.
    document.documentElement.style.setProperty('--vurgu-yazi',
        ayar.grupAktifYaziRengi || (parlaklik > 0.62 ? '#16191e' : '#ffffff'));
    // VURGU RENKLI YAZI (1.5.6): acik modda parlak vurgu (sari) acik zeminde
    // okunmuyordu - yazi olarak kullanildiginda koyulastiriliyor.
    const acikModda = document.documentElement.classList.contains('acikMod');
    document.documentElement.style.setProperty('--vurgu-metin',
        acikModda && parlaklik > 0.55 ? koyuTon(vurgu, 45) : acikTon(vurgu, 18));
    // GENEL KOSE YUVARLAKLIGI (1.5.1): eskiden yalnizca sekmeler icindi.
    // Artik kartlar, sekmeler, pencereler, menuler ve dugmeler hep buradan.
    // --k1/--k3 kucuk/buyuk ogeler icin ayni orandan turetiliyor (9 -> 6/9/14,
    // eski sabit degerler). 0'da hap bicimli ogeler de kose oluyor.
    // KART SEKLI (1.7.5): yalniz kartlar. 'kare' = kose 0, 'yuvarlak' = bu
    // kaydirici, 'daire' = gorsel kutusu tam daire (css: body.kartDaire).
    {
        const daire = ayar.kartSekli === 'daire';
        const r = Math.min(ayar.grupKose ?? 9, 20);
        const s = document.documentElement.style;
        document.body.classList.toggle('kartDaire', daire);
        s.setProperty('--grup-kose', r + 'px');
        s.setProperty('--kart-kose', (ayar.kartSekli === 'kare' ? 0 : r) + 'px');
        kartSekliniGoster(ayar);
        s.setProperty('--k1', Math.round(r * 2 / 3) + 'px');
        s.setProperty('--k2', r + 'px');
        s.setProperty('--k3', Math.round(r * 14 / 9) + 'px');
        // Etiket/rozet gibi hap ogeler de ayni yaricapi aliyor; 20'de hap gibi
        s.setProperty('--k-hap', r + 'px');
    }
    // Tek olcek: yazi, ikon ve dolgu birlikte buyuyup kuculuyor
    document.documentElement.style.setProperty('--grup-olcek', (ayar.grupBoyut ?? 100) / 100);

    const mod = ayar.grupGosterim || 'ikon_yazi';
    document.body.classList.toggle('grupModIkon', mod === 'ikon');
    document.body.classList.toggle('grupModYazi', mod === 'yazi');

    for (const b of document.querySelectorAll('#ayGrupGosterim .segBtn')) {
        b.classList.toggle('secili', b.dataset.deger === mod);
    }
    for (const b of document.querySelectorAll('#ayMenuKonumu .segBtn')) {
        b.classList.toggle('secili', b.dataset.deger === (ayar.seritUstte === true ? 'kose' : 'normal'));
    }

    // Metin rengi ve baslik boyutu - kok degiskenler uzerinden
    document.documentElement.style.setProperty('--metin', ayar.metinRengi || '#e8eaed');
    // Soluk metin de ayni renkten (1.5.5): sabit acik gri, acik temada
    // kart basliklarini ve grup adlarini gorunmez yapiyordu
    {
        const m = /^#?([0-9a-f]{6})$/i.exec(ayar.metinRengi || '#e8eaed');
        const n = m ? parseInt(m[1], 16) : 0xe8eaed;
        document.documentElement.style.setProperty('--metin-sonuk',
            `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, .62)`);
    }
    document.documentElement.style.setProperty('--baslik-boyut', (ayar.baslikBoyut || 13) + 'px');

    // GRUP MENUSU YAZI RENKLERI (1.5.2). Aktif grup rengi acik (beyaz)
    // secilince yazi okunmuyordu; aktif sekmenin yazisi ayri ayarlaniyor.
    {
        const s = document.documentElement.style;
        const yaz = (ad, deger) => (deger ? s.setProperty(ad, deger) : s.removeProperty(ad));
        yaz('--grup-yazi', ayar.grupYaziRengi);
        yaz('--grup-yazi-hover', ayar.grupYaziRengi);
        yaz('--grup-aktif-yazi', ayar.grupAktifYaziRengi);
        // Aktif sekmenin IKONU (1.5.5): tek ikon rengi aktif zeminde kayboluyordu
        yaz('--grup-aktif-ikon', ayar.grupAktifIkonRengi);
    }

    // KART BASLIGI (1.5.2): renk, stil ve golge. Renk secilmemisse CSS
    // varsayilani (soluk metin rengi, uzerine gelince parlak) gecerli.
    {
        const s = document.documentElement.style;
        if (ayar.baslikRengi) {
            s.setProperty('--baslik-renk', ayar.baslikRengi);
            s.setProperty('--baslik-renk-hover', ayar.baslikRengi);
        } else {
            s.removeProperty('--baslik-renk');
            s.removeProperty('--baslik-renk-hover');
        }
        const stil = ayar.baslikStili || 'normal';
        s.setProperty('--baslik-kalinlik', stil === 'kalin' || stil === 'kalinItalik' ? '700' : '400');
        s.setProperty('--baslik-egik', stil === 'italik' || stil === 'kalinItalik' ? 'italic' : 'normal');
        const golge = ayar.baslikGolge !== false;
        s.setProperty('--baslik-golge', golge ? `1px 1px 2px ${ayar.baslikGolgeRengi || '#4d4c4c'}` : 'none');
        const satir = document.getElementById('ayBaslikGolgeRengiSatir');
        if (satir) satir.hidden = !golge;
    }

    // Duvar kagidi
    const katman = document.getElementById('zeminKatmani');
    const gorsel = document.getElementById('zeminGorsel');
    const desen  = document.getElementById('zeminDesen');
    const duvarKapali = ayar.duvarAcik === false;

    if (katman && gorsel) {
        if (duvarKapali) {
            // Kapaliyken duz renk - kullanicinin sectigi zemin rengi
            katman.style.display = 'none';
            document.documentElement.style.background = ayar.zeminRengi || '#14161a';
        } else {
            katman.style.display = '';
            document.documentElement.style.background = '';
            if (ayar.duvarGorsel) {
                gorsel.src = ayar.duvarGorsel;
                gorsel.style.display = '';
                katman.style.background = '';
                if (desen) desen.style.display = 'none';
            } else {
                // Gorsel yoksa gradyan: <img> gizlenip desen katmanina veriliyor.
                // Katmanin kendisine degil - filtre (ton/doygunluk/aciklik)
                // gorsele oldugu gibi desene de uygulansin (1.5.6).
                gorsel.removeAttribute('src');
                gorsel.style.display = 'none';
                const arka = hazirDuvar(ayar) || ayar.duvarVarsayilan || VARSAYILAN_DUVAR;
                if (desen) {
                    desen.style.background = arka;
                    desen.style.display = 'block';
                    katman.style.background = '';
                } else {
                    katman.style.background = arka;
                }
            }
        }
    }

    zeminZitliginiUygula(ayar, duvarKapali);

    // Duvar kapaliyken onizleme/araclar anlamsiz, renk satiri anlamli
    const duvarKutu  = document.getElementById('ayDuvarKutu');
    const zeminSatir = document.getElementById('ayZeminSatir');
    if (duvarKutu) {
        if (duvarKapali) duvarKutu.setAttribute('hidden', '');
        else             duvarKutu.removeAttribute('hidden');
    }

    // Renklendirme yalnizca duvar kagidi ACIKKEN anlamli:
    // duz renk zeminde uygulanacak bir goruntu yok.
    const renkKutu = document.getElementById('ayRenklendirmeKutu');
    if (renkKutu) {
        if (duvarKapali) renkKutu.setAttribute('hidden', '');
        else             renkKutu.removeAttribute('hidden');
    }
    if (zeminSatir) {
        if (duvarKapali) zeminSatir.removeAttribute('hidden');
        else             zeminSatir.setAttribute('hidden', '');
    }

    // --- Zemin renklendirme ---
    // Filtre TEK yerden: filtreZinciri iki kipi de kendisi ayirt ediyor.
    document.documentElement.style.setProperty('--zemin-filtre', filtreZinciri(ayar));

    const iki   = ikiRenkKatmanlari(ayar);
    const golge = document.getElementById('boyaGolge');
    const isik  = document.getElementById('boyaIsik');
    if (golge && isik) {
        if (iki.acik) {
            golge.style.backgroundColor = iki.golge;
            isik.style.backgroundColor  = iki.isik;
            golge.style.opacity = iki.opaklik;
            isik.style.opacity  = iki.opaklik * 0.85;
        } else {
            golge.style.opacity = 0;
            isik.style.opacity  = 0;
        }
    }

    // Yontem kutulari
    const tonKutu = document.getElementById('ayTonKutu');
    const ikiKutu = document.getElementById('ayIkiKutu');
    if (tonKutu) tonKutu.hidden = ayar.filtreYontemi === 'iki';
    if (ikiKutu) ikiKutu.hidden = ayar.filtreYontemi !== 'iki';

    for (const b of document.querySelectorAll('#ayYontemSegment .segBtn')) {
        b.classList.toggle('secili', b.dataset.deger === ayar.filtreYontemi);
    }

    // Panel onizlemesi - filtre ve iki renk boyasi burada da uygulaniyor
    const onizleme = document.getElementById('ayDuvarOnizleme');
    if (onizleme) {
        // Kisaltma (background) - varsayilan zemin "url() konum / boyut, renk"
        // biciminde; backgroundImage'a yazilinca gecersiz sayiliyordu (1.6.1)
        const arka = ayar.duvarGorsel ? `url('${ayar.duvarGorsel}') center / cover no-repeat`
            : (hazirDuvar(ayar) || ayar.duvarVarsayilan || VARSAYILAN_DUVAR);
        onizleme.style.background = arka;
        const oGorsel = document.getElementById('ayOnizlemeGorsel');
        if (oGorsel) oGorsel.style.background = arka;
        // Hazir secici: kucuk resimler moda gore, secili olan isaretli
        const mod = etkinMod(ayar);
        for (const b of document.querySelectorAll('#ayDuvarHazir .duvarHazir')) {
            const id = b.dataset.hazir;
            b.classList.toggle('secili', !ayar.duvarGorsel && (id ? ayar.duvarHazir === id : !HAZIR_DUVARLAR.includes(ayar.duvarHazir)));
            b.querySelector('i').style.background = id ? `url(${hazirAdres(id, mod)}) center bottom / cover no-repeat`
                : (ayar.duvarVarsayilan || VARSAYILAN_DUVAR);
        }

        const oGolge = document.getElementById('ayOnizlemeGolge');
        const oIsik  = document.getElementById('ayOnizlemeIsik');
        if (oGolge && oIsik) {
            if (iki.acik) {
                oGolge.style.backgroundColor = iki.golge;
                oIsik.style.backgroundColor  = iki.isik;
                oGolge.style.opacity = iki.opaklik;
                oIsik.style.opacity  = iki.opaklik * 0.85;
            } else {
                oGolge.style.opacity = 0;
                oIsik.style.opacity  = 0;
            }
        }
    }
}

/** Duvar kagidi secimi. */
/** Katlanabilir bolumler - ayni anda tek bolum acik. */
function bolumleriKur() {
    // Son acik bolum hatirlaniyor (yalnizca bu tarayicida; ayar degil).
    // b: ana bolum sirasi, a: Sistem'deki alt bolum sirasi; -1 = hepsi kapali.
    // Sira ile saklaniyor: bolumler yer degistirince anahtar da degisir (1.7.5)
    const ANAHTAR = 'wsdAyarBolum2';
    const bolumler = [...document.querySelectorAll('#ayarPanel .bolum')];
    const altlar = [...document.querySelectorAll('#ayarPanel .altAcilir')];
    let durum = null;
    try { durum = JSON.parse(localStorage.getItem(ANAHTAR)); } catch (e) { /* yok */ }
    const yaz = () => {
        let b = bolumler.findIndex(x => x.classList.contains('acik'));
        // Sifirlama acik birakilsa da sonraki acilista kapali gelsin.
        if (b >= 0 && bolumler[b].classList.contains('tehlikeBolum')) b = -1;
        let a = altlar.findIndex(x => x.classList.contains('acik'));
        if (a >= 0 && altlar[a].classList.contains('altSifirla')) a = -1;
        try { localStorage.setItem(ANAHTAR, JSON.stringify({ b, a })); } catch (e) { /* dolu/kapali */ }
    };
    if (durum && typeof durum.b === 'number') {
        bolumler.forEach((x, i) => x.classList.toggle('acik', i === durum.b));
        altlar.forEach((x, i) => x.classList.toggle('acik', i === durum.a));
    }

    for (const bas of document.querySelectorAll('.bolumBaslik')) {
        bas.addEventListener('click', () => {
            const bolum = bas.closest('.bolum');
            const zatenAcik = bolum.classList.contains('acik');

            // Akordeon: digerlerini kapat. Panel uzun oldugu icin hepsi
            // acik kalinca aranan ayar kayboluyor.
            for (const b of bolumler) b.classList.remove('acik');
            if (!zatenAcik) bolum.classList.add('acik');
            yaz();
        });
    }

    // Alt bolumler (Sistem'in icindekiler): ayni mantik, kendi aralarinda.
    for (const bas of document.querySelectorAll('.altDugme')) {
        bas.addEventListener('click', () => {
            const alt = bas.closest('.altAcilir');
            const zatenAcik = alt.classList.contains('acik');
            for (const a of altlar) a.classList.remove('acik');
            if (!zatenAcik) alt.classList.add('acik');
            yaz();
        });
    }
}

/** Grup seridi gosterim modu segmenti. */
/** Yedekleme araclari. */
/** Anasayfa kurulumu - eklentinin kendi adresini gosterip kopyalatiyor. */
/** Uzanti simgesi renkleri - varsayilana donus. */
/** Hazir ekran goruntusu olculeri. */
const ASAMA_ADI = {
    baslangic: c('asamaDosyaOkunuyor'),
    temizlik:  c('asamaMevcutSiliniyor'),
    gorseller: c('gorsellerYaziliyor'),
    kartlar:   c('asamaKartlarEkleniyor'),
    siliniyor: c('asamaKartlarSiliniyor'),
    depo:      c('gorsellerVeAyarlarSiliniyor'),
    // 1.5.2: kartlar bittikten SONRAKI adimlar da gorunsun - eskiden
    // "5407 / 5407"de sessizce bekliyordu
    kaydet:    c('asamaKaydediliyor'),
    tamamla:   c('asamaTamamlaniyor'),
    yenile:    c('asamaYenileniyor'),
    bitti:     c('tamamlandi')
};

/** Ice aktarma ilerleme penceresini gunceller. */
function ilerlemeCiz({ asama, yapilan, toplam, ad }) {
    const metin = document.getElementById('ilerlemeMetin');
    const dolgu = document.getElementById('ilerlemeDolgu');
    const sayi  = document.getElementById('ilerlemeSayi');
    if (!metin || !dolgu) return;

    metin.textContent = ASAMA_ADI[asama] || '';
    // Grup adi varsa hangi gruptayiz onu da goster
    if ((asama === 'kartlar' || asama === 'siliniyor') && ad) {
        metin.textContent += ` — ${ad}`;
    }

    // Kart sayisi bilinmeyen asamalarda cubuk belirsiz kalmasin:
    // hazirlik adimlarina kucuk sabit paylar veriyoruz
    let oran;
    if (asama === 'bitti' || asama === 'kaydet' || asama === 'tamamla' || asama === 'yenile') oran = 100;
    else if (!toplam) oran = asama === 'baslangic' ? 4 : 8;
    else oran = 10 + Math.round((yapilan / toplam) * 90);

    dolgu.style.width = Math.min(100, oran) + '%';
    sayi.textContent = toplam ? `${yapilan} / ${toplam} kart` : '';
}

function hazirOlculeriKur() {
    for (const b of document.querySelectorAll('#ayHazirOlcu .segBtn')) {
        b.addEventListener('click', async () => {
            const en = +b.dataset.en, boy = +b.dataset.boy;
            document.getElementById('ayEn').value = en;
            document.getElementById('ayBoy').value = boy;
            gorunumuUygula(await ayarYaz({ yakalamaEn: en, yakalamaBoy: boy }));
            hazirSecimiGoster(en, boy);
        });
    }
}

/** Mevcut olcu hazir bir degerle esitse o dugme isaretlenir. */
function hazirSecimiGoster(en, boy) {
    for (const b of document.querySelectorAll('#ayHazirOlcu .segBtn')) {
        b.classList.toggle('secili', +b.dataset.en === en && +b.dataset.boy === boy);
    }
}

function simgeAraclariniKur() {
    document.getElementById('aySimgeSifirla')?.addEventListener('click', async () => {
        const varsayilan = { simgeRenkA: '#5d93c2', simgeRenkB: '#a8c8e4', simgeGolge: true, simgeGolgeRengi: '#000000', simgeZemin: false, simgeZeminRengi: '#1b2029' };
        const yeni = await ayarYaz(varsayilan);
        document.getElementById('aySimgeA').value = varsayilan.simgeRenkA;
        document.getElementById('aySimgeB').value = varsayilan.simgeRenkB;
        document.getElementById('aySimgeGolge').checked = true;
        document.getElementById('aySimgeGolgeRengi').value = varsayilan.simgeGolgeRengi;
        document.getElementById('aySimgeZemin').checked = false;
        document.getElementById('aySimgeZeminRengi').value = varsayilan.simgeZeminRengi;
        gorunumuUygula(yeni);
        uyar(c('simgeRenkleriSifirlandi'));
    });
}

function kurulumBolumunuKur() {
    const adres = chrome.runtime.getURL('index.html');
    const kutu = document.getElementById('kurulumAdres');
    if (kutu) kutu.textContent = adres;

    document.getElementById('kurulumKopyala')?.addEventListener('click', async e => {
        const dugme = e.currentTarget;
        try {
            await navigator.clipboard.writeText(adres);
            // Geri bildirimi dugmenin uzerinde veriyoruz: kullanicinin
            // gozu zaten orada, ekranin altindaki bildirimi kacirabilir
            const eski = dugme.textContent;
            dugme.textContent = c('kopyalandi');
            setTimeout(() => { dugme.textContent = eski; }, 1600);
        } catch (err) {
            uyar(c('kopyalanamadiElleSecin'));
        }
    });
}

/** Kirik tarama raporunu HTML'e cevirir. */
function kirikRaporHTML(s) {
    const kacis = t => String(t).replace(/[&<>"]/g, x =>
        ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[x]));

    const satir = k => `<li><b>${kacis(k.baslik)}</b>` +
        `<span class="kirikGrup">${kacis(k.grup)}</span>` +
        `<span class="kirikKod">${k.kod || '—'}</span>` +
        `<br><span class="kirikUrl">${kacis(k.url)}</span></li>`;

    let h = '';
    if (s.iptal) h += `<p class="dnKutu uyari">${c('taramaDurduruldu')}</p>`;

    if (!s.kirik.length) {
        h += `<p class="dnKutu tamam">${c('kirikBaglantiYok', s.toplam)}</p>`;
    } else {
        h += `<div class="dnKutu sorun"><h3>${c('nKirik', s.kirik.length)}</h3>` +
             `<p>${c('kirikAciklama')}</p>` +
             `<ul class="kirikListe">${s.kirik.map(satir).join('')}</ul></div>`;
    }

    if (s.supheli.length) {
        h += `<div class="dnKutu uyari"><h3>${c('nSupheli', s.supheli.length)}</h3>` +
             `<p>${c('supheliAciklama')}</p>` +
             `<ul class="kirikListe">${s.supheli.slice(0, 40).map(satir).join('')}</ul></div>`;
    }
    return h;
}

/** Bakim bolumundeki depolama ozeti. */
async function depoDurumunuCiz() {
    const d = await depoDurumu();

    const yaz = (id, m) => { const e = document.getElementById(id); if (e) e.textContent = m; };
    // "kart" degil "gorsel": sayilan sey depodaki gorsel kaydi,
    // silinmis kartlarinki de burada
    yaz('depoKart', `${c('nGrup', d.grupAdet)} · ${c('nKart', d.kartAdet)}`);
    const canli = d.gorselAdet - d.oksuzAdet;
    yaz('depoGorsel', `${mb(d.gorselBayt)}  (${c('nGorsel', canli)})`);
    yaz('depoDiger', mb(d.digerBayt));

    // Satir HER ZAMAN gorunuyor: "yok" bilgisi de degerli, kullanici
    // temizlige gerek olup olmadigini goruyor
    const oksuzSatir = document.getElementById('depoOksuzSatir');
    if (oksuzSatir) {
        oksuzSatir.hidden = false;
        if (!d.oksuzSayildi) yaz('depoOksuz', c('sayilamadi'));
        else if (d.oksuzAdet > 0) yaz('depoOksuz', `${mb(d.oksuzBayt)}  (${d.oksuzAdet} adet)`);
        else yaz('depoOksuz', 'yok');
        oksuzSatir.classList.toggle('vurgulu', d.oksuzAdet > 0);
    }

    const satir = document.getElementById('depoAyrilanSatir');
    const dolgu = document.getElementById('depoDolgu');
    const uyari = document.getElementById('depoUyari');
    if (!dolgu) return;

    if (d.ayrilan) {
        satir.hidden = false;
        yaz('depoAyrilan', `${mb(d.kullanilan)} / ${mb(d.ayrilan)}`);
        const yuzde = Math.min(100, Math.round(d.oran * 100));
        dolgu.style.width = yuzde + '%';
        dolgu.classList.toggle('dolmak-uzere', d.oran >= UYARI_ESIGI && d.oran < 0.95);
        dolgu.classList.toggle('dolu', d.oran >= 0.95);

        const yedekBtn = document.getElementById('depoYedekAl');

        if (d.oran >= 1) {
            // Tavan asildi - yazma her an basarisiz olabilir
            uyari.hidden = false;
            uyari.classList.add('kritik');
            uyari.textContent = c('ayrilanAlanDoldu');
            if (yedekBtn) yedekBtn.hidden = false;
        } else if (d.oran >= UYARI_ESIGI) {
            uyari.hidden = false;
            uyari.classList.remove('kritik');
            uyari.textContent = c('depoDoluUyari', yuzde) +
                c('yedekAlipTemizlemenizOnerilir');
            if (yedekBtn) yedekBtn.hidden = false;
        } else {
            uyari.hidden = true;
            uyari.classList.remove('kritik');
            if (yedekBtn) yedekBtn.hidden = true;
        }
    } else {
        // Tarayici ayrilan alani bildirmiyorsa cubuk yaniltici olur
        satir.hidden = true;
        dolgu.style.width = '0';
        uyari.hidden = true;
    }

    // Son yedek bilgisi - hangi dosya, ne zaman
    const { sonYedekBilgisi } = await import('./yedek.js');
    const { tarihMetni } = await import('./sayac.js');
    const y = await sonYedekBilgisi();
    const el2 = document.getElementById('sonYedek');
    if (el2) {
        if (y) {
            el2.hidden = false;
            el2.textContent = c('sonYedekBilgisi', y.dosya, tarihMetni(y.tarih), y.kart, mb(y.boyut));
        } else {
            el2.hidden = true;
        }
    }
}

function yedekAraclariniKur() {
    const bildir = m => {
        const b = document.getElementById('bildirim');
        if (!b) return;
        b.textContent = m;
        b.classList.add('gorunur');
        setTimeout(() => b.classList.remove('gorunur'), 3200);
    };

    // Toplu gorsel kilidi (1.6.4) - tum koleksiyon
    // Kartlar > Logo ve Gorsel, iki modda da (1.7.5; once Yakalama'da da vardi)
    for (const [id, kilitle] of [['ayHepsiniKilitleB', true], ['ayKilitleriAcB', false]]) {
        document.getElementById(id)?.addEventListener('click', async () => {
            (await import('./etkilesim.js')).gorselleriKilitle(null, kilitle);
        });
    }

    document.getElementById('ayYedekAl')?.addEventListener('click', async e => {
        await mesgulDugme(e.currentTarget, c('yedekleniyor'), async ilerle => { try {
            const s = await yedegiIndir(i => ilerle(i.yapilan, i.toplam));
            bildir(c('nGrupNKartYedeklendi', s.grup, s.kart, s.dosya));
            depoDurumunuCiz();
        } catch (e) {
            console.log('[WSD] yedek alinamadi:', e);
            bildir(c('yedekAlinamadi'));
        } });
    });

    // Bakim bolumundeki acil yedek dugmesi
    document.getElementById('depoYedekAl')?.addEventListener('click', async e => {
        await mesgulDugme(e.currentTarget, c('yedekleniyor'), async ilerle => { try {
            const s = await yedegiIndir(i => ilerle(i.yapilan, i.toplam));
            bildir(c('yedekAlindiDosya', s.dosya));
            depoDurumunuCiz();
        } catch (e) {
            bildir(c('yedekAlinamadi'));
        } });
    });

    document.getElementById('ayHtmlCikti')?.addEventListener('click', async () => {
        try {
            bildir(c('htmlHazirlaniyor'));
            const { htmlIndir } = await import('./htmlcikti.js');
            const s = await htmlIndir();
            bildir(`HTML indirildi (${(s.boyut / 1048576).toFixed(1)} MB)`);
        } catch (e) {
            console.log('[WSD] html uretilemedi:', e);
            bildir(c('htmlOlusturulamadi'));
        }
    });

    const secici = document.getElementById('ayYedekSecici');
    document.getElementById('ayYedekYukle')?.addEventListener('click', () => secici?.click());

    /**
     * Dosyadan ya da YAPISTIRILAN metinden ice aktarma - tek yol (1.5.3).
     * Tur icerige bakilarak seciliyor: yer imi HTML'i -> yer imi aktarma
     * penceresi; JSON -> yedek yukleme (WSD / eski surum / FVD / Speed
     * Dial 2 / Group Speed Dial bicimini yedegiYukle kendisi taniyor).
     */
    async function metniIceAktar(metin, htmlAdli = false) {
        const bas = String(metin || '').replace(/^\uFEFF/, '').trimStart();
        if (htmlAdli || bas.startsWith('<')) {
            const { ictarPenceresiniAc } = await import('./yerimiictar.js');
            await ictarPenceresiniAc('html', bas);
            return;
        }
        // Buyuk metinde JSON.parse saniyeler surebiliyor ve sayfayi
        // kilitliyor: once "okunuyor" penceresi cizilsin (1.5.3)
        const ilerPencere = document.getElementById('ilerlemePencere');
        ilerPencere.hidden = false;
        document.getElementById('perde')?.classList.add('acik');
        ilerlemeCiz({ asama: 'baslangic', yapilan: 0, toplam: 0, ad: '' });
        await new Promise(r => setTimeout(r, 60));

        let veri = null;
        if (bas.startsWith('{') || bas.startsWith('[')) {
            try { veri = JSON.parse(bas); } catch (err) { veri = null; }
        }
        ilerPencere.hidden = true;               // soru penceresi icin
        // TANIMA (1.5.8): once ne tanindigi soylenir; taninmazsa destek
        // istegi icin GitHub'a yalnizca dosyanin YAPISI gider.
        const tur = veri ? yedekTuru(veri) : null;
        if (!tur) {
            await taninmadiBildir(veri ? yapiOzeti(veri) : 'not JSON');
            return;
        }

        // Mevcut veriyi silmek geri alinamaz - acikca soruyoruz
        const temizle = await onaySor({
            baslik: c('yedektenYukleBd'),
            metin: c('yedekTanindi', tur.ad, tur.grup, tur.kart) + '\n\n' +
                   c('mevcutGruplarSilinsinMiHayirDerseniz'),
            evet: c('silVeYukle'), hayir: c('ekle'), tehlikeli: true
        });

        const pencere = document.getElementById('ilerlemePencere');
        try {
            pencere.hidden = false;
            document.getElementById('perde')?.classList.add('acik');
            ilerlemeCiz({ asama: 'baslangic', yapilan: 0, toplam: 0, ad: '' });

            const s = await yedegiYukle(veri, temizle, ilerlemeCiz);
            ilerlemeCiz({ asama: 'yenile', yapilan: s.kart, toplam: s.kart, ad: '' });

            // Birlestirme yapildiysa atlanan kart sayisini da soyle
            const { yenileVeBildir } = await import('./arayuz.js');
            yenileVeBildir('✓ ' + c('iceAktarmaTamamlandi') + ': ' +
                   c('nGrupNKartYuklendi', s.grup, s.eklenen ?? s.kart) +
                   (s.atlanan ? ' · ' + c('nKartZatenVardi', s.atlanan) : ''));
        } catch (err) {
            pencere.hidden = true;
            document.getElementById('perde')?.classList.remove('acik');
            console.log('[WSD] yedek yuklenemedi:', err);
            bildir(c('yedekYuklenemedi') + (err.message || ''));
        }
    }

    async function taninmadiBildir(ozet) {
        document.getElementById('perde')?.classList.remove('acik');
        const evet = await onaySor({
            baslik: c('dosyaTaninmadi'), metin: c('dosyaTaninmadiMetin'),
            evet: c('bildir'), hayir: c('kapat')
        });
        if (!evet) return;
        const govde = 'Extension name and version:\n\n\n' +
            `File structure (field names only, no data) - WSD ${chrome.runtime.getManifest().version}:\n` +
            '```\n' + ozet + '\n```';
        chrome.tabs.create({ url: 'https://github.com/muttixp/wsd-speed-dial/issues/new?title=' +
            encodeURIComponent('Import support: ') + '&body=' + encodeURIComponent(govde) });
    }

    // Klasor yedeginden geri yukleme ayni yoldan (1.5.7)
    document.addEventListener('wsd-metin-ice-aktar', e => metniIceAktar(e.detail?.metin || ''));
    import('./yedekklasor.js').then(m => m.klasorYedekKur()).catch(e => console.log('[WSD] klasor yedek:', e));

    secici?.addEventListener('change', async e => {
        const dosya = e.target.files && e.target.files[0];
        e.target.value = '';
        if (!dosya) return;
        let metin = '';
        try { metin = await dosya.text(); }
        catch (err) { bildir(c('dosyaOkunamadi')); return; }
        await metniIceAktar(metin, /\.html?$/i.test(dosya.name));
    });

    // METIN YAPISTIR (1.5.3): FVD yedegini dosya olarak degil, ayarlarindaki
    // bir METIN KUTUSUNDA veriyor. Kullanici onu dosyaya kaydetmek zorunda
    // kalmasin - kopyalayip buraya yapistirsin.
    document.getElementById('ayMetinYapistir')?.addEventListener('click', async () => {
        const { metinAlaniSor } = await import('./onay.js');
        const metin = await metinAlaniSor({
            baslik: c('metinYapistir'),
            metin: c('metinYapistirAciklama'),
            evet: c('iceAktar')
        });
        if (metin && metin.trim()) await metniIceAktar(metin);
    });

    document.getElementById('ayCopAc')?.addEventListener('click', async () => {
        const { copPenceresiniAc } = await import('./etkilesim.js');
        await copPenceresiniAc();
    });

    document.getElementById('ayKuyrukTemizle')?.addEventListener('click', () => {
        chrome.runtime.sendMessage({ hedef: 'arkaplan', tur: 'kuyrugaTemizle' })
            .catch(() => {});
        bildir(c('bekleyenYakalamalarIptalEdiliyor'));
    });

    // --- Silmeyi geri alma ---
    const silmeDugmesiniTazele = async () => {
        const btn = document.getElementById('ayySilmeGeriAl');
        if (!btn) return;
        const bilgi = await silmeYedegiBilgisi();
        btn.hidden = !bilgi;
        if (bilgi) {
            btn.title = `${bilgi.grup} grup · ${bilgi.kart} kart`;
        }
    };
    silmeDugmesiniTazele();

    document.getElementById('ayySilmeGeriAl')?.addEventListener('click', async () => {
        const btn = document.getElementById('ayySilmeGeriAl');
        const pencere = document.getElementById('ilerlemePencere');
        btn.disabled = true;
        try {
            // Geri alma yuzlerce kart yaziyor ve sessizce suruyordu;
            // yedek yuklemedeki ilerleme penceresinin aynisi
            document.getElementById('ilerlemeBaslik').textContent = c('silmeyiGeriAl');
            pencere.hidden = false;
            document.getElementById('perde')?.classList.add('acik');
            ilerlemeCiz({ asama: 'kartlar', yapilan: 0, toplam: 0, ad: '' });

            const s = await silmeYedeginiGeriAl(ilerlemeCiz);
            ilerlemeCiz({ asama: 'bitti', yapilan: 1, toplam: 1, ad: '' });

            const { yenileVeBildir } = await import('./arayuz.js');
            yenileVeBildir('✓ ' + c('nGrupNKartYuklendi', s.grup, s.eklenen ?? s.kart));
        } catch (e) {
            pencere.hidden = true;
            document.getElementById('perde')?.classList.remove('acik');
            console.log('[WSD] silme yedegi geri alinamadi:', e);
            bildir(c('yedekYuklenemedi'));
            btn.disabled = false;
        }
    });

    // --- Yer imi ice aktarma ---
    document.getElementById('ayYerimiIctar')?.addEventListener('click', async () => {
        const { ictarPenceresiniAc } = await import('./yerimiictar.js');
        await ictarPenceresiniAc('tarayici');
    });

    // HTML yer imi dosyasi artik "Dosyadan ice aktar" uzerinden (1.5.3)

    // --- Kirik baglanti taramasi ---
    document.getElementById('ayKirikTara')?.addEventListener('click', async () => {
        const { kirikTara, taramayiIptalEt } = await import('./kirik.js');
        const kutu    = document.getElementById('kirikRapor');
        const pencere = document.getElementById('kirikPencere');
        const durdur  = document.getElementById('kirikDurdur');
        const isaret  = document.getElementById('kirikIsaretSil');

        pencere.hidden = false;
        durdur.hidden = false;
        isaret.hidden = true;
        kutu.innerHTML = `<p class="dnKutu bilgi">${c('taraniyor')}</p>`;
        durdur.onclick = () => taramayiIptalEt();

        const { kirikEkraninaEkle } = await import('./kirik.js');
        const sonuc = await kirikTara(d => {
            kutu.innerHTML = `<p class="dnKutu bilgi">${d.yapilan} / ${d.toplam}` +
                             ` · ${c('nKirik', d.kirik)}` +
                             (d.supheli ? ` · ${c('nUlasilamadi', d.supheli)}` : '') + '</p>';
            // Bulunan kart ekran aciksa aninda listeye dussun
            if (d.yeni) kirikEkraninaEkle(d.yeni);
        });

        durdur.hidden = true;
        isaret.hidden = !sonuc.kirik.length;
        const goster = document.getElementById('kirikGoster');
        if (goster) goster.hidden = !sonuc.kirik.length && !sonuc.supheli.length;
        kutu.innerHTML = kirikRaporHTML(sonuc);

        // Yan serit dugmesi gorunur olsun
        try {
            const { kirikDugmesiniTazele } = await import('./kirik.js');
            await kirikDugmesiniTazele();
        } catch (e) { /* onemli degil */ }
    });

    document.getElementById('kirikGoster')?.addEventListener('click', async () => {
        const { kirikEkraniniAc } = await import('./kirik.js');
        await kirikEkraniniAc();
    });

    document.getElementById('kirikKapat')?.addEventListener('click', () => {
        document.getElementById('kirikPencere').hidden = true;
    });

    document.getElementById('kirikIsaretSil')?.addEventListener('click', async () => {
        const { isaretleriSil, kirikDugmesiniTazele } = await import('./kirik.js');
        await isaretleriSil();
        await kirikDugmesiniTazele();
        document.getElementById('kirikPencere').hidden = true;
        bildir(c('isaretlerTemizlendi'));
    });

    document.getElementById('ayDenetle')?.addEventListener('click', async () => {
        const { denetle, raporHTML } = await import('./denetim.js');
        const kutu = document.getElementById('denetimRapor');
        kutu.textContent = '...';
        document.getElementById('denetimPencere').hidden = false;
        kutu.innerHTML = raporHTML(await denetle());

        // Rapordaki eylem dugmeleri - kutu her cizildiginde yenileniyor,
        // dinleyici KAP uzerinde
        kutu.onclick = async e => {
            const d = e.target.closest('.dnDugme');
            if (!d) return;
            document.getElementById('denetimPencere').hidden = true;
            if (d.dataset.git === 'yinelenenler') {
                const { kopyaEkraniniAc } = await import('./kopyalar.js');
                await kopyaEkraniniAc();
            }
        };
    });

    document.getElementById('denetimKapat')?.addEventListener('click', () => {
        document.getElementById('denetimPencere').hidden = true;
    });

    document.getElementById('ayOnaylariGeri')?.addEventListener('click', async () => {
        const n = await onaylariGeriGetir();
        bildir(n ? `${n} onay sorusu geri getirildi` : c('kapatilmisOnaySorusuYok'));
    });

    document.getElementById('ayAyarSifirla')?.addEventListener('click', async () => {
        if (!await onaySor({
            baslik: c('ayarlariSifirlaBd'),
            metin: c('tumGorunumVeDavranisAyarlariVarsayilana') +
                   c('kartlarinizaDokunulmaz'),
            evet: c('sifirla')
        })) return;

        try {
            await ayarlariSifirla();
            const { yenileVeBildir } = await import('./arayuz.js');
            yenileVeBildir(c('ayarlarSifirlandi'), 4000);
        } catch (e) {
            console.log('[WSD] ayarlar sifirlanamadi:', e);
            bildir(c('sifirlanamadi'));
        }
    });

    document.getElementById('ayHepsiniSil')?.addEventListener('click', async () => {
        // IKI KADEMELI onay: bu islem geri alinamiyor ve cop kutusuna
        // da dusmuyor. Once uyari, sonra "SIL" yazdirma.
        if (!await onaySor({
            baslik: c('tumVerileriSilBd'),
            metin: c('butunGruplarKartlarGorsellerNotlarVe') +
                   c('kaliciSilinecekCopeGitmez'),
            evet: c('devam'), tehlikeli: true
        })) return;

        const { metinSor } = await import('./onay.js');
        const dogrulama = await metinSor({
            baslik: c('eminMisiniz'),
            metin: c('onaylamakIcinSilYazin'),
            evet: c('sil')
        });
        // Buyutme ARAYUZ DILINE gore: sabit 'tr' kullaniliyordu ve Turkce
        // kuralinda i -> I degil I-noktali oldugu icin Ispanyolca "eliminar",
        // Portekizce "excluir" onayi hic gecmiyordu
        const dil = chrome.i18n.getUILanguage();
        const buyut = t => String(t || '').trim().toLocaleUpperCase(dil);
        if (!dogrulama || buyut(dogrulama) !== buyut(c('silOnayKelimesi'))) {
            return bildir(c('iptalEdildi'));
        }

        const pencere = document.getElementById('ilerlemePencere');
        try {
            document.getElementById('ilerlemeBaslik').textContent = 'Veriler Siliniyor';
            pencere.hidden = false;
            document.getElementById('perde')?.classList.add('acik');
            ilerlemeCiz({ asama: 'siliniyor', yapilan: 0, toplam: 0, ad: '' });

            // Bekleyen yakalamalari ONCE iptal et: kuyruk calismaya devam
            // edip silinen kartlar icin sekme acmasin ve gorsel yazmasin
            try {
                await chrome.runtime.sendMessage({ hedef: 'arkaplan', tur: 'kuyrugaTemizle' });
            } catch (hata) { /* isci uyaniyor olabilir - silme yine de surer */ }

            // Yanlislikla silmeye karsi yapiyi sakla (gorseller haric)
            await silmeYedegiAl();

            const s = await herSeyiSil(ilerlemeCiz);
            ilerlemeCiz({ asama: 'bitti', yapilan: 1, toplam: 1, ad: '' });

            const { yenileVeBildir } = await import('./arayuz.js');
            yenileVeBildir(c('nGrupNKartSilindi', s.grup, s.kart));
        } catch (e) {
            pencere.hidden = true;
            document.getElementById('perde')?.classList.remove('acik');
            console.log('[WSD] veriler silinemedi:', e);
            bildir(c('silinemedi'));
        }
    });

    document.getElementById('ayTemizle')?.addEventListener('click', async () => {
        const s = await oksuzleriTemizle();
        if (s.iptal) return bildir(c('temizlikAtlandi'));
        // Tablo yeniden cizilmezse silinen veri ekranda durmaya devam
        // ediyor ve ancak sayfa yenilenince guncelleniyordu.
        await depoDurumunuCiz();
        if (!s.gorsel && !s.kayit) return bildir(c('temizlenecekVeriYok'));
        const kazanc = s.bayt / 1048576;
        bildir(c('nGorselTemizlendi', s.gorsel) +
               (kazanc >= 0.05 ? ` (${kazanc.toFixed(1)} MB)` : ''));
    });
}

function grupGosterimSegmenti() {
    for (const b of document.querySelectorAll('#ayGrupGosterim .segBtn')) {
        b.addEventListener('click', async () => {
            gorunumuUygula(await ayarYaz({ grupGosterim: b.dataset.deger }));
        });
    }
    // ARAYUZ MODU (1.6.1, deneysel): Basit | Gelismis
    for (const b of document.querySelectorAll('#ayArayuzModu .segBtn')) {
        b.addEventListener('click', async () => {
            const { moduDegistir } = await import('./basitmod.js');
            gorunumuUygula(await moduDegistir(b.dataset.deger === 'basit'));
            document.dispatchEvent(new CustomEvent('wsd-ayar-tazele'));
        });
    }
    // HAZIR DUZENLER (1.7.0): Basit'te butun sayfalarin ayari yazilir;
    // Gelismis'te yalniz Ana Sayfa'nin duzeni (anaDuzen) - gruplar degismez
    for (const b of document.querySelectorAll('#ayHazirDuzen .duzenKart')) {
        b.addEventListener('click', async () => {
            const { HAZIR_DUZENLER } = await import('./basitmod.js');
            const ad = b.dataset.duzen;
            if ((await ayarlariAl()).basitMod === true) {
                const d = HAZIR_DUZENLER[ad];
                if (!d) return;
                gorunumuUygula(await ayarYaz(d));
            } else {
                gorunumuUygula(await ayarYaz({ anaDuzen: HAZIR_DUZENLER[ad] ? ad : 'yok' }));
                // Sonucu gorsun: baska bir gruptaysa Ana Sayfa'ya gec
                const { kokKlasoruAl } = await import('./yerimi.js');
                const { grubuAc, aktifGrup } = await import('./cizim.js');
                const kok = await kokKlasoruAl();
                if (ad !== 'normal' && aktifGrup() !== kok) await grubuAc(kok);
            }
            document.dispatchEvent(new CustomEvent('wsd-ayar-tazele'));
        });
    }
    for (const b of document.querySelectorAll('#ayKartSekli .sekilKart')) {
        b.addEventListener('click', async () => gorunumuUygula(await ayarYaz({ kartSekli: b.dataset.sekil })));
    }
    ayarlariAl().then(a => { hazirDuzeniGoster(a); anaDuzenSatirlari(a); }).catch(() => {});
    document.getElementById('ayAnaLogoKoy')?.addEventListener('click', async () => {
        const { kokKlasoruAl } = await import('./yerimi.js');
        const { grubaLogoKoy } = await import('./basitmod.js');
        grubaLogoKoy(await kokKlasoruAl());
    });
    document.getElementById('ayHazirBoyut')?.addEventListener('change', async e => {
        const { HAZIR_BOYUTLAR } = await import('./basitmod.js');
        const d = HAZIR_BOYUTLAR[e.target.value];
        if (!d) return;
        gorunumuUygula(await ayarYaz(d));
        document.dispatchEvent(new CustomEvent('wsd-ayar-tazele'));
    });
    document.getElementById('ayLogoKoy')?.addEventListener('click', async () => {
        const { grubaLogoKoy } = await import('./basitmod.js');
        grubaLogoKoy();
    });
    // MENU KONUMU (1.5.9): Normal | Kosede - ayar adi seritUstte (true = kose)
    for (const b of document.querySelectorAll('#ayMenuKonumu .segBtn')) {
        b.addEventListener('click', async () => {
            gorunumuUygula(await ayarYaz({ seritUstte: b.dataset.deger === 'kose' }));
        });
    }
}

/** Ana Sayfa duzeni secilmemisse boyut/logo satirlari gizli */
function anaDuzenSatirlari(a) {
    const acik = !!a && !!a.anaDuzen && a.anaDuzen !== 'yok';
    for (const s of document.querySelectorAll('.anaDuzenSatiri')) s.hidden = !acik;
}

/** Kart Sekli (1.7.5): Basit'te ayarlarin basinda, Gelismis'te Kartlar'da */
function kartSekliniGoster(a) {
    const blok = document.getElementById('kartSekliBlogu');
    const yer = document.getElementById(a.basitMod === true ? 'ustDuzenYeri' : 'kartSekliYeri');
    if (blok && yer && blok.parentElement !== yer) yer.appendChild(blok);
    const secili = ['kare', 'daire'].includes(a.kartSekli) ? a.kartSekli : 'yuvarlak';
    for (const b of document.querySelectorAll('#ayKartSekli .sekilKart')) {
        b.classList.toggle('secili', b.dataset.sekil === secili);
        b.setAttribute('aria-pressed', String(b.dataset.sekil === secili));
    }
}

/** Duzen blogu: Basit'te ayarlarin basinda, Gelismis'te Ana Sayfa bolumunde */
function duzenYeriniAyarla(a) {
    const blok = document.getElementById('duzenBlogu');
    const yer = document.getElementById(a && a.basitMod === true ? 'ustDuzenYeri' : 'anaDuzenYeri');
    if (blok && yer && blok.parentElement !== yer) yer.appendChild(blok);
}

async function hazirDuzeniGoster(a) {
    if (!a) return;
    duzenYeriniAyarla(a);
    const { hazirDuzenAdi, HAZIR_DUZENLER } = await import('./basitmod.js');
    // Basit: ayarlar hangi duzene uyuyor; Gelismis: Ana Sayfa'nin duzeni
    const ad = a.basitMod === true ? hazirDuzenAdi(a) : (HAZIR_DUZENLER[a.anaDuzen] ? a.anaDuzen : 'normal');
    for (const b of document.querySelectorAll('#ayHazirDuzen .duzenKart')) b.classList.toggle('secili', b.dataset.duzen === ad);
}

function yontemSegmentiniKur() {
    for (const b of document.querySelectorAll('#ayYontemSegment .segBtn')) {
        b.addEventListener('click', async () => {
            gorunumuUygula(await ayarYaz({ filtreYontemi: b.dataset.deger }));
        });
    }
}

function duvarAraclariniKur() {
    const secici = document.getElementById('ayDuvarSecici');

    // Onizlemeye tiklamak dosya seciciyi aciyor
    document.getElementById('ayDuvarOnizleme')
        ?.addEventListener('click', () => secici?.click());

    document.getElementById('ayDuvarSil')?.addEventListener('click', async () => {
        gorunumuUygula(await ayarYaz({ duvarGorsel: null, duvarHazir: null }));
    });

    // Hazir duvar kagidi secimi (1.6.1): kendi resmi varsa onun yerine gecer
    document.getElementById('ayDuvarHazir')?.addEventListener('click', async e => {
        const b = e.target.closest('.duvarHazir');
        if (!b) return;
        const yeni = await ayarYaz({ duvarHazir: b.dataset.hazir || null, duvarGorsel: null, duvarAcik: true });
        document.getElementById('ayDuvar').checked = true;
        gorunumuUygula(yeni);
    });

    secici?.addEventListener('change', async e => {
        const dosya = e.target.files && e.target.files[0];
        e.target.value = '';
        if (!dosya) return;
        try {
            // KUCULTME YOK: kullanici ne sectiyse o kalir. Depoda
            // `unlimitedStorage` var, boyut kaygisi yok.
            const veri = await dosyayiOku(dosya);

            const yeni = await ayarYaz({ duvarGorsel: veri, duvarAcik: true });
            document.getElementById('ayDuvar').checked = true;

            // Onizlemeyi ve sayfayi ayni anda tazele
            gorunumuUygula(yeni);
        } catch (err) {
            console.log('[WSD] duvar kagidi uygulanamadi:', err);
        }
    });
}

function dosyayiOku(dosya) {
    return new Promise((coz, red) => {
        const o = new FileReader();
        o.onload  = () => coz(o.result);
        o.onerror = () => red(new Error('okunamadi'));
        o.readAsDataURL(dosya);
    });
}


/** '#rrggbb' + yuzde -> 'rgba(r, g, b, a)' */
/** Panelde kisa uyari - bildirim seridini kullaniyor. */
function uyar(metin) {
    const b = document.getElementById('bildirim');
    if (!b) return;
    b.textContent = metin;
    b.classList.add('gorunur');
    setTimeout(() => b.classList.remove('gorunur'), 3000);
}

/** Rengi verilen yuzde kadar aciyor - hover/vurgu tonlari icin. */
function acikTon(hex, yuzde) {
    const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(String(hex).trim());
    if (!m) return hex;
    const [r, g, b] = m.slice(1).map(h => parseInt(h, 16));
    const ac = v => Math.round(v + (255 - v) * (yuzde / 100));
    return '#' + [ac(r), ac(g), ac(b)].map(v => v.toString(16).padStart(2, '0')).join('');
}

function koyuTon(hex, yuzde) {
    const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(String(hex).trim());
    if (!m) return hex;
    return '#' + m.slice(1).map(h => Math.round(parseInt(h, 16) * (1 - yuzde / 100))
        .toString(16).padStart(2, '0')).join('');
}

function rgba(hex, yuzde) {
    const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(String(hex).trim());
    if (!m) return hex;
    const [r, g, b] = m.slice(1).map(h => parseInt(h, 16));
    return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(100, yuzde)) / 100})`;
}

function ciktiTazele(id) {
    const tanim = CIKTILAR[id];
    if (!tanim) return;
    const el  = document.getElementById(id);
    const hedef = document.getElementById(tanim[0]);
    if (el && hedef) hedef.textContent = tanim[1](+el.value);
}

/* ACILIS GRUBU (1.5.8): secenek listesi gruplarla doluyor. Kutu her
   acilisinda (odak) tazelenir - grup eklenip silinince liste guncel kalsin. */
async function acilisGrubuListesi() {
    const kutu = document.getElementById('ayAcilisGrubu');
    if (!kutu) return;
    // Ana Sayfa klasorleri (1.7.0) grup degil: listede yok
    const { seritGruplariAl } = await import('./yerimi.js');
    const ayar = await ayarlariAl();
    const secili = ayar.acilisGrubu || (ayar.grubuHatirla === false ? 'ilk' : 'son');
    const gruplar = await seritGruplariAl().catch(() => []);
    for (const o of [...kutu.querySelectorAll('option[data-grup]')]) o.remove();
    for (const g of gruplar) {
        const o = document.createElement('option');
        o.value = g.id; o.dataset.grup = '1';
        o.textContent = g.baslik || g.title || '';
        kutu.appendChild(o);
    }
    // Listede olmayan ama YASAYAN bir klasor (alt klasore tasinmis grup)
    // seciliyse adiyla gosterilir - yeni sekme gercekten orada aciliyor.
    // Silinmisse ya da gizli Ana Sayfa ise acilis zaten "son"a duser.
    if (![...kutu.options].some(o => o.value === secili) && secili !== 'son' && secili !== 'ilk') {
        try {
            const { kokKlasoruAl } = await import('./yerimi.js');
            const [d] = await chrome.bookmarks.get(secili);
            if (d && !d.url && d.id !== await kokKlasoruAl()) {
                const o = document.createElement('option');
                o.value = d.id; o.dataset.grup = '1';
                o.textContent = d.title || '';
                kutu.appendChild(o);
            }
        } catch (e) { /* silinmis */ }
    }
    kutu.value = [...kutu.options].some(o => o.value === secili) ? secili : 'son';
}
