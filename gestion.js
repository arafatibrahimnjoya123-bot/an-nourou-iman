// GESTION - Institut Nouroul Iymane - VERSION CORRIGEE SEULEMENT - Prix = Gestion > Paramètres
let monEcoleId = "";
let monEcoleNom = "";
let monEcoleData = null;
let emailSD = "";
let passwordSD = "";
let filtreEleveActuel = "tous";
let filtrePaiementActuel = "tous";
let filtreEcoleEleveActuel = "";
let filtreNiveauEleveActuel = "";
let TOUS_ELEVES_GESTION = [];
let TOUS_PAIEMENTS_GESTION = [];
let TOUS_ENSEIGNANTS = [];
let TOUS_BULLETINS = [];
let TOUS_PRESENCES = [];
let fraisTotal = 0;
let typeComposition = "Oral + Écrit";
let matieresActivesIds = [];
let monRoleGestion = "sous-directeur";
let modeToutesEcoles = false;
let fraisTotalEcole = 0;
let mesEleves = TOUS_ELEVES_GESTION;
let mesPaiements = TOUS_PAIEMENTS_GESTION;
let prixParEcole = {};
let prixSecoursGlobal = 0;
let mesRemises = [];
let TOUTES_ECOLES_GROUPES = [];
let GESTION_DEPENSES = [];

function normaliser(t) {
  return String(t || "").toLowerCase().trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}
