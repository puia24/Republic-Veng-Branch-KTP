import React from 'react';
import { ArrowLeft, Calendar } from 'lucide-react';

interface AboutViewProps {
  onBack: () => void;
}

const OFFICIAL_KTP_LOGO = '/assets/aistudio/KTP_LOGO_RGB_353e1be9.png';

export const AboutView: React.FC<AboutViewProps> = ({ onBack }) => {
  return (
    <div className="space-y-6 max-w-4xl mx-auto min-w-0">
      <div>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-hairline bg-surface text-ink text-xs sm:text-sm font-semibold hover:bg-subtle transition-colors min-h-[40px]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Home</span>
        </button>
      </div>

      <article className="bg-surface border border-hairline rounded-2xl p-5 sm:p-7 md:p-9 shadow-[0_1px_3px_rgba(0,0,0,0.04)] space-y-6">
        <header className="flex flex-col sm:flex-row sm:items-center gap-4 pb-6 border-b border-divider">
          <img
            src={OFFICIAL_KTP_LOGO}
            alt="Official Kristian Thalai Pawl Logo"
            referrerPolicy="no-referrer"
            className="w-16 h-16 object-contain shrink-0"
          />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-accent-soft inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" />
              <span>Branch Din Kum : 1964</span>
            </p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold text-ink">
              REPUBLIC VENG BRANCH CHANCHIN
            </h1>
          </div>
        </header>

        <section className="space-y-4 text-sm sm:text-base text-ink leading-relaxed">
          <h2 className="text-lg font-bold text-accent">
            Republic Veng lo pian dan:
          </h2>
          <p>
            Kum 1890-a British sipaiten Aizawl khua an thut atanga hun rei tak chhung chu tuna Tuikhuahtlang leh Republic Veng pangpêr hi ngaw dur khup mai a ni thin a. Sikulpuikawn atanga Venghlui panna tura kawngtum erawh a hming chauhin a awm phei raih a. Chutianga kum tam tak a awm hnu chuan mi thenkhatin ramhnuai ngaw karah chuan in an sa ta a, in thum emaw lek an ni a. Chumi hnuah chuan in ruk emaw velin an rawn belh leh ta a ni.
          </p>
          <p>
            Kum 1951, January ni 26, India Republic Day ni tak hian Sikulpuikawn leh Dak Inpui inkar chhuah lampang hi motor kawng, Jeep road turin veng tinin chan insem theuhvin an lai ta mup mup a. Tichuan, he kawng hi Republic Day ni taka laih a nih avangin, Republic Road tih a lo ni ta a ni.
          </p>
          <p>
            Kum 1952-a District Council kuta, British sawrkarin Aizawla inhmun pek theihna a hlan takah chuan, District Council-ten in hmun an sem ta ur ur a. Republic Road kam velah pawh In hmun eng emaw zat pek a ni a. Chu’ng in ding ho zinga Mission veng dep lama awmte chu Mission Veng thlazar hnuaiah an awm a, Venghlui lama awm chu Venghlui thlazar hnuaiah an awm mai a ni. Kum 1963 tawp lamah District Council-in V.C neih a lo phal sak leh ta bawk a. Tichuan, V.C thlanna tur atan Electoral Roll thliar fel turin Pu Aizika inah veng chhung paho an kal khawm ve ta tak tak a. An veng hming tur pawh an ngaihtuah ta nghal a. Kum 5 kal taa lo ding tawh YMA te hming inchhalna, ‘Republic Veng’ tih chu tha an ti hlawm a. Tichuan, veng hmingah ‘Republic Veng’ tiin, Sawrkarah pawh an lo inziak lut ta a ni.
          </p>
        </section>

        <section className="space-y-4 pt-4 border-t border-divider text-sm sm:text-base text-ink leading-relaxed">
          <h2 className="text-lg font-bold text-accent">
            Kohhran leh KTP:
          </h2>
          <p>
            In leh mi an lo pun tâk zelah chuan, khawtlang leh Kohhran thila Mission veng leh Venghlui pan darh ngawt lova hlawm khata awm duhna rilru a lo piang tan a. Kum 1963, January Ni 26 (Republic Day) atangin Inrinni zan apiangin Pu F. Lalhulha (Pu F. Khawpuimawia pa) te inah a huhovin Pathian biak inkhawm an nei ve ta rawih a.
          </p>
          <p>
            Rei lo teah Inrinni zan chauhva inkhawm chu an tawng khawp lo tan a. Biak In neih a, Kohhran han din ve chu an chak ta hle a. Amaherawhchu, veng chhung hmun lailiah Biak In hmun tur remchang a awm mai si lo va. Chuvang chuan veng mawng ramhnuai (tuna Biak In awmna) chu an han dil ve ta ngawt a. Tichuan, kum tawp lamah chuan Biak In sakna tur tuakin kawng hrang hrangin tan an han la ta a.
          </p>
          <p>
            Kum 1964, January ni 26 (Pathianni) zanah Primary school sak that zawh hlim chu inkhawm nan hman tan a ni a. Venghlui Kohhran Zaipawlte thiam takin an rawn zai a ni. Tichuan, Sunday School te nei chhovin, an Kohhran chho ve ta viau a ni.
          </p>
          <p>
            Kum 1964 April thla khan mi thahnem ngai thenkhat te inhmu khawmin KTP din dan tur an rel a. Member pawh 48 vel awm thei turah an inngai a. Tichuan, May ni 24, 1964 (Pathianni) chawhma inkhawm banah hruaitu hmasa ber thlanna hun an nei a. Chu’ng an thlan chhuahte chu heng mite hi an ni.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
            <div className="rounded-xl bg-subtle border border-hairline p-4 space-y-1.5 text-sm">
              <h3 className="text-xs font-bold uppercase tracking-wide text-accent-soft mb-2">
                Hruaitu Hmasa Berte (1964)
              </h3>
              <p><strong className="text-ink">Leader :</strong> Pu T.Romana</p>
              <p><strong className="text-ink">Asst. Leader :</strong> Tv. Lalpianga</p>
              <p><strong className="text-ink">Secretary :</strong> Tv. H. Zakhawla</p>
              <p><strong className="text-ink">Asst. Secretary :</strong> Pu Lalnghaka</p>
              <p><strong className="text-ink">Treasurer :</strong> Pu L. Biakchhunga</p>
            </div>

            <div className="rounded-xl bg-subtle border border-hairline p-4 space-y-1.5 text-sm">
              <h3 className="text-xs font-bold uppercase tracking-wide text-accent-soft mb-2">
                Office Bearer te hian Committee member atan heng mite hi an ruat nghal
              </h3>
              <p>1. Pu Nundanga Sailo</p>
              <p>2. Tv. Ngamliana</p>
              <p>3. Tv. Satinmana</p>
              <p>5. Nl. Lallawmi</p>
              <p>4. Tv. Lalpara</p>
              <p>6. Nl. Hmingthanngili</p>
              <p className="pt-1 font-medium">
                Kohhran Committee aiawh - Pu H. Denghlira
              </p>
            </div>
          </div>

          <p>
            “Chawlhni chhunah tawngtai inkhawm neih ni ve tawh se,” tia an rel angin May 31, 1964-ah Pu T. Romana inah Tawngtai Inkhawm neih tan a ni.
          </p>
          <p>
            Kum 1964 Bial Inkhawmpuiah khan Misson Veng Kohhran chuan Republic Veng chu Kohhran indang ni turin a dilsak tawh a. Bial Inkhawmpui chuan Presbytery-ah dilpuiin, Chhimphei Presbytery chuan an dil angin indan chu a phalsak a. Republic Veng Kohhran lo ding tur hi Mission Veng Kohhran leh Venghlui Kohhran Committee aiawh kalkhawmin a leilung put dan enin Mission Veng Kohhranin indan se thil awm tak niin an hria a. Tichuan ‘khawmpui hrang hrang a paltlang hnu, November ni 24, 1964-ah chuan Mission Veng Kohhran atangin kan Kohhran pawh a lo indang ta a ni. Mission Veng KTP ten Uain semna thleng (Tray) pahnihin indan min lawmpui a ni.
          </p>
          <p className="font-medium text-ink">
            Pathian hruainain kum 2024-ah Republic Veng Branch chuan kum 60 hmel a lo hmu a, May thla chhungin programme hrang hrang buatsaihin ruai nen ropui taka lawm a ni.
          </p>
        </section>
      </article>
    </div>
  );
};