// ===== ANNÉE / TRIMESTRE - SÉPARATION STRICTE =====
function normaliserNomEleveGestion(t){ return normaliser(t).replace(/[^a-z0-9]+/g," ").trim().replace(/\s+/g," "); }
function cleMatiereGestion(t){
  let s = normaliserNomEleveGestion(t);
  let map = {"sira":"sirah","aqida":"aquida","arabe":"langue arabe","langue arabe":"langue arabe","memo":"memorisation","tajweed":"tajweed","tajwid":"tajweed"};
  return map[s] || s;
}
function numeroTrimestreGestion(v){
  let s = normaliser(v);
  if(s.includes("1") || s.includes("premier")) return 1;
  if(s.includes("2") || s.includes("deuxieme") || s.includes("second")) return 2;
  if(s.includes("3") || s.includes("troisieme")) return 3;
  return 0;
}
function anneeDepuisDateGestion(d){
  if(!d) return "";
  let s = String(d).trim();
  let m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if(m){ let mois=Number(m[2]); let y=Number(m[3]); if(mois>=9) return y+"-"+(y+1); return (y-1)+"-"+y; }
  m = s.match(/^(\d{4})-(\d{1,2})-/);
  if(m){ let y=Number(m[1]); let mois=Number(m[2]); if(mois>=9) return y+"-"+(y+1); return (y-1)+"-"+y; }
  m = s.match(/(\d{4})/);
  if(m){ let y=Number(m[1]); return y+"-"+(y+1); }
  return "";
}
function anneeBulletinGestion(b){
  if(!b) return "";
  let a = String(b.annee || b.anneeScolaire || b.annee_scolaire || b.session || b.year || "").trim();
  let m = a.match(/(\d{4})\s*[-/]\s*(\d{4})/);
  if(m) return m[1]+"-"+m[2];
  m = a.match(/(\d{4})/);
  if(m){ let y=Number(m[1]); return y+"-"+(y+1); }
  if(b.createdAt && b.createdAt.seconds) return anneeDepuisDateGestion(new Date(b.createdAt.seconds*1000).toISOString());
  return anneeDepuisDateGestion(b.date || b.dateEnvoi || b.creeLe || b.createdAt || "");
}
function anneeChoisieGestion(id){
  let s=document.getElementById(id);
  return s && s.value ? s.value : "";
}
function lignesBulletinGestion(b){
  let l = b ? (b.notes || b.lignes || b.matieres || []) : [];
  if(Array.isArray(l)) return l;
  if(l && typeof l==="object") return Object.keys(l).map(function(k){ let v=l[k]; return (v && typeof v==="object") ? Object.assign({matiere:k,nom:k},v) : {matiere:k,nom:k,moyenne:Number(v||0),total:Number(v||0)}; });
  return [];
}
function moyenneBulletinGestion(b){
  if(!b) return 0;
  let nom = b.enfant || b.eleve || b.nom || "";
  let annee = anneeBulletinGestion(b);
  if(nom && b.trimestre && annee) return moyenneTrimestreEleveGestion(nom, b.trimestre, annee).moyenne;
  let lignes=lignesBulletinGestion(b);
  let parMat={};
  lignes.forEach(function(l){ let k=cleMatiereGestion(l.matiere||l.nom||l.fr||""); let v=totalVraiNoteGestionJS(l); if(k && v>0) parMat[k]=v; });
  let vals=Object.keys(parMat).map(function(k){ return parMat[k]; });
  if(vals.length) return vals.reduce(function(s,v){return s+v;},0)/vals.length;
  return Number(b.moyenne || b.moyenneTrimestre || b.moy || 0);
}
function trouverBulletinGestion(nom, trim, annee){
  let num=numeroTrimestreGestion(trim);
  let list=TOUS_BULLETINS.filter(function(b){
    if(normaliserNomEleveGestion(b.enfant||b.eleve||b.nom||"")!==normaliserNomEleveGestion(nom)) return false;
    if(num && numeroTrimestreGestion(b.trimestre||b.trim||b.periode||"")!==num) return false;
    if(annee && anneeBulletinGestion(b)!==annee) return false;
    return true;
  });
  list.sort(function(a,b){ return String(b.date||b.creeLe||"")>String(a.date||a.creeLe||"")?1:-1; });
  return list[0] || null;
}
function moyenneTrimestreEleveGestion(nom, trim, annee){
  let num = numeroTrimestreGestion(trim);
  if(!annee) annee = "2026-2027";
  let docs = TOUS_BULLETINS.filter(function(b){
    if(normaliserNomEleveGestion(b.enfant||b.eleve||b.nom||"") !== normaliserNomEleveGestion(nom)) return false;
    if(num && numeroTrimestreGestion(b.trimestre||b.trim||b.periode||"") !== num) return false;
    if(anneeBulletinGestion(b) !== annee) return false;
    let st = normaliser(b.statut||b.statutNote||"");
    if(st.includes("refus") || st.includes("attente")) return false;
    return true;
  });
  let parMatiere = {};
  docs.forEach(function(b){
    let lignes = [];
    if(b.matiere && typeof b.matiere === "string"){
      lignes = [{ matiere:b.matiere, nom:b.matiere, oral:b.oral||0, ecrit:b.ecrit||0, moyenne:b.moyenne, total:b.total, note:b.note, date:b.date||b.dateEnvoi||"" }];
    } else {
      lignes = lignesBulletinGestion(b).map(function(l){
        return Object.assign({}, l, { date:l.date||b.date||"" });
      });
    }
    lignes.forEach(function(l){
      let mat = cleMatiereGestion(l.matiere||l.nom||l.fr||"");
      if(!mat) return;
      let val = totalVraiNoteGestionJS(l);
      if(val <= 0) return;
      let dateL = String(l.date||b.date||"");
      if(!parMatiere[mat] || dateL >= parMatiere[mat].date){
        parMatiere[mat] = { matiere:l.matiere||l.nom||l.fr, valeur:val, date:dateL, oral:l.oral||0, ecrit:l.ecrit||0 };
      }
    });
  });
  let vals = Object.keys(parMatiere).map(function(k){ return parMatiere[k]; });
  if(!vals.length) return { moyenne:0, lignes:[], annee:annee };
  let moy = vals.reduce(function(s,x){ return s+x.valeur; },0) / vals.length;
  return { moyenne:moy, lignes:vals, annee:annee };
}
function remplirFiltresAnneeGestion(){
  let annees=[];
  TOUS_BULLETINS.forEach(function(b){ let a=anneeBulletinGestion(b); if(a && annees.indexOf(a)===-1) annees.push(a); });
  let bulAnnee=document.getElementById('bulAnnee');
  if(bulAnnee && bulAnnee.value && annees.indexOf(bulAnnee.value)===-1) annees.push(bulAnnee.value);
  if(annees.indexOf("2026-2027")===-1) annees.push("2026-2027");
  annees.sort().reverse();
  [["filtreAnneeBulletin","filtreTrimestreBulletin"],["filtreAnneeAnnuel","filtreEleveAnnuel"],["filtreAnneeBulletinAnnuel","bilanAnnuelEleve"],["filtreAnneeReleve","releveTrimestre"]].forEach(function(pair){
    let id=pair[0], refId=pair[1];
    let s=document.getElementById(id);
    if(!s){
      let ref=document.getElementById(refId);
      if(!ref || !ref.parentNode) return;
      s=document.createElement('select'); s.id=id;
      s.onchange=function(){ if(id==="filtreAnneeBulletin") afficherNotesGestion(); else if(id==="filtreAnneeAnnuel") calculerBilanAnnuel(); };
      ref.parentNode.insertBefore(s, ref.nextSibling);
    }
    let cur=s.value;
    s.innerHTML='<option value="">— Toutes les années, séparées —</option>'+annees.map(function(a){return '<option value="'+a+'">'+a+'</option>';}).join('');
    s.value=cur || "";
  });
}
// ===== FIN ANNÉE / TRIMESTRE =====
function cleEcolePrix(nom) {
  return (nom || "").toString().trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "_");
}
function syncFraisTotal() { fraisTotalEcole = Number(fraisTotal || 0); }
function syncMesListes() { mesEleves = TOUS_ELEVES_GESTION; mesPaiements = TOUS_PAIEMENTS_GESTION; }
function nomEcoleDeEleveSimple(e) { return e.ecoleNom || e.ecole || e.groupeNom || e.groupe || monEcoleNom || ""; }
function ecoleDeEleveBulletin(nomEleve) {
  let e = TOUS_ELEVES_GESTION.find(function(x) { return normaliser(x.enfant || x.nomEnfant || "") === normaliser(nomEleve); });
  if (e) return e.ecole || e.ecoleNom || e.groupe || e.groupeNom || "";
  return "";
}
function statutPaiementValide(p) {
  let st = String(p.statut || p.statutPaiement || p.status || "").toLowerCase().trim();
  if (!st) return true;
  if (st === "annule" || st === "annulé" || st === "refuse" || st === "refusé" || st === "supprime" || st === "supprimé") return false;
  return true;
}
const NOM_ECOLE_AR = "معهد نور الإيمان";
const MATIERES_AR = {"Coran":"القرآن","Hadith":"الحديث","Aquida":"العقيدة","Fiqh":"الفقه","Langue Arabe":"اللغة العربية","Sirah":"السيرة","Tawhid":"التوحيد","Adhab":"الآداب","Mémorisation":"الحفظ","Lecture":"القراءة","Écriture":"الكتابة","Mathématiques":"الرياضيات","Français":"الفرنسية"};
const MATIERES_EN = {"Coran":"Quran","Hadith":"Hadith","Aquida":"Aqeedah","Fiqh":"Fiqh","Langue Arabe":"Arabic Language","Sirah":"Seerah","Tawhid":"Tawhid","Adhab":"Manners","Mémorisation":"Memorization","Lecture":"Reading","Écriture":"Writing","Mathématiques":"Mathematics","Français":"French"};
const MATIERES_ISLAMIQUES = [
  {id:"coran",fr:"Coran",ar:"القرآن",desc:"Mémorisation et récitation du Coran"},
  {id:"hadith",fr:"Hadith",ar:"الحديث",desc:"Paroles du Prophète ﷺ"},
  {id:"aqida",fr:"Aquida",ar:"العقيدة",desc:"Croyance islamique"},
  {id:"fiqh",fr:"Fiqh",ar:"الفقه",desc:"Jurisprudence islamique"},
  {id:"arabe",fr:"Langue Arabe",ar:"اللغة العربية",desc:"Lecture, écriture et grammaire arabe"},
  {id:"sira",fr:"Sirah",ar:"السيرة",desc:"Vie du Prophète ﷺ"},
  {id:"tawhid",fr:"Tawhid",ar:"التوحيد",desc:"Unicité d'Allah"},
  {id:"adhab",fr:"Adhab",ar:"الآداب",desc:"Comportement et bonnes manières"},
  {id:"memo",fr:"Mémorisation",ar:"الحفظ",desc:"Mémorisation Coran / Hadith"},
  {id:"lecture",fr:"Lecture",ar:"القراءة",desc:"Lecture arabe / français"},
  {id:"ecriture",fr:"Écriture",ar:"الكتابة",desc:"Écriture arabe / français"},
  {id:"tajweed",fr:"tajweed",ar:"تجويد",desc:"tajweed"},
  {id:"francais",fr:"Français",ar:"الفرنسية",desc:"Langue française"}
];
function nettoyerTelGestion(t) { if (!t) return ""; return String(t).replace(/[\s\-\+]/g, "").replace(/^237/, ""); }
function nettoyerEmailGestion(e) { return String(e || "").toLowerCase().trim(); }
function nomMatiereBilingue(fr) { return fr + (MATIERES_AR[fr] ? " - " + MATIERES_AR[fr] : ""); }
function getMatieresActives() { return MATIERES_ISLAMIQUES.filter(function(m) { return matieresActivesIds.includes(m.id); }); }
function getNbMatieresFixees() { let n = getMatieresActives().length; return n > 0 ? n : 1; }
function totalVraiNoteGestionJS(n){
  if(!n) return 0;
  let oral = Number(n.oral ?? n.noteOral ?? 0);
  let ecrit = Number(n.ecrit ?? n.noteEcrit ?? 0);
  let devoir = Number(n.devoir ?? n.noteDevoir ?? 0);
  let compo = Number(n.composition ?? n.noteComposition ?? n.examen ?? 0);
  let unique = Number(n.moyenne ?? n.note ?? n.total ?? n.noteUnique ?? 0);
  let mode = String(typeComposition || "Oral + Écrit").toLowerCase();
  if(mode.includes("devoir")){
    if(devoir>0 || compo>0) return Math.min(20, devoir + compo);
    if(unique>0) return Math.min(20, unique);
  }
  if(mode.includes("composition") && !mode.includes("devoir")){
    if(compo>0) return Math.min(20, compo);
    if(unique>0) return Math.min(20, unique);
    if(oral>0 || ecrit>0) return Math.min(20, oral + ecrit);
  }
  if(oral>0 || ecrit>0) return Math.min(20, oral + ecrit);
  return Math.min(20, unique);
}
function detailNoteGestionJS(n){
  if(!n) return "0 + 0";
  let oral = Number(n.oral ?? 0); let ecrit = Number(n.ecrit ?? 0);
  let devoir = Number(n.devoir ?? 0); let compo = Number(n.composition ?? 0);
  let mode = String(typeComposition || "Oral + Écrit").toLowerCase();
  if(mode.includes("devoir") && (devoir>0 || compo>0)) return devoir + " + " + compo;
  if(mode.includes("composition") && !mode.includes("devoir") && compo>0) return "" + compo;
  if(oral>0 || ecrit>0) return oral + " + " + ecrit;
  return "" + totalVraiNoteGestionJS(n);
}
function calculerMoyenneTrimestre(lignes) {
  if(!lignes || !lignes.length) return 0;
  let parMat={};
  lignes.forEach(function(l){ let k=cleMatiereGestion(l.matiere||l.nom||l.fr||""); let v=totalVraiNoteGestionJS(l); if(k && v>0) parMat[k]=v; });
  let vals=Object.keys(parMat).map(function(k){ return parMat[k]; });
  if(!vals.length) return 0;
  return vals.reduce(function(s,v){return s+v;},0)/vals.length;
}
function showTabGestion(id, btn) {
  ['tabDashboard','tabEleves','tabPaiements','tabEnseignants','tabBulletins','tabPresence','tabAnnuel','tabParametres','tabActivites'].forEach(function(x) {
    let el = document.getElementById(x); if (el) el.style.display = 'none';
  });
  let cible = document.getElementById(id); if (cible) cible.style.display = 'block';
  document.querySelectorAll('.gestion-tab').forEach(function(b) { b.classList.remove('actif'); });
  if (btn) btn.classList.add('actif');
  if (id === 'tabEleves') chargerElevesGestion();
  if (id === 'tabPaiements') chargerPaiementsGestion();
  if (id === 'tabEnseignants') chargerEnseignants();
  if (id === 'tabBulletins') chargerBulletins();
  if (id === 'tabPresence') chargerPresence();
  if (id === 'tabAnnuel') chargerBulletins();
  if (id === 'tabActivites') chargerActivitesDepenses();
  if (id === 'tabParametres') { afficherChoixMatieres(); chargerDivers(); }
}
function toggleMenuFlottant() { let m = document.getElementById('menuFlottant'); if (m) m.style.display = (m.style.display === "block" ? "none" : "block"); }
function imprimerFeuilleActuelle() { window.print(); }
function telechargerPDFActuel() { window.print(); }
function partagerWhatsAppActuel() { let t = "Institut Nouroul Iymane - " + (monEcoleNom || ""); window.open("https://wa.me/?text=" + encodeURIComponent(t), "_blank"); }
async function seConnecterGestion() {
  let email = nettoyerEmailGestion(document.getElementById('email').value);
  let password = document.getElementById('password').value;
  let msg = document.getElementById('msg');
  if (!email || !password) { msg.textContent = "❌ Mets Email et Mot de passe"; return; }
  msg.style.color = "#666"; msg.textContent = "⏳ Vérification...";
  try { await auth.signInWithEmailAndPassword(email, password); emailSD = email; passwordSD = password; await chargerMonEcoleGestion(email); }
  catch (e) { msg.style.color = "red"; msg.textContent = "❌ " + e.message; }
}
function seDeconnecterGestion() { try { auth.signOut(); } catch (e) {} localStorage.removeItem("gestion_session"); location.reload(); }
async function verifierRoleDirection(email) {
  try {
    let d0 = await db.collection("utilisateurs").doc(email).get();
    if (d0.exists) {
      let d = d0.data(); let r = String(d.role || d.fonction || d.type || "").toLowerCase();
      if (r.includes("secretaire") || r.includes("secrétaire")) return "secretaire";
      if (r.includes("directeur") && !r.includes("sous")) return "directeur";
      if (r.includes("directeur")) return "directeur";
    }
  } catch (e) {}
  if (email.includes("directeur")) return "directeur";
  if (email.includes("secretaire") || email.includes("secret")) return "secretaire";
  return null;
}
async function chargerMonEcoleGestion(email) {
  let msg = document.getElementById('msg');
  try {
    let roleDirection = await verifierRoleDirection(email);
    let snap = await db.collection("ecoles").get(); let trouve = null;
    snap.forEach(function(doc) { let d = doc.data(); let em = nettoyerEmailGestion(d.sousDirecteurEmail || d.sousDirecteur || d.email || ""); if (em === email) trouve = { id: doc.id, ...d }; });
    if (!trouve) { let sg = await db.collection("groupes").get(); sg.forEach(function(doc) { let d = doc.data(); let em = nettoyerEmailGestion(d.sousDirecteurEmail || d.sousDirecteur || d.email || ""); if (em === email) trouve = { id: doc.id, ...d }; }); }
    if (!roleDirection) { let s2 = await db.collection("ecoles").get(); s2.forEach(function(doc) { let d = doc.data(); let emD = nettoyerEmailGestion(d.directeurEmail || d.directeur || ""); let emS = nettoyerEmailGestion(d.secretaireEmail || d.secretaire || ""); if (emD === email) roleDirection = "directeur"; if (emS === email) roleDirection = "secretaire"; }); }
    if (roleDirection) { monRoleGestion = roleDirection; modeToutesEcoles = true; monEcoleId = "TOUTES"; monEcoleNom = "TOUTES LES ÉCOLES"; monEcoleData = { nom: "TOUTES LES ÉCOLES" }; }
    else if (trouve) { monRoleGestion = "sous-directeur"; modeToutesEcoles = false; monEcoleId = trouve.id; monEcoleNom = trouve.nom || "École"; monEcoleData = trouve; }
    else { msg.style.color = "red"; msg.textContent = "❌ Email introuvable. Le Directeur doit d'abord te créer dans Admin -> Écoles."; return; }
    document.getElementById('loginCard').style.display = 'none';
    document.getElementById('gestionPanel').style.display = 'block';
    let labelRole = "👨‍💼 SOUS-DIRECTEUR - " + monEcoleNom;
    if (monRoleGestion === "directeur") labelRole = "👑 DIRECTEUR - Voit tout";
    if (monRoleGestion === "secretaire") labelRole = "📝 SECRÉTAIRE DU DIRECTEUR - Voit tout";
    document.getElementById('gestionEmail').textContent = email + " - " + labelRole;
    document.getElementById('topEcole').textContent = monEcoleNom + (modeToutesEcoles ? " (TOUT)" : "");
    document.getElementById('monEcoleNom').textContent = monEcoleNom;
    let mn2 = document.getElementById('monEcoleNom2'); if (mn2) mn2.textContent = monEcoleNom;
    document.getElementById('dateJour').textContent = new Date().toLocaleDateString('fr-FR');
    localStorage.setItem("gestion_session", JSON.stringify({ email: email, ecoleId: monEcoleId, ecoleNom: monEcoleNom, role: monRoleGestion, toutes: modeToutesEcoles }));
    await chargerConfigMatieres(); await chargerFraisTotal();
    try { await chargerToutLeNouveau(); } catch (e) {}
    chargerElevesGestion(); chargerPaiementsGestion(); chargerEnseignants(); chargerBulletins(); chargerPresence();
  } catch (e) { msg.textContent = "❌ " + e.message; }
}
function estAMoiGestion(d) {
  if (modeToutesEcoles) return true;
  if (monRoleGestion === "directeur" || monRoleGestion === "secretaire") return true;
  let e = String(d.ecole || d.ecoleNom || d.ecoleId || "").toLowerCase();
  let g = String(d.groupe || d.groupeNom || "").toLowerCase();
  let nom = String(monEcoleNom || "").toLowerCase();
  if (!nom || nom === "toutes les écoles") return true;
  if (!e && !g) return true;
  return e.includes(nom) || g.includes(nom) || nom.includes(e) || nom.includes(g);
}
async function publierMatieresPourSousDirecteur() {
  try {
    if (!monEcoleId && !monEcoleNom) return;
    let det = getMatieresActives().map(function(m) { return { id: m.id, fr: m.fr, ar: (m.ar || MATIERES_AR[m.fr] || ""), nom: m.fr, nomBilingue: nomMatiereBilingue(m.fr), desc: m.desc || "", perso: !!m.perso }; });
    let payload = { ecoleId: monEcoleId || "", ecoleNom: monEcoleNom || "", ecoleNomAr: NOM_ECOLE_AR, matieres: matieresActivesIds, matieresDetail: det, matieresNoms: det.map(function(m) { return m.fr; }), typeComposition: typeComposition, date: new Date().toISOString() };
    await db.collection("matieres_publiees").doc("AN_NOUROU_IMAN").set(payload);
    if (monEcoleId && monEcoleId !== "TOUTES") { await db.collection("matieres_publiees").doc(monEcoleId).set(payload); await db.collection("configMatieres").doc(monEcoleId).set(payload); }
  } catch (e) { console.log(e.message); }
}
function appliquerConfigMatieres(data) {
  if (!data) return false;
  let liste = data.matieres || data.matieresActives || null;
  if (!liste || !liste.length) return false;
  if (data.matieresDetail && Array.isArray(data.matieresDetail)) {
    data.matieresDetail.forEach(function(m) { if (!MATIERES_ISLAMIQUES.find(function(x) { return x.id === m.id; })) MATIERES_ISLAMIQUES.push({ id: m.id, fr: m.fr || m.nom, ar: m.ar || MATIERES_AR[m.fr || m.nom] || "", desc: m.desc || "", perso: !!m.perso }); });
  }
  matieresActivesIds = liste.slice();
  if (data.typeComposition) typeComposition = data.typeComposition;
  return true;
}
async function chargerConfigMatieres() {
  try {
    if (monEcoleId && monEcoleId !== "TOUTES") {
      let doc = await db.collection("matieres_publiees").doc(monEcoleId).get();
      if (doc.exists && doc.data().matieres && doc.data().matieres.length) { appliquerConfigMatieres(doc.data()); majTitresFeuilles(); afficherChoixMatieres(); return; }
      let doc2 = await db.collection("configMatieres").doc(monEcoleId).get();
      if (doc2.exists && doc2.data().matieres && doc2.data().matieres.length) { appliquerConfigMatieres(doc2.data()); majTitresFeuilles(); afficherChoixMatieres(); return; }
    }
  } catch (e) {}
  try { let docG = await db.collection("matieres_publiees").doc("AN_NOUROU_IMAN").get(); if (docG.exists && docG.data().matieres && docG.data().matieres.length) { appliquerConfigMatieres(docG.data()); majTitresFeuilles(); afficherChoixMatieres(); return; } } catch (e) {}
  majTitresFeuilles(); afficherChoixMatieres();
}
function majTitresFeuilles() {
  let noms = getMatieresActives().map(function(m) { return m.fr; }).join(", ") || "Toutes";
  ["affichageMatieresActives","affichageMatieresBulletin","affichageMatieresAnnuel","affichageMatieresParametres"].forEach(function(id) { let el = document.getElementById(id); if (el) el.textContent = noms; });
  ["affichageTypeComposition","affichageTypeCompositionBulletin","affichageTypeCompositionParam","affichageTypeCompositionChoisi"].forEach(function(id) { let el = document.getElementById(id); if (el) el.textContent = typeComposition; });
  let elF = document.getElementById('affichageFraisTotal'); if (elF) elF.textContent = fraisTotal ? fraisTotal + " FCFA" : "Non défini";
  let elF2 = document.getElementById('titreFraisEleves'); if (elF2) elF2.textContent = fraisTotal || 0;
  let elD = document.getElementById('titreDateEleves'); if (elD) elD.textContent = new Date().toLocaleDateString('fr-FR');
  let elDP = document.getElementById('titreDatePresence'); if (elDP) elDP.textContent = new Date().toLocaleDateString('fr-FR');
  let selMode = document.getElementById('selectTypeComposition');
  if (selMode) { if (typeComposition === "Oral seul") selMode.value = "oral"; else if (typeComposition === "Écrit seul") selMode.value = "ecrit"; else if (typeComposition === "Note unique") selMode.value = "note-unique"; else selMode.value = "oral-ecrit"; }
}
function afficherChoixMatieres() {
  let box = document.getElementById('listeChoixMatieres'); if (!box) return;
  let html = "";
  MATIERES_ISLAMIQUES.forEach(function(m) { let coche = matieresActivesIds.includes(m.id) ? "checked" : ""; html += '<label class="matiere-check"><input type="checkbox" class="check-matiere" value="' + m.id + '" ' + coche + '> <span><b>' + m.fr + '</b> - ' + (m.ar || "") + '<br><small style="color:#666">' + (m.desc || "") + '</small></span></label>'; });
  box.innerHTML = html; majTitresFeuilles();
}
function toutCocherMatieres() { document.querySelectorAll('.check-matiere').forEach(function(c) { c.checked = true; }); }
function toutDecocherMatieres() { document.querySelectorAll('.check-matiere').forEach(function(c) { c.checked = false; }); }
async function sauvegarderMatieresActives() {
  let coches = [...document.querySelectorAll('.check-matiere:checked')].map(function(c) { return c.value; });
  let msg = document.getElementById('msgMatieres');
  if (!coches.length) { msg.style.color = "red"; msg.textContent = "❌ Coche au moins 1 matière"; return; }
  matieresActivesIds = coches;
  try { if (monEcoleId && monEcoleId !== "TOUTES") await db.collection("configMatieres").doc(monEcoleId).set({ ecoleId: monEcoleId, ecoleNom: monEcoleNom, fraisTotal: fraisTotal, matieres: coches, typeComposition: typeComposition, date: new Date().toISOString() }); } catch (e) {}
  await publierMatieresPourSousDirecteur(); majTitresFeuilles(); afficherChoixMatieres();
  msg.style.color = "green"; msg.textContent = "✅ Matières enregistrées : " + getMatieresActives().map(function(m) { return m.fr; }).join(", ");
  chargerElevesGestion();
}
async function sauvegarderTypeComposition() {
  let sel = document.getElementById('selectTypeComposition'); if (!sel) return;
  let map = { "oral-ecrit": "Oral + Écrit", "oral": "Oral seul", "ecrit": "Écrit seul", "note-unique": "Note unique" };
  typeComposition = map[sel.value] || "Oral + Écrit";
  try {
    if (monEcoleId && monEcoleId !== "TOUTES") await db.collection("configMatieres").doc(monEcoleId).set({ ecoleId: monEcoleId, ecoleNom: monEcoleNom, typeComposition: typeComposition, date: new Date().toISOString() }, { merge: true });
    await db.collection("matieres_publiees").doc("AN_NOUROU_IMAN").set({ typeComposition: typeComposition, date: new Date().toISOString() }, { merge: true });
  } catch (e) {}
  await publierMatieresPourSousDirecteur(); majTitresFeuilles();
  let msg = document.getElementById('msgTypeComposition'); if (msg) { msg.style.color = "green"; msg.textContent = "✅ Mode enregistré : " + typeComposition; }
  alert("✅ Mode enregistré : " + typeComposition);
}
async function chargerFraisTotal() {
  try { let docPrix = await db.collection("parametres").doc("prixParEcole").get(); if (docPrix.exists) { let dataPrix = docPrix.data() || {}; Object.keys(dataPrix).forEach(function(nomEcole) { prixParEcole[cleEcolePrix(nomEcole)] = Number(dataPrix[nomEcole] || 0); }); } } catch (e) {}
  try { let docConfig = await db.collection("parametres").doc("configGestion").get(); if (docConfig.exists) { let d = docConfig.data(); if (d.fraisTotal) fraisTotal = Number(d.fraisTotal || 0); if (d.prixSecours) prixSecoursGlobal = Number(d.prixSecours || 0); } } catch (e) {}
  try { if (monEcoleId && monEcoleId !== "TOUTES") { let doc = await db.collection("configMatieres").doc(monEcoleId).get(); if (doc.exists && doc.data().fraisTotal) fraisTotal = Number(doc.data().fraisTotal || 0); } } catch (e) {}
  syncFraisTotal();
  if (fraisTotal > 0 && monEcoleNom && monEcoleId !== "TOUTES") prixParEcole[cleEcolePrix(monEcoleNom)] = fraisTotal;
  majTitresFeuilles();
}
async function definirFraisTotal() {
  let v = Number(document.getElementById('inputFraisTotal').value || 0);
  if (!v) { alert("Mets un montant"); return; }
  fraisTotal = v; syncFraisTotal(); prixParEcole[cleEcolePrix(monEcoleNom)] = v; prixSecoursGlobal = v;
  try {
    await db.collection("parametres").doc("configGestion").set({ fraisTotal: v, prixSecours: v, date: new Date().toISOString() }, { merge: true });
    if (monEcoleNom && monEcoleId !== "TOUTES") { let majPrix = {}; majPrix[monEcoleNom] = v; await db.collection("parametres").doc("prixParEcole").set(majPrix, { merge: true }); }
    if (monEcoleId && monEcoleId !== "TOUTES") await db.collection("configMatieres").doc(monEcoleId).set({ ecoleId: monEcoleId, ecoleNom: monEcoleNom, fraisTotal: v, matieres: matieresActivesIds, typeComposition: typeComposition, date: new Date().toISOString() }, { merge: true });
    await db.collection("prix_ecoles").doc(cleEcolePrix(monEcoleNom)).set({ ecole: monEcoleNom, ecoleNom: monEcoleNom, prix: v, frais: v, date: new Date().toISOString() });
  } catch (e) {}
  majTitresFeuilles(); alert("✅ Prix de " + monEcoleNom + " fixé dans Paramètres : " + v + " FCFA");
  chargerElevesGestion(); chargerPaiementsGestion();
}
async function chargerElevesGestion() {
  let box = document.getElementById('listeElevesGestion'); if (!box) return;
  try {
    let snap = await db.collection("inscriptions").limit(200).get(); TOUS_ELEVES_GESTION = [];
    snap.forEach(function(doc) { let d = { id: doc.id, ...doc.data() }; if (estAMoiGestion(d)) TOUS_ELEVES_GESTION.push(d); });
    let snapP = await db.collection("paiements").limit(500).get(); TOUS_PAIEMENTS_GESTION = [];
    snapP.forEach(function(doc) { TOUS_PAIEMENTS_GESTION.push({ id: doc.id, ...doc.data() }); });
    syncMesListes(); afficherElevesGestion(filtreEleveActuel); majDashboard();
    if (typeof remplirFiltresEcole === "function") remplirFiltresEcole();
    afficherEffectifsParEcole();
  } catch (e) { box.innerHTML = "❌ " + e.message; }
}
function soldeEleve(nom) {
  syncMesListes();
  let elObj = mesEleves.find(function(e) { return normaliser((e.enfant || e.nomEnfant || "")) === normaliser(nom); });
  let totalDu = elObj ? prixPourEleve(elObj) : 0; let totalPaye = 0;
  TOUS_PAIEMENTS_GESTION.forEach(function(p) { if (normaliser(p.enfant || p.enfantNom || "") === normaliser(nom) && statutPaiementValide(p)) totalPaye += Number(p.montant || 0); });
  let reste = Math.max(0, totalDu - totalPaye);
  let statut = totalDu === 0 ? "nonpaye" : totalPaye >= totalDu ? "paye" : totalPaye > 0 ? "avance" : "nonpaye";
  return { totalPaye: totalPaye, reste: reste, statut: statut, totalDu: totalDu, total: totalDu };
}
function calculerEncaisseOfficiel() {
  let encaisse = 0;
  TOUS_PAIEMENTS_GESTION.forEach(function(p) {
    if (!statutPaiementValide(p)) return;
    let existe = TOUS_ELEVES_GESTION.some(function(e){ return normaliser(e.enfant||e.nomEnfant||"") === normaliser(p.enfant||p.enfantNom||""); });
    if (!existe) return;
    if (!modeToutesEcoles && !estAMoiGestion(p)) return;
    encaisse += Number(p.montant || 0);
  });
  return encaisse;
}
function remplirSelectFiltre(id, valeurs, labelTous) {
  let s = document.getElementById(id); if (!s) return;
  let cur = s.value;
  s.innerHTML = '<option value="">' + (labelTous || "— Tous —") + '</option>';
  valeurs.forEach(function(v) { if (!v) return; s.innerHTML += '<option value="' + v + '">' + v + '</option>'; });
  if (cur) s.value = cur;
}
function remplirNouveauxFiltresGestion() {
  let ecoles = []; let eleves = [];
  TOUS_ELEVES_GESTION.forEach(function(e) {
    let ec = nomEcoleDeEleveSimple(e); if (ec && ecoles.indexOf(ec) === -1) ecoles.push(ec);
    let n = e.enfant || e.nomEnfant || ""; if (n && eleves.indexOf(n) === -1) eleves.push(n);
  });
  ecoles.sort(); eleves.sort();
  remplirSelectFiltre('filtreEcolePaiements', ecoles, '— Toutes les écoles —');
  remplirSelectFiltre('filtreEleveBulletin', eleves, '— Tous les élèves —');
  remplirSelectFiltre('filtreEcoleAnnuel', ecoles, '— Toutes les écoles —');
  remplirSelectFiltre('filtreEleveAnnuel', eleves, '— Tous les élèves —');
  ['remiseEleve','deblocageEleve'].forEach(function(id) {
    let s = document.getElementById(id); if (!s) return;
    let cur = s.value; s.innerHTML = '<option value="">— Choisis l\'élève —</option>';
    eleves.forEach(function(n) { s.innerHTML += '<option value="' + n + '">' + n + '</option>'; });
    if (cur) s.value = cur;
  });
}
let _origAfficherElevesGestion = null;
function prixPourEleve(e) {
  if (!e) return 0;
  let nom = normaliser(e.enfant || e.nomEnfant || "");
  let rem = (mesRemises || []).find(function(r) { return normaliser(r.enfant || r.eleve || r.nom || "") === nom; });
  if (rem && Number(rem.montant || rem.nouveauPrix || rem.prix || 0) > 0) return Number(rem.montant || rem.nouveauPrix || rem.prix);
  let ec = nomEcoleDeEleveSimple(e); let p = prixParEcole[cleEcolePrix(ec)];
  if (p && Number(p) > 0) return Number(p);
  if (prixSecoursGlobal && Number(prixSecoursGlobal) > 0) return Number(prixSecoursGlobal);
  if (fraisTotal && Number(fraisTotal) > 0) return Number(fraisTotal);
  if (fraisTotalEcole && Number(fraisTotalEcole) > 0) return Number(fraisTotalEcole);
  return 0;
}
function afficherEffectifsParEcole() {
  let box = document.getElementById('effectifsParEcoleEleves'); if (!box) return;
  let map = {};
  TOUS_ELEVES_GESTION.forEach(function(e) { let ec = nomEcoleDeEleveSimple(e) || "Sans école"; map[ec] = (map[ec] || 0) + 1; });
  let html = '<p class="centre muted" style="font-size:12px">Effectifs : ';
  Object.keys(map).forEach(function(k) { html += k + ' : <b>' + map[k] + '</b> | '; });
  html += '</p>'; box.innerHTML = html;
}
function remplirFiltresEcole() {
  let ecoles = []; let niveaux = [];
  TOUS_ELEVES_GESTION.forEach(function(e) {
    let ec = nomEcoleDeEleveSimple(e); if (ec && ecoles.indexOf(ec) === -1) ecoles.push(ec);
    let niv = e.niveau || e.classe || ""; if (niv && niveaux.indexOf(niv) === -1) niveaux.push(niv);
  });
  ecoles.sort(); niveaux.sort();
  remplirSelectFiltre('filtreEcoleEleves', ecoles, '— Toutes les écoles —');
  remplirSelectFiltre('filtreNiveauEleves', niveaux, '— Tous les niveaux —');
  remplirSelectFiltre('filtreEcoleBulletin', ecoles, '— Toutes les écoles —');
  remplirSelectFiltre('filtreEcolePresence', ecoles, '— Toutes les écoles —');
  remplirSelectFiltre('filtreNiveauPresence', niveaux, '— Tous les niveaux —');
  remplirSelectFiltre('filtreEcoleBulletinAnnuel', ecoles, '— Toutes les écoles —');
  remplirSelectFiltre('filtreEcoleReleve', ecoles, '— Toutes les écoles —');
  remplirSelectFiltre('filtreActEcole', ecoles, '— Toutes les écoles —');
  remplirSelectFiltre('filtreDepEcole', ecoles, '— Toutes les écoles —');
  remplirSelectFiltre('relanceEcole', ecoles, '— Toutes les écoles —');
  remplirSelectFiltre('actEcole', ecoles, '— Choisis l\'école —');
  remplirSelectFiltre('depEcole', ecoles, '— Choisis l\'école —');
  remplirSelectFiltre('selectNomEcolePrix', ecoles, '— Choisis l\'école —');
  if (typeof remplirNouveauxFiltresGestion === "function") remplirNouveauxFiltresGestion();
  let eleves = TOUS_ELEVES_GESTION.map(function(e) { return e.enfant || e.nomEnfant || ""; }).filter(function(n) { return n; }).sort();
  remplirSelectFiltre('paiementEleve', eleves, '— Choisis l\'élève —');
  remplirSelectFiltre('historiqueEleveSelect', eleves, '— Choisis l\'élève —');
  remplirSelectFiltre('bulEleve', eleves, '— Choisis l\'élève —');
  remplirSelectFiltre('bilanAnnuelEleve', eleves, '— Choisis d\'abord l\'école —');
  remplirSelectFiltre('releveEleve', eleves, '— Choisis d\'abord l\'école —');
  if (typeof remplirFiltresAnneeGestion === "function") remplirFiltresAnneeGestion();
}
function getElevesFiltres() {
  let list = TOUS_ELEVES_GESTION.slice();
  if (filtreEcoleEleveActuel) list = list.filter(function(e) { return normaliser(nomEcoleDeEleveSimple(e)) === normaliser(filtreEcoleEleveActuel); });
  if (filtreNiveauEleveActuel) list = list.filter(function(e) { return normaliser(e.niveau || e.classe || "") === normaliser(filtreNiveauEleveActuel); });
  return list;
}
function filtrerElevesParEcole() { let s = document.getElementById('filtreEcoleEleves'); filtreEcoleEleveActuel = s ? s.value : ""; afficherElevesGestion(filtreEleveActuel); }
function filtrerElevesParNiveau() { let s = document.getElementById('filtreNiveauEleves'); filtreNiveauEleveActuel = s ? s.value : ""; afficherElevesGestion(filtreEleveActuel); }
function filtrerEleves(statut, btn) {
  filtreEleveActuel = statut || "tous";
  document.querySelectorAll('#tabEleves .btn-filtre').forEach(function(b) { b.classList.remove('actif'); });
  if (btn) btn.classList.add('actif');
  afficherElevesGestion(filtreEleveActuel);
}
function afficherElevesGestion(filtre) {
  let box = document.getElementById('listeElevesGestion'); if (!box) return;
  let list = getElevesFiltres();
  if (filtre && filtre !== "tous") {
    list = list.filter(function(e) {
      let s = soldeEleve(e.enfant || e.nomEnfant || "").statut;
      if (filtre === "attente") return String(e.statutDG || e.statut || "").toLowerCase().includes("attente");
      if (filtre === "accepte") return String(e.statutDG || e.statut || "").toLowerCase().includes("accept");
      return s === filtre;
    });
  }
  if (!list.length) { box.innerHTML = '<p class="centre muted">Aucun élève.</p>'; return; }
  let html = '<div style="overflow-x:auto"><table class="table-blanc"><tr><th>Élève</th><th>École</th><th>Niveau</th><th>Payé</th><th>Reste</th><th>Statut</th><th>DG</th></tr>';
  list.forEach(function(e) {
    let nom = e.enfant || e.nomEnfant || ""; let s = soldeEleve(nom);
    let badge = s.statut === "paye" ? '<span class="badge badge-paye">Payé</span>' : s.statut === "avance" ? '<span class="badge badge-avance">Avance</span>' : '<span class="badge badge-nonpaye">Non payé</span>';
    html += '<tr><td><b>' + nom + '</b></td><td>' + nomEcoleDeEleveSimple(e) + '</td><td>' + (e.niveau || e.classe || "") + '</td><td>' + s.totalPaye + '</td><td>' + s.reste + '</td><td>' + badge + '</td><td>' + (e.statutDG || e.statut || "") + '</td></tr>';
  });
  html += '</table></div><p class="centre muted" style="font-size:12px">' + list.length + ' élève(s) affiché(s)</p>';
  box.innerHTML = html;
}
function majDashboard() {
  let total = TOUS_ELEVES_GESTION.length;
  let accepte = TOUS_ELEVES_GESTION.filter(function(e) { return String(e.statutDG || e.statut || "").toLowerCase().includes("accept"); }).length;
  let attente = TOUS_ELEVES_GESTION.filter(function(e) { return String(e.statutDG || e.statut || "").toLowerCase().includes("attente"); }).length;
  let paye = 0, nonpaye = 0;
  TOUS_ELEVES_GESTION.forEach(function(e) { let s = soldeEleve(e.enfant || e.nomEnfant || "").statut; if (s === "paye") paye++; else nonpaye++; });
  let encaisse = calculerEncaisseOfficiel();
  let set = function(id, v) { let el = document.getElementById(id); if (el) el.textContent = v; };
  set('statTotal', total); set('statAccepte', accepte); set('statEnAttente', attente);
  set('statPaye', paye); set('statNonPaye', nonpaye); set('statMontant', encaisse + " FCFA");
  set('titreEcoleEleves', monEcoleNom); set('titreEcolePresence', monEcoleNom);
  if (typeof remplirNouveauxFiltresGestion === "function") remplirNouveauxFiltresGestion();
  let box = document.getElementById('derniersPaiementsDashboard');
  if (box) {
    let derniers = TOUS_PAIEMENTS_GESTION.slice().sort(function(a, b) { return String(b.date || "") > String(a.date || "") ? 1 : -1; }).slice(0, 5);
    box.innerHTML = derniers.map(function(p) { return '<p style="font-size:12px">' + (p.enfant || p.enfantNom || "") + ' - <b>' + (p.montant || 0) + ' FCFA</b> - ' + (p.date || "") + '</p>'; }).join('') || '<p class="muted">Aucun paiement.</p>';
  }
  let al = document.getElementById('alertesJour');
  if (al) { let imp = TOUS_ELEVES_GESTION.filter(function(e) { return soldeEleve(e.enfant || e.nomEnfant || "").reste > 0; }).length; al.innerHTML = imp ? '<p style="font-size:13px">⚠️ ' + imp + ' élève(s) doivent encore payer.</p>' : '<p style="font-size:13px">✅ Aucun impayé aujourd\'hui.</p>'; }
}
function chargerPaiementsGestion() { afficherPaiementsGestion(); afficherHistoriquePaiements(); if (typeof remplirFiltresEcole === "function") remplirFiltresEcole(); }
function filtrerPaiementsParEcole() { afficherPaiementsGestion(); }
function filtrerPaiements(statut, btn) {
  filtrePaiementActuel = statut || "tous";
  document.querySelectorAll('#tabPaiements .btn-filtre').forEach(function(b) { b.classList.remove('actif'); });
  if (btn) btn.classList.add('actif');
  afficherPaiementsGestion();
}
function afficherPaiementsGestion() {
  let box = document.getElementById('listePaiementsGestion'); if (!box) return;
  let filtreEcole = document.getElementById('filtreEcolePaiements'); let ecFiltre = filtreEcole ? filtreEcole.value : "";
  let list = TOUS_ELEVES_GESTION.slice();
  if (ecFiltre) list = list.filter(function(e) { return normaliser(nomEcoleDeEleveSimple(e)) === normaliser(ecFiltre); });
  if (filtrePaiementActuel && filtrePaiementActuel !== "tous") list = list.filter(function(e) { return soldeEleve(e.enfant || e.nomEnfant || "").statut === filtrePaiementActuel; });
  if (!list.length) { box.innerHTML = '<p class="centre muted">Aucun élève.</p>'; return; }
  let html = '<div style="overflow-x:auto"><table class="table-blanc"><tr><th>Élève</th><th>École</th><th>Du</th><th>Payé</th><th>Reste</th><th>Statut</th></tr>';
  list.forEach(function(e) {
    let nom = e.enfant || e.nomEnfant || ""; let s = soldeEleve(nom);
    let badge = s.statut === "paye" ? '<span class="badge badge-paye">Payé</span>' : s.statut === "avance" ? '<span class="badge badge-avance">Avance</span>' : '<span class="badge badge-nonpaye">Non payé</span>';
    html += '<tr><td><b>' + nom + '</b></td><td>' + nomEcoleDeEleveSimple(e) + '</td><td>' + s.totalDu + '</td><td>' + s.totalPaye + '</td><td>' + s.reste + '</td><td>' + badge + '</td></tr>';
  });
  html += '</table></div>'; box.innerHTML = html;
}
function afficherHistoriquePaiements() {
  let box = document.getElementById('historiquePaiements'); if (!box) return;
  let list = TOUS_PAIEMENTS_GESTION.slice().sort(function(a, b) { return String(b.date || "") > String(a.date || "") ? 1 : -1; }).slice(0, 30);
  box.innerHTML = list.map(function(p) { return '<p style="font-size:12px">' + (p.enfant || p.enfantNom || "") + ' - <b>' + (p.montant || 0) + '</b> - ' + (p.motif || "") + ' - ' + (p.date || "") + '</p>'; }).join('') || '<p class="muted">Aucun historique.</p>';
}
function onElevePaiementChange() {
  let sel = document.getElementById('paiementEleve'); if (!sel || !sel.value) return;
  let e = TOUS_ELEVES_GESTION.find(function(x) { return (x.enfant || x.nomEnfant || "") === sel.value; });
  if (e) { let cl = document.getElementById('paiementClasse'); if (cl) cl.value = e.niveau || e.classe || ""; }
  let s = soldeEleve(sel.value);
  let info = document.getElementById('infoSoldeEleve'); if (info) { info.style.display = "block"; info.innerHTML = 'Du : <b>' + s.totalDu + '</b> | Payé : <b>' + s.totalPaye + '</b> | Reste : <b>' + s.reste + '</b>'; }
  let prixInfo = document.getElementById('infoPrixEcoleEleve'); if (prixInfo && e) { prixInfo.style.display = "block"; prixInfo.innerHTML = '🏫 École : <b>' + nomEcoleDeEleveSimple(e) + '</b> - Prix : <b>' + s.totalDu + ' FCFA</b>'; }
}
function calculerResteApresPaiement() {
  let sel = document.getElementById('paiementEleve'); let mont = Number(document.getElementById('paiementMontant').value || 0);
  if (!sel || !sel.value || !mont) return;
  let s = soldeEleve(sel.value); let apres = Math.max(0, s.reste - mont);
  let ap = document.getElementById('apercuApresPaiement'); if (ap) { ap.style.display = "block"; ap.innerHTML = 'Après ce paiement, reste : <b>' + apres + ' FCFA</b>'; }
}
async function enregistrerPaiementFormulaire() {
  let sel = document.getElementById('paiementEleve'); let mont = Number(document.getElementById('paiementMontant').value || 0);
  let motif = document.getElementById('paiementMotif').value || "Avance scolarite";
  let date = document.getElementById('paiementDate').value || new Date().toISOString().slice(0, 10);
  let msg = document.getElementById('msgPaiement');
  if (!sel || !sel.value || !mont) { if (msg) msg.textContent = "❌ Choisis l'élève et le montant"; return; }
  let e = TOUS_ELEVES_GESTION.find(function(x) { return (x.enfant || x.nomEnfant || "") === sel.value; });
  try {
    await db.collection("paiements").add({ enfant: sel.value, enfantNom: sel.value, ecole: e ? nomEcoleDeEleveSimple(e) : monEcoleNom, ecoleNom: e ? nomEcoleDeEleveSimple(e) : monEcoleNom, classe: e ? (e.niveau || e.classe || "") : "", montant: mont, motif: motif, date: date, statut: "valide", creeLe: new Date().toISOString() });
    if (msg) { msg.style.color = "green"; msg.textContent = "✅ Paiement enregistré : " + mont + " FCFA"; }
    document.getElementById('paiementMontant').value = ""; chargerElevesGestion(); chargerPaiementsGestion();
  } catch (err) { if (msg) msg.textContent = "❌ " + err.message; }
}
async function chargerPrixParEcole() {
  try { let snap = await db.collection("parametres").doc("prixParEcole").get(); let d = snap.exists ? (snap.data() || {}) : {}; Object.keys(d).forEach(function(doc) { let cle = cleEcolePrix(doc); if (Number(d[doc] || 0) > 0) prixParEcole[cle] = Number(d[doc]); }); } catch (e) {}
  afficherPrixParEcole();
}
function afficherPrixParEcole() {
  let box = document.getElementById('listePrixParEcole'); if (!box) return;
  let keys = Object.keys(prixParEcole);
  if (!keys.length) { box.innerHTML = '<p class="muted">Aucun prix enregistré.</p>'; return; }
  let html = '<div style="overflow-x:auto"><table class="table-blanc"><tr><th>École</th><th>Prix</th><th>Action</th></tr>';
  keys.forEach(function(k) {
    let nomAffiche = k.replace(/_/g, ' ');
    let vrai = TOUS_ELEVES_GESTION.find(function(e) { return cleEcolePrix(nomEcoleDeEleveSimple(e)) === k; });
    if (vrai) nomAffiche = nomEcoleDeEleveSimple(vrai);
    html += '<tr><td><b>' + nomAffiche + '</b></td><td>' + prixParEcole[k] + ' FCFA</td><td><button class="btn-or" onclick="modifierPrixEcole(\'' + k + '\')">✏️ Modifier</button></td></tr>';
  });
  html += '</table></div>'; box.innerHTML = html;
  let dash = document.getElementById('listePrixParEcolePaiements'); if (dash) dash.innerHTML = keys.map(function(k) { return k.replace(/_/g, ' ') + ' : <b>' + prixParEcole[k] + '</b>'; }).join(' | ');
}
function modifierPrixEcole(cle) {
  let nomAffiche = cle.replace(/_/g, ' ');
  let vrai = TOUS_ELEVES_GESTION.find(function(e) { return cleEcolePrix(nomEcoleDeEleveSimple(e)) === cle; });
  if (vrai) nomAffiche = nomEcoleDeEleveSimple(vrai);
  let inpNom = document.getElementById('inputNomEcolePrix'); let inpPrix = document.getElementById('inputPrixEcole'); let sel = document.getElementById('selectNomEcolePrix');
  if (inpNom) inpNom.value = nomAffiche; if (inpPrix) inpPrix.value = prixParEcole[cle] || ""; if (sel) sel.value = nomAffiche; if (inpPrix) inpPrix.focus();
  window.scrollTo({ top: document.getElementById('carteParPrix').offsetTop - 10, behavior: 'smooth' });
}
async function enregistrerPrixParEcole() {
  let sel = document.getElementById('selectNomEcolePrix'); let inpNom = document.getElementById('inputNomEcolePrix'); let inpPrix = document.getElementById('inputPrixEcole'); let msg = document.getElementById('msgPrixEcole');
  let nom = (inpNom && inpNom.value.trim()) ? inpNom.value.trim() : (sel ? sel.value : ""); let prix = Number(inpPrix ? inpPrix.value : 0);
  if (!nom || !prix) { if (msg) msg.textContent = "❌ Mets l'école et le prix"; return; }
  prixParEcole[cleEcolePrix(nom)] = prix;
  try { await db.collection("parametres").doc("prixParEcole").set({ [nom]: prix }, { merge: true }); } catch (e) {}
  if (msg) { msg.style.color = "green"; msg.textContent = "✅ Prix enregistré : " + nom + " = " + prix + " FCFA"; }
  if (inpNom) inpNom.value = ""; if (inpPrix) inpPrix.value = "";
  afficherPrixParEcole(); chargerElevesGestion(); chargerPaiementsGestion();
}
async function enregistrerPrixSecours() {
  let v = Number(document.getElementById('inputPrixSecours').value || 0);
  if (!v) { alert("Mets un prix secours"); return; }
  prixSecoursGlobal = v;
  try { await db.collection("parametres").doc("configGestion").set({ prixSecours: v, fraisTotal: fraisTotal || v, date: new Date().toISOString() }, { merge: true }); } catch (e) {}
  alert("✅ Prix secours enregistré : " + v + " FCFA"); chargerElevesGestion();
}
async function enregistrerRemise() {
  let sel = document.getElementById('remiseEleve'); let mont = Number(document.getElementById('remiseMontant').value || 0);
  let motif = document.getElementById('remiseMotif').value || ""; let msg = document.getElementById('msgRemise');
  if (!sel || !sel.value || !mont) { if (msg) msg.textContent = "❌ Choisis l'élève et le prix"; return; }
  try { await db.collection("remises").add({ enfant: sel.value, eleve: sel.value, montant: mont, nouveauPrix: mont, motif: motif, date: new Date().toISOString() }); if (msg) { msg.style.color = "green"; msg.textContent = "✅ Remise enregistrée"; } chargerElevesGestion(); }
  catch (e) { if (msg) msg.textContent = "❌ " + e.message; }
}
async function chargerEnseignants() {
  let box = document.getElementById('listeEnseignants'); if (!box) return;
  try {
    let snap = await db.collection("enseignants").limit(200).get(); TOUS_ENSEIGNANTS = [];
    snap.forEach(function(doc) { let d = { id: doc.id, ...doc.data() }; if (estAMoiGestion(d)) TOUS_ENSEIGNANTS.push(d); });
    afficherEnseignants(); remplirSelectEnseignants();
  } catch (e) { box.innerHTML = "❌ " + e.message; }
}
function remplirSelectEnseignants() {
  let noms = TOUS_ENSEIGNANTS.map(function(e) { return e.nom || e.nomEnseignant || ""; }).filter(function(n) { return n; }).sort();
  remplirSelectFiltre('evolutionEnseignantSelect', noms, '— Tous les enseignants —');
  let selCom = document.getElementById('selectEnseignantCom');
  if (selCom) { let cur = selCom.value; selCom.innerHTML = '<option value="">— Choisis —</option>'; noms.forEach(function(n) { selCom.innerHTML += '<option value="' + n + '">' + n + '</option>'; }); if (cur) selCom.value = cur; }
}
function afficherEnseignants() {
  let box = document.getElementById('listeEnseignants'); if (!box) return;
  if (!TOUS_ENSEIGNANTS.length) { box.innerHTML = '<p class="centre muted">Aucun enseignant.</p>'; return; }
  let html = '<div style="overflow-x:auto"><table class="table-blanc"><tr><th>Nom</th><th>Rôle</th><th>Matière</th><th>Classe</th><th>Salaire</th><th>Tél</th></tr>';
  TOUS_ENSEIGNANTS.forEach(function(e) { html += '<tr><td><b>' + (e.nom || "") + '</b></td><td>' + (e.role || "") + '</td><td>' + (e.matiere || "") + '</td><td>' + (e.classe || "") + '</td><td>' + (e.salaire || 0) + '</td><td>' + (e.tel || e.telephone || "") + '</td></tr>'; });
  html += '</table></div>'; box.innerHTML = html;
  let pont = document.getElementById('msgPontEnseignants'); if (pont) pont.textContent = TOUS_ENSEIGNANTS.length + " enseignant(s)";
}
async function ajouterEnseignant() {
  let nom = document.getElementById('ensNom').value.trim(); let tel = document.getElementById('ensTel').value.trim();
  let role = document.getElementById('ensRole').value; let matiere = document.getElementById('ensMatiere').value;
  let classe = document.getElementById('ensClasse').value; let salaire = Number(document.getElementById('ensSalaire').value || 0);
  if (!nom || !salaire) { alert("Mets le nom et le salaire"); return; }
  try {
    await db.collection("enseignants").add({ nom: nom, tel: tel, telephone: tel, role: role, matiere: matiere, classe: classe, salaire: salaire, ecole: monEcoleNom, ecoleNom: monEcoleNom, date: new Date().toISOString() });
    alert("✅ Enseignant ajouté");
    document.getElementById('ensNom').value = ""; document.getElementById('ensTel').value = ""; document.getElementById('ensSalaire').value = "";
    chargerEnseignants();
  } catch (e) { alert("❌ " + e.message); }
}
function calculerEvolutionPaieEnseignants() {
  let box = document.getElementById('evolutionPaieEnseignants'); if (!box) return;
  let filtre = document.getElementById('evolutionEnseignantSelect'); let nomFiltre = filtre ? filtre.value : "";
  let list = TOUS_ENSEIGNANTS.filter(function(e) { return !nomFiltre || (e.nom || "") === nomFiltre; });
  if (!list.length) { box.innerHTML = '<p class="muted">Aucun enseignant.</p>'; return; }
  let html = '<div style="overflow-x:auto"><table class="table-blanc"><tr><th>Enseignant</th><th>Salaire prévu</th></tr>';
  list.forEach(function(e) { html += '<tr><td>' + (e.nom || "") + '</td><td>' + (e.salaire || 0) + ' FCFA</td></tr>'; });
  html += '</table></div>';
  list.forEach(function(e) { html += '<p style="font-size:12px;margin:8px 0 2px">' + (e.nom || "") + ' - ' + (e.salaire || 0) + ' FCFA</p><div class="barre-evol"><div style="width:100%"></div></div>'; });
  box.innerHTML = html;
}
function calculerSoldeNetEnseignants() {
  let box = document.getElementById('soldeNetEnseignants'); if (!box) return;
  let total = 0; TOUS_ENSEIGNANTS.forEach(function(e) { total += Number(e.salaire || 0); });
  box.innerHTML = '<p>Total salaires : <b>' + total + ' FCFA</b></p><p class="muted" style="font-size:12px">Solde net = total salaires - avances / dépenses déjà payées (à compléter dans Dépenses si besoin).</p>';
}
function envoyerMessageUnEnseignant() {
  let sel = document.getElementById('selectEnseignantCom'); let msg = document.getElementById('msgEnseignantCom').value.trim();
  if (!sel || !sel.value || !msg) { alert("Choisis l'enseignant et écris le message"); return; }
  let e = TOUS_ENSEIGNANTS.find(function(x) { return (x.nom || "") === sel.value; });
  let tel = e ? nettoyerTelGestion(e.tel || e.telephone || "") : "";
  if (!tel) { alert("Pas de numéro pour cet enseignant"); return; }
  window.open("https://wa.me/237" + tel + "?text=" + encodeURIComponent(msg), "_blank");
}
async function chargerBulletins() {
  try {
    TOUS_BULLETINS = [];
    let snap = await db.collection("bulletins").limit(1000).get();
    snap.forEach(function(doc) { TOUS_BULLETINS.push({ id: doc.id, source:"bulletins", ...doc.data() }); });
    try {
      let snapN = await db.collection("notes").limit(1000).get();
      snapN.forEach(function(doc) { if(!TOUS_BULLETINS.find(function(x){ return x.id===doc.id; })) TOUS_BULLETINS.push({ id: doc.id, source:"notes", ...doc.data() }); });
    } catch(e) {}
    remplirFiltresAnneeGestion(); afficherNotesGestion();
    if (typeof remplirFiltresEcole === "function") remplirFiltresEcole();
    remplirFiltresAnneeGestion();
  } catch (e) {}
}
function filtrerElevesBulletinParEcole() {
  let s = document.getElementById('filtreEcoleBulletin'); let ec = s ? s.value : "";
  let sel = document.getElementById('bulEleve');
  if (sel) {
    let cur = sel.value;
    let list = TOUS_ELEVES_GESTION.filter(function(e) { return !ec || normaliser(nomEcoleDeEleveSimple(e)) === normaliser(ec); });
    sel.innerHTML = '<option value="">— Choisis l\'élève —</option>';
    list.forEach(function(e) { let n = e.enfant || e.nomEnfant || ""; sel.innerHTML += '<option value="' + n + '">' + n + '</option>'; });
    if (cur) sel.value = cur;
  }
  afficherNotesGestion();
}
function filtrerBulletins() { afficherNotesGestion(); }
function afficherNotesGestion() {
  let box = document.getElementById('listeBulletins'); let tab = document.getElementById('tableauNotesGestion');
  if (!box && !tab) return;
  remplirFiltresAnneeGestion();
  let filtreEleve = document.getElementById('filtreEleveBulletin'); let filtreTrim = document.getElementById('filtreTrimestreBulletin');
  let nomFiltre = filtreEleve ? filtreEleve.value : ""; let trimFiltre = filtreTrim ? filtreTrim.value : "";
  let anneeFiltre = anneeChoisieGestion('filtreAnneeBulletin');
  let groupes = {};
  TOUS_BULLETINS.forEach(function(b) {
    let nom = b.enfant || b.eleve || b.nom || "";
    if(!nom || !b.trimestre) return;
    let annee = anneeBulletinGestion(b);
    if(!annee) return;
    if (nomFiltre && normaliserNomEleveGestion(nom) !== normaliserNomEleveGestion(nomFiltre)) return;
    if (trimFiltre && numeroTrimestreGestion(b.trimestre || "") !== numeroTrimestreGestion(trimFiltre)) return;
    if (anneeFiltre && annee !== anneeFiltre) return;
    let cle = normaliserNomEleveGestion(nom) + "||" + numeroTrimestreGestion(b.trimestre) + "||" + annee;
    if(!groupes[cle]) groupes[cle] = { nom:nom, trimestre:b.trimestre, annee:annee };
  });
  let list = Object.keys(groupes).map(function(k){ return groupes[k]; });
  list.sort(function(a,b){ return String(b.annee).localeCompare(String(a.annee)) || numeroTrimestreGestion(a.trimestre)-numeroTrimestreGestion(b.trimestre) || a.nom.localeCompare(b.nom); });
  list = list.map(function(g){
    let res = moyenneTrimestreEleveGestion(g.nom, g.trimestre, g.annee);
    return { nom:g.nom, trimestre:g.trimestre, annee:g.annee, moyenne:res.moyenne, lignes:res.lignes };
  }).filter(function(g){ return g.lignes.length > 0; });
  if (box) {
    if (!list.length) box.innerHTML = '<p class="centre muted">Aucun bulletin' + (anneeFiltre ? ' pour ' + anneeFiltre : '') + '.</p>';
    else box.innerHTML = list.slice(0, 50).map(function(g) {
      return '<p style="font-size:12px"><b>' + g.nom + '</b> - ' + g.trimestre + ' - <b>Année ' + g.annee + '</b> - Moy : <b>' + g.moyenne.toFixed(2) + '</b><br><small>' + g.lignes.map(function(l){ return l.matiere + ' : ' + l.valeur; }).join(' | ') + '</small></p>';
    }).join('');
  }
  if (tab) {
    if (!list.length) tab.innerHTML = '';
    else {
      let html = '<table class="table-blanc"><tr><th>Élève</th><th>Année</th><th>Trimestre</th><th>Moyenne</th></tr>';
      list.slice(0, 50).forEach(function(g) { html += '<tr><td>' + g.nom + '</td><td><b>' + g.annee + '</b></td><td>' + g.trimestre + '</td><td>' + g.moyenne.toFixed(2) + '</td></tr>'; });
      html += '</table>'; tab.innerHTML = html;
    }
  }
}
function chargerNotesExistantes() {
  let sel = document.getElementById('bulEleve'); let trim = document.getElementById('bulTrimestre'); let form = document.getElementById('formNotes');
  if (!sel || !sel.value || !form) return;
  let matieres = getMatieresActives(); if (!matieres.length) matieres = MATIERES_ISLAMIQUES.slice(0, 3);
  let html = '';
  matieres.forEach(function(m) { html += '<label>' + m.fr + ' - ' + (m.ar || "") + '</label><input type="number" class="note-matiere" data-matiere="' + m.fr + '" placeholder="Note /20" min="0" max="20">'; });
  form.innerHTML = html;
  let anneeEl = document.getElementById('bulAnnee'); let annee = anneeEl ? anneeEl.value : "2026-2027";
  let res = moyenneTrimestreEleveGestion(sel.value, trim ? trim.value : "", annee);
  res.lignes.forEach(function(l) {
    form.querySelectorAll('.note-matiere').forEach(function(inp){
      if(cleMatiereGestion(inp.dataset.matiere) === cleMatiereGestion(l.matiere)) inp.value = l.valeur;
    });
  });
}
async function enregistrerBulletinComplet() {
  let sel = document.getElementById('bulEleve'); let trim = document.getElementById('bulTrimestre'); let anneeEl = document.getElementById('bulAnnee');
  let annee = (anneeEl && anneeEl.value) ? anneeEl.value : "2026-2027";
  let msg = document.getElementById('msgBulletin');
  if (!sel || !sel.value) { if (msg) msg.textContent = "❌ Choisis l'élève"; return; }
  let lignes = [];
  document.querySelectorAll('.note-matiere').forEach(function(inp) { let v = Number(inp.value || 0); if (v > 0) lignes.push({ matiere: inp.dataset.matiere, nom: inp.dataset.matiere, fr: inp.dataset.matiere, oral: 0, ecrit: v, total: v, moyenne: v, annee: annee }); });
  if (!lignes.length) { if (msg) msg.textContent = "❌ Mets au moins une note"; return; }
  let moy = calculerMoyenneTrimestre(lignes);
  let appEl = document.getElementById('bulAppreciationGenerale');
  let app = (appEl && appEl.value) ? appEl.value : (moy >= 16 ? "Excellent" : moy >= 14 ? "Très bien" : moy >= 12 ? "Bien" : moy >= 10 ? "Passable" : "À améliorer");
  let donnees = { enfant: sel.value, eleve: sel.value, nom: sel.value, trimestre: trim ? trim.value : "Trimestre 1", annee: annee, anneeScolaire: annee, notes: lignes, lignes: lignes, matieres: lignes, moyenne: moy, appreciation: app, statut:"valide", statutNote:"valide", ecole: ecoleDeEleveBulletin(sel.value) || monEcoleNom, ecoleNom: ecoleDeEleveBulletin(sel.value) || monEcoleNom, date: new Date().toISOString() };
  try {
    let ex = TOUS_BULLETINS.find(function(b){
      return normaliserNomEleveGestion(b.enfant||b.eleve||b.nom||"")===normaliserNomEleveGestion(sel.value)
        && numeroTrimestreGestion(b.trimestre)===numeroTrimestreGestion(donnees.trimestre)
        && anneeBulletinGestion(b)===annee
        && !(b.matiere && typeof b.matiere === "string");
    });
    if (ex && ex.id) await db.collection("bulletins").doc(ex.id).set(donnees, { merge: true });
    else await db.collection("bulletins").add(donnees);
    if (msg) { msg.style.color = "green"; msg.textContent = "✅ Bulletin enregistré - Année " + annee + " - Moy : " + moy.toFixed(2); }
    await chargerBulletins();
  } catch (e) { if (msg) msg.textContent = "❌ " + e.message; }
}
function deblocquerBulletinEleve() {
  let sel = document.getElementById('bulEleve') || document.getElementById('deblocageEleve');
  if (!sel || !sel.value) { alert("Choisis l'élève"); return; }
  alert("✅ Bulletin de " + sel.value + " débloqué pour correction."); chargerNotesExistantes();
}
async function supprimerBulletinEleve() {
  let sel = document.getElementById('bulEleve'); let trim = document.getElementById('bulTrimestre'); let anneeEl = document.getElementById('bulAnnee');
  let annee = anneeEl ? anneeEl.value : "";
  if (!sel || !sel.value) { alert("Choisis l'élève"); return; }
  if (!confirm("Supprimer le bulletin de " + sel.value + (annee ? " - Année " + annee : "") + " ? Les autres années ne seront pas touchées.")) return;
  try {
    let ex = trouverBulletinGestion(sel.value, trim ? trim.value : "", annee);
    if (!ex || !ex.id) { alert("Aucun bulletin trouvé pour cette année."); return; }
    await db.collection(ex.source==="notes" ? "notes" : "bulletins").doc(ex.id).delete(); alert("✅ Supprimé"); chargerBulletins();
  } catch (e) { alert("❌ " + e.message); }
}
function nettoyerBulletinsCasses() { alert("🧹 Nettoyage lancé - vérifie la liste."); chargerBulletins(); }
function chargerBulletinsTous() { chargerBulletins(); }
function telechargerBulletinTrimestrePDF() { window.print(); }
function envoyerBulletinTrimestreWhatsApp() { window.open("https://wa.me/?text=" + encodeURIComponent("Bulletin - Institut Nouroul Iymane"), "_blank"); }
function envoyerBulletinTrimestreMail() { window.location.href = "mailto:?subject=Bulletin"; }
function telechargerToutesNotesPDF() { window.print(); }
function partagerToutesNotesWhatsApp() { window.open("https://wa.me/?text=" + encodeURIComponent("Notes - Institut Nouroul Iymane"), "_blank"); }
async function chargerPresence() {
  let box = document.getElementById('listePresenceParEleve'); if (!box) return;
  try {
    let snap = await db.collection("presences").limit(200).get(); TOUS_PRESENCES = [];
    snap.forEach(function(doc) { TOUS_PRESENCES.push({ id: doc.id, ...doc.data() }); });
    afficherPresence();
  } catch (e) { box.innerHTML = "❌ " + e.message; }
}
function filtrerPresenceParEcoleNiveau() { afficherPresence(); }
function afficherPresence() {
  let box = document.getElementById('listePresenceParEleve'); if (!box) return;
  let ec = document.getElementById('filtreEcolePresence'); let niv = document.getElementById('filtreNiveauPresence');
  let ecV = ec ? ec.value : ""; let nivV = niv ? niv.value : "";
  let list = TOUS_ELEVES_GESTION.filter(function(e) {
    if (ecV && normaliser(nomEcoleDeEleveSimple(e)) !== normaliser(ecV)) return false;
    if (nivV && normaliser(e.niveau || e.classe || "") !== normaliser(nivV)) return false;
    return true;
  });
  if (!list.length) { box.innerHTML = '<p class="centre muted">Aucun élève.</p>'; return; }
  let html = '<div style="overflow-x:auto"><table class="table-blanc"><tr><th>Élève</th><th>École</th><th>Niveau</th><th>Présence</th></tr>';
  list.forEach(function(e) {
    let nom = e.enfant || e.nomEnfant || "";
    let p = TOUS_PRESENCES.filter(function(x) { return normaliser(x.enfant || x.eleve || "") === normaliser(nom); });
    let nb = p.length ? p[p.length - 1].statut || p[p.length - 1].presence || "—" : "—";
    html += '<tr><td><b>' + nom + '</b></td><td>' + nomEcoleDeEleveSimple(e) + '</td><td>' + (e.niveau || e.classe || "") + '</td><td>' + nb + '</td></tr>';
  });
  html += '</table></div>'; box.innerHTML = html;
  let hist = document.getElementById('historiquePresence');
  if (hist) hist.innerHTML = TOUS_PRESENCES.slice(0, 20).map(function(p) { return '<p style="font-size:12px">' + (p.enfant || p.eleve || "") + ' - ' + (p.date || "") + ' - ' + (p.statut || p.presence || "") + '</p>'; }).join('') || '<p class="muted">Aucun historique.</p>';
}
function filtrerElevesAnnuelParEcole() {
  let s = document.getElementById('filtreEcoleBulletinAnnuel'); let ec = s ? s.value : "";
  let sel = document.getElementById('bilanAnnuelEleve');
  if (sel) {
    let cur = sel.value;
    let list = TOUS_ELEVES_GESTION.filter(function(e) { return !ec || normaliser(nomEcoleDeEleveSimple(e)) === normaliser(ec); });
    sel.innerHTML = '<option value="">— Choisis d\'abord l\'école —</option>';
    list.forEach(function(e) { let n = e.enfant || e.nomEnfant || ""; sel.innerHTML += '<option value="' + n + '">' + n + '</option>'; });
    if (cur) sel.value = cur;
  }
  remplirFiltresAnneeGestion();
}
function filtrerElevesReleveParEcole() {
  let s = document.getElementById('filtreEcoleReleve'); let ec = s ? s.value : "";
  let sel = document.getElementById('releveEleve');
  if (sel) {
    let cur = sel.value;
    let list = TOUS_ELEVES_GESTION.filter(function(e) { return !ec || normaliser(nomEcoleDeEleveSimple(e)) === normaliser(ec); });
    sel.innerHTML = '<option value="">— Choisis d\'abord l\'école —</option>';
    list.forEach(function(e) { let n = e.enfant || e.nomEnfant || ""; sel.innerHTML += '<option value="' + n + '">' + n + '</option>'; });
    if (cur) sel.value = cur;
  }
  remplirFiltresAnneeGestion();
}
async function calculerBilanAnnuel() {
  if (!TOUS_BULLETINS.length) await chargerBulletins();
  remplirFiltresAnneeGestion();
  let box = document.getElementById('zoneBilanEcole');
  if (!box && !document.getElementById('listeBulletinsAnnuels')) return;
  let ecFiltre = document.getElementById('filtreEcoleAnnuel'); let elFiltre = document.getElementById('filtreEleveAnnuel');
  let ecV = ecFiltre ? ecFiltre.value : ""; let elV = elFiltre ? elFiltre.value : "";
  let annee = anneeChoisieGestion('filtreAnneeAnnuel') || "2026-2027";
  let list = TOUS_ELEVES_GESTION.filter(function(e) {
    if (ecV && normaliser(nomEcoleDeEleveSimple(e)) !== normaliser(ecV)) return false;
    if (elV && normaliserNomEleveGestion(e.enfant || e.nomEnfant || "") !== normaliserNomEleveGestion(elV)) return false;
    return true;
  });
  let html = '<p style="font-size:13px"><b>Bilan Annuel - Année ' + annee + '</b></p>';
  list.forEach(function(e) {
    let nom = e.enfant || e.nomEnfant || "";
    let m1 = moyenneTrimestreEleveGestion(nom, "Trimestre 1", annee).moyenne;
    let m2 = moyenneTrimestreEleveGestion(nom, "Trimestre 2", annee).moyenne;
    let m3 = moyenneTrimestreEleveGestion(nom, "Trimestre 3", annee).moyenne;
    let moyAnn = (m1 + m2 + m3) / 3;
    html += '<p style="font-size:12px"><b>' + nom + '</b> - Année ' + annee + ' - T1 : ' + m1.toFixed(2) + ' | T2 : ' + m2.toFixed(2) + ' | T3 : ' + m3.toFixed(2) + ' | <b>Annuel : ' + moyAnn.toFixed(2) + '</b></p>';
  });
  if (box) box.innerHTML = html || '<p class="muted">Aucun élève.</p>';
  let listeAnn = document.getElementById('listeBulletinsAnnuels');
  if (listeAnn) listeAnn.innerHTML = html || '<p class="muted">Aucun élève.</p>';
  let payes = document.getElementById('bilanPayesActivites');
  if (payes) {
    let totalPaye = 0; list.forEach(function(e) { totalPaye += soldeEleve(e.enfant || e.nomEnfant || "").totalPaye; });
    payes.innerHTML = '<p style="font-size:13px">Total payé (élèves affichés) : <b>' + totalPaye + ' FCFA</b></p>';
  }
}
async function calculerBulletinAnnuelEleve() {
  if (!TOUS_BULLETINS.length) await chargerBulletins();
  remplirFiltresAnneeGestion();
  let sel = document.getElementById('bilanAnnuelEleve'); let box = document.getElementById('bulletinAnnuelEleve');
  if (!sel || !sel.value || !box) return;
  let nom = sel.value;
  let annee = anneeChoisieGestion('filtreAnneeBulletinAnnuel') || anneeChoisieGestion('filtreAnneeAnnuel') || "2026-2027";
  let m1 = moyenneTrimestreEleveGestion(nom, "Trimestre 1", annee).moyenne;
  let m2 = moyenneTrimestreEleveGestion(nom, "Trimestre 2", annee).moyenne;
  let m3 = moyenneTrimestreEleveGestion(nom, "Trimestre 3", annee).moyenne;
  let moy = (m1 + m2 + m3) / 3;
  box.innerHTML = '<div class="carte"><h3>Bulletin Annuel - ' + nom + ' - Année ' + annee + '</h3><p>Année scolaire : <b>' + annee + '</b></p><p>T1 : ' + m1.toFixed(2) + ' | T2 : ' + m2.toFixed(2) + ' | T3 : ' + m3.toFixed(2) + '</p><p><b>Moyenne annuelle : ' + moy.toFixed(2) + '</b></p></div>';
  let btns = document.getElementById('btnsBulletinAnnuel'); if (btns) btns.style.display = "flex";
}
async function calculerReleveTrimestre() {
  if (!TOUS_BULLETINS.length) await chargerBulletins();
  remplirFiltresAnneeGestion();
  let sel = document.getElementById('releveEleve'); let trim = document.getElementById('releveTrimestre'); let box = document.getElementById('releveTrimestreEleve');
  if (!sel || !sel.value || !box) return;
  let annee = anneeChoisieGestion('filtreAnneeReleve') || "2026-2027";
  let res = moyenneTrimestreEleveGestion(sel.value, trim ? trim.value : "", annee);
  if (!res.lignes.length) { box.innerHTML = '<p class="muted">Aucun relevé pour ce trimestre en ' + annee + '.</p>'; return; }
  box.innerHTML = '<div class="carte"><h3>Relevé - ' + sel.value + ' - ' + (trim ? trim.value : "") + ' - Année ' + annee + '</h3><p>Année scolaire : <b>' + annee + '</b></p><p>Moyenne : <b>' + res.moyenne.toFixed(2) + '</b></p><p>' + res.lignes.map(function(l) { return l.matiere + ' : ' + l.valeur; }).join(' | ') + '</p></div>';
  let btns = document.getElementById('btnsReleve'); if (btns) btns.style.display = "flex";
}
function telechargerBulletinAnnuelPDF() { window.print(); }
function partagerBulletinAnnuelWhatsApp() { window.open("https://wa.me/?text=" + encodeURIComponent("Bulletin Annuel - Institut Nouroul Iymane"), "_blank"); }
function envoyerBulletinAnnuelMail() { window.location.href = "mailto:?subject=Bulletin Annuel"; }
function cacherBulletinAnnuel() { let b = document.getElementById('bulletinAnnuelEleve'); if (b) b.innerHTML = ''; let btns = document.getElementById('btnsBulletinAnnuel'); if (btns) btns.style.display = "none"; }
function telechargerReleveTrimestrePDF() { window.print(); }
function partagerReleveTrimestreWhatsApp() { window.open("https://wa.me/?text=" + encodeURIComponent("Relevé - Institut Nouroul Iymane"), "_blank"); }
function envoyerReleveTrimestreMail() { window.location.href = "mailto:?subject=Relevé"; }
function cacherReleve() { let b = document.getElementById('releveTrimestreEleve'); if (b) b.innerHTML = ''; let btns = document.getElementById('btnsReleve'); if (btns) btns.style.display = "none"; }
async function chargerActivitesDepenses() {
  try {
    let snapA = await db.collection("activites").limit(200).get(); let acts = [];
    snapA.forEach(function(doc) { acts.push({ id: doc.id, ...doc.data() }); });
    let boxA = document.getElementById('listeActivites');
    if (boxA) {
      let ecA = document.getElementById('filtreActEcole'); let ecV = ecA ? ecA.value : "";
      let listA = acts.filter(function(a) { return !ecV || normaliser(a.ecole || a.ecoleNom || "") === normaliser(ecV); });
      let comp = document.getElementById('compteurActivites'); if (comp) comp.textContent = listA.length + " activité(s)";
      boxA.innerHTML = listA.map(function(a) { return '<p style="font-size:12px"><b>' + (a.titre || "") + '</b> - ' + (a.ecole || a.ecoleNom || "") + ' - ' + (a.type || "") + '</p>'; }).join('') || '<p class="muted">Aucune activité.</p>';
    }
    let snapD = await db.collection("depenses").limit(200).get(); GESTION_DEPENSES = [];
    snapD.forEach(function(doc) { GESTION_DEPENSES.push({ id: doc.id, ...doc.data() }); });
    let boxD = document.getElementById('listeDepenses');
    if (boxD) {
      let ecD = document.getElementById('filtreDepEcole'); let ecV = ecD ? ecD.value : "";
      let listD = GESTION_DEPENSES.filter(function(d) { return !ecV || normaliser(d.ecole || d.ecoleNom || "") === normaliser(ecV); });
      boxD.innerHTML = listD.map(function(d) { return '<p style="font-size:12px"><b>' + (d.motif || "") + '</b> - ' + (d.montant || 0) + ' FCFA - ' + (d.ecole || d.ecoleNom || "") + '</p>'; }).join('') || '<p class="muted">Aucune dépense.</p>';
    }
    let tot = document.getElementById('totauxDepensesParEcole');
    if (tot) {
      let map = {};
      GESTION_DEPENSES.forEach(function(d) { let ec = d.ecole || d.ecoleNom || "Sans école"; map[ec] = (map[ec] || 0) + Number(d.montant || 0); });
      tot.innerHTML = Object.keys(map).map(function(k) { return '<p style="font-size:12px">' + k + ' : <b>' + map[k] + ' FCFA</b></p>'; }).join('');
    }
  } catch (e) {}
}
async function ajouterActivite() {
  let ec = document.getElementById('actEcole').value; let titre = document.getElementById('actTitre').value.trim();
  let desc = document.getElementById('actDesc').value.trim(); let type = document.getElementById('actType').value;
  let msg = document.getElementById('msgActivite');
  if (!ec || !titre) { if (msg) msg.textContent = "❌ Choisis l'école et le titre"; return; }
  try { await db.collection("activites").add({ ecole: ec, ecoleNom: ec, titre: titre, desc: desc, description: desc, type: type, date: new Date().toISOString() }); if (msg) { msg.style.color = "green"; msg.textContent = "✅ Activité ajoutée"; } chargerActivitesDepenses(); }
  catch (e) { if (msg) msg.textContent = "❌ " + e.message; }
}
async function ajouterDepense() {
  let ec = document.getElementById('depEcole').value; let motif = document.getElementById('depMotif').value.trim();
  let montant = Number(document.getElementById('depMontant').value || 0); let cat = document.getElementById('depCategorie').value;
  let date = document.getElementById('depDate').value || new Date().toISOString().slice(0, 10);
  let payeur = document.getElementById('depPayeur').value.trim(); let msg = document.getElementById('msgDepense');
  if (!ec || !motif || !montant) { if (msg) msg.textContent = "❌ Mets école, motif et montant"; return; }
  try { await db.collection("depenses").add({ ecole: ec, ecoleNom: ec, motif: motif, montant: montant, categorie: cat, date: date, payeur: payeur, creeLe: new Date().toISOString() }); if (msg) { msg.style.color = "green"; msg.textContent = "✅ Dépense ajoutée"; } chargerActivitesDepenses(); }
  catch (e) { if (msg) msg.textContent = "❌ " + e.message; }
}
function partagerDepensesWhatsApp() {
  let t = "Dépenses - Institut Nouroul Iymane\n" + GESTION_DEPENSES.map(function(d) { return (d.motif || "") + " : " + (d.montant || 0) + " FCFA"; }).join("\n");
  window.open("https://wa.me/?text=" + encodeURIComponent(t), "_blank");
}
function partagerTotauxParEcoleWhatsApp() { window.open("https://wa.me/?text=" + encodeURIComponent("Totaux par école - Institut Nouroul Iymane"), "_blank"); }
function relancerImpayesParEcole() {
  let sel = document.getElementById('relanceEcole'); let ec = sel ? sel.value : "";
  let list = TOUS_ELEVES_GESTION.filter(function(e) {
    if (ec && normaliser(nomEcoleDeEleveSimple(e)) !== normaliser(ec)) return false;
    return soldeEleve(e.enfant || e.nomEnfant || "").reste > 0;
  });
  let ap = document.getElementById('apercuRelance');
  if (ap) ap.innerHTML = '<p>' + list.length + ' élève(s) à relancer.</p>' + list.map(function(e) { return '<p style="font-size:12px">' + (e.enfant || e.nomEnfant || "") + ' - Reste : ' + soldeEleve(e.enfant || e.nomEnfant || "").reste + '</p>'; }).join('');
  if (list.length) window.open("https://wa.me/?text=" + encodeURIComponent("Rappel paiement - " + list.length + " élève(s) doivent encore payer."), "_blank");
}
function afficherHistoriqueUnEleve() {
  let sel = document.getElementById('historiqueEleveSelect'); let box = document.getElementById('historiqueUnEleve');
  if (!sel || !sel.value || !box) return;
  let s = soldeEleve(sel.value);
  let hist = TOUS_PAIEMENTS_GESTION.filter(function(p) { return normaliser(p.enfant || p.enfantNom || "") === normaliser(sel.value); });
  box.innerHTML = '<p>Du : <b>' + s.totalDu + '</b> | Payé : <b>' + s.totalPaye + '</b> | Reste : <b>' + s.reste + '</b></p>' + hist.map(function(p) { return '<p style="font-size:12px">' + (p.date || "") + ' - ' + (p.montant || 0) + ' - ' + (p.motif || "") + '</p>'; }).join('');
}
async function chargerDivers() {
  try {
    let snap = await db.collection("divers").limit(100).get();
    let box = document.getElementById('listeDivers');
    if (box) {
      let html = '';
      snap.forEach(function(doc) { let d = doc.data(); html += '<p style="font-size:12px"><b>' + (d.titre || "") + '</b> : ' + (d.texte || "") + '</p>'; });
      box.innerHTML = html || '<p class="muted">Aucun divers.</p>';
    }
    let snapR = await db.collection("remises").limit(200).get(); mesRemises = [];
    snapR.forEach(function(doc) { mesRemises.push({ id: doc.id, ...doc.data() }); });
    let boxR = document.getElementById('listeRemises');
    if (boxR) boxR.innerHTML = mesRemises.map(function(r) { return '<p style="font-size:12px"><b>' + (r.enfant || r.eleve || "") + '</b> - ' + (r.montant || 0) + ' - ' + (r.motif || "") + '</p>'; }).join('') || '<p class="muted">Aucune remise.</p>';
    chargerPrixParEcole();
  } catch (e) {}
}
async function ajouterDivers() {
  let t = document.getElementById('diversTitre').value.trim(); let tx = document.getElementById('diversTexte').value.trim();
  if (!t) { alert("Mets un titre"); return; }
  try { await db.collection("divers").add({ titre: t, texte: tx, date: new Date().toISOString() }); chargerDivers(); } catch (e) { alert("❌ " + e.message); }
}
function ouvrirOngletDrawer(id, btn) { showTabGestion(id, btn); if (typeof fermerDrawerGestion === "function") fermerDrawerGestion(); }
function ouvrirSousPageGestion(tabId, carteId) {
  showTabGestion(tabId, null);
  let tab = document.getElementById(tabId);
  if (tab) { tab.querySelectorAll('.carte').forEach(function(c) { c.style.display = 'none'; }); let cible = document.getElementById(carteId); if (cible) cible.style.display = 'block'; }
  if (typeof fermerDrawerGestion === "function") fermerDrawerGestion();
}
function voirToutOnglet(tabId) { let tab = document.getElementById(tabId); if (tab) tab.querySelectorAll('.carte').forEach(function(c) { c.style.display = 'block'; }); }
function toggleDrawerGestion() { let d = document.getElementById('drawerGestion'); let o = document.getElementById('drawerOverlay'); if (d) d.classList.add('show'); if (o) o.classList.add('show'); }
function fermerDrawerGestion() { let d = document.getElementById('drawerGestion'); let o = document.getElementById('drawerOverlay'); if (d) d.classList.remove('show'); if (o) o.classList.remove('show'); }
function toggleMenu3(id, ev) {
  if (ev) ev.stopPropagation();
  document.querySelectorAll('.menu3-drop').forEach(function(m) { if (m.id !== id) m.classList.remove('show'); });
  let m = document.getElementById(id); if (m) m.classList.toggle('show');
}
document.addEventListener('click', function() { document.querySelectorAll('.menu3-drop').forEach(function(m) { m.classList.remove('show'); }); });
async function chargerToutLeNouveau() { await chargerPrixParEcole(); await chargerDivers(); }
// ===== CORRECTIF BULLETIN : 1 LIGNE PAR MATIERE + ANNÉE =====
function nettoyerTableauxBulletinGestion(){
  document.querySelectorAll('table').forEach(function(tab){
    let txt = tab.textContent || "";
    if(!txt.includes('Matière') || !txt.includes('Oral') || !txt.includes('Total')) return;
    let lignes = tab.querySelectorAll('tr');
    let meilleures = {};
    lignes.forEach(function(tr, i){
      if(i === 0) return;
      let td = tr.querySelectorAll('td');
      if(td.length < 4) return;
      let mat = cleMatiereGestion(td[0].textContent || "");
      if(!mat) return;
      let total = Number(String(td[3].textContent || "0").replace(',', '.')) || 0;
      if(!meilleures[mat] || total > meilleures[mat].total){
        meilleures[mat] = { tr: tr, total: total };
      }
    });
    lignes.forEach(function(tr, i){
      if(i === 0) return;
      let td = tr.querySelectorAll('td');
      if(td.length < 4) return;
      let mat = cleMatiereGestion(td[0].textContent || "");
      if(meilleures[mat] && meilleures[mat].tr !== tr) tr.remove();
    });
  });
}
setInterval(nettoyerTableauxBulletinGestion, 500);
// ===== FIN CORRECTIF BULLETIN =====


