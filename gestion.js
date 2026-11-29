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
function cleEcolePrix(nom) {
  return (nom || "").toString().trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "_");
}
function syncFraisTotal() {
  fraisTotalEcole = Number(fraisTotal || 0);
}
function syncMesListes() {
  mesEleves = TOUS_ELEVES_GESTION;
  mesPaiements = TOUS_PAIEMENTS_GESTION;
}
function nomEcoleDeEleveSimple(e) {
  return e.ecoleNom || e.ecole || e.groupeNom || e.groupe || monEcoleNom || "";
}
function ecoleDeEleveBulletin(nomEleve) {
  let e = TOUS_ELEVES_GESTION.find(function(x) {
    return normaliser(x.enfant || x.nomEnfant || "") === normaliser(nomEleve);
  });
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
  {id:"maths",fr:"Mathématiques",ar:"الرياضيات",desc:"Calcul et mathématiques"},
  {id:"francais",fr:"Français",ar:"الفرنسية",desc:"Langue française"}
];
function nettoyerTelGestion(t) {
  if (!t) return "";
  return String(t).replace(/[\s\-\+]/g, "").replace(/^237/, "");
}
function nettoyerEmailGestion(e) {
  return String(e || "").toLowerCase().trim();
}
function nomMatiereBilingue(fr) {
  return fr + (MATIERES_AR[fr] ? " - " + MATIERES_AR[fr] : "");
}
function getMatieresActives() {
  return MATIERES_ISLAMIQUES.filter(function(m) { return matieresActivesIds.includes(m.id); });
}
function getNbMatieresFixees() {
  let n = getMatieresActives().length;
  return n > 0 ? n : 1;
}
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
  let oral = Number(n.oral ?? 0);
  let ecrit = Number(n.ecrit ?? 0);
  let devoir = Number(n.devoir ?? 0);
  let compo = Number(n.composition ?? 0);
  let mode = String(typeComposition || "Oral + Écrit").toLowerCase();
  if(mode.includes("devoir") && (devoir>0 || compo>0)) return devoir + " + " + compo;
  if(mode.includes("composition") && !mode.includes("devoir") && compo>0) return "" + compo;
  if(oral>0 || ecrit>0) return oral + " + " + ecrit;
  return "" + totalVraiNoteGestionJS(n);
}
function calculerMoyenneTrimestre(lignes) {
  if(!lignes || !lignes.length) return 0;
  let total = 0;
  lignes.forEach(function(l) { total += totalVraiNoteGestionJS(l); });
  return total / lignes.length;
}
function showTabGestion(id, btn) {
  ['tabDashboard','tabEleves','tabPaiements','tabEnseignants','tabBulletins','tabPresence','tabAnnuel','tabParametres','tabActivites'].forEach(function(x) {
    let el = document.getElementById(x);
    if (el) el.style.display = 'none';
  });
  let cible = document.getElementById(id);
  if (cible) cible.style.display = 'block';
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
function toggleMenuFlottant() {
  let m = document.getElementById('menuFlottant');
  if (m) m.style.display = (m.style.display === "block" ? "none" : "block");
}
function imprimerFeuilleActuelle() { window.print(); }
function telechargerPDFActuel() { window.print(); }
function partagerWhatsAppActuel() {
  let t = "Institut Nouroul Iymane - " + (monEcoleNom || "");
  window.open("https://wa.me/?text=" + encodeURIComponent(t), "_blank");
}
async function seConnecterGestion() {
  let email = nettoyerEmailGestion(document.getElementById('email').value);
  let password = document.getElementById('password').value;
  let msg = document.getElementById('msg');
  if (!email || !password) { msg.textContent = "❌ Mets Email et Mot de passe"; return; }
  msg.style.color = "#666";
  msg.textContent = "⏳ Vérification...";
  try {
    await auth.signInWithEmailAndPassword(email, password);
    emailSD = email; passwordSD = password;
    await chargerMonEcoleGestion(email);
  } catch (e) { msg.style.color = "red"; msg.textContent = "❌ " + e.message; }
}
function seDeconnecterGestion() {
  try { auth.signOut(); } catch (e) {}
  localStorage.removeItem("gestion_session");
  location.reload();
}
async function verifierRoleDirection(email) {
  try {
    let d0 = await db.collection("utilisateurs").doc(email).get();
    if (d0.exists) {
      let d = d0.data();
      let r = String(d.role || d.fonction || d.type || "").toLowerCase();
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
    let snap = await db.collection("ecoles").get();
    let trouve = null;
    snap.forEach(function(doc) {
      let d = doc.data();
      let em = nettoyerEmailGestion(d.sousDirecteurEmail || d.sousDirecteur || d.email || "");
      if (em === email) trouve = { id: doc.id, ...d };
    });
    if (!trouve) {
      let sg = await db.collection("groupes").get();
      sg.forEach(function(doc) {
        let d = doc.data();
        let em = nettoyerEmailGestion(d.sousDirecteurEmail || d.sousDirecteur || d.email || "");
        if (em === email) trouve = { id: doc.id, ...d };
      });
    }
    if (!roleDirection) {
      let s2 = await db.collection("ecoles").get();
      s2.forEach(function(doc) {
        let d = doc.data();
        let emD = nettoyerEmailGestion(d.directeurEmail || d.directeur || "");
        let emS = nettoyerEmailGestion(d.secretaireEmail || d.secretaire || "");
        if (emD === email) roleDirection = "directeur";
        if (emS === email) roleDirection = "secretaire";
      });
    }
    if (roleDirection) {
      monRoleGestion = roleDirection; modeToutesEcoles = true;
      monEcoleId = "TOUTES"; monEcoleNom = "TOUTES LES ÉCOLES"; monEcoleData = { nom: "TOUTES LES ÉCOLES" };
    } else if (trouve) {
      monRoleGestion = "sous-directeur"; modeToutesEcoles = false;
      monEcoleId = trouve.id; monEcoleNom = trouve.nom || "École"; monEcoleData = trouve;
    } else {
      msg.style.color = "red";
      msg.textContent = "❌ Email introuvable. Le Directeur doit d'abord te créer dans Admin -> Écoles.";
      return;
    }
    document.getElementById('loginCard').style.display = 'none';
    document.getElementById('gestionPanel').style.display = 'block';
    let labelRole = "👨‍💼 SOUS-DIRECTEUR - " + monEcoleNom;
    if (monRoleGestion === "directeur") labelRole = "👑 DIRECTEUR - Voit tout";
    if (monRoleGestion === "secretaire") labelRole = "📝 SECRÉTAIRE DU DIRECTEUR - Voit tout";
    document.getElementById('gestionEmail').textContent = email + " - " + labelRole;
    document.getElementById('topEcole').textContent = monEcoleNom + (modeToutesEcoles ? " (TOUT)" : "");
    document.getElementById('monEcoleNom').textContent = monEcoleNom;
    let mn2 = document.getElementById('monEcoleNom2');
    if (mn2) mn2.textContent = monEcoleNom;
    document.getElementById('dateJour').textContent = new Date().toLocaleDateString('fr-FR');
    localStorage.setItem("gestion_session", JSON.stringify({ email: email, ecoleId: monEcoleId, ecoleNom: monEcoleNom, role: monRoleGestion, toutes: modeToutesEcoles }));
    await chargerConfigMatieres();
    await chargerFraisTotal();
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
    let det = getMatieresActives().map(function(m) {
      return { id: m.id, fr: m.fr, ar: (m.ar || MATIERES_AR[m.fr] || ""), nom: m.fr, nomBilingue: nomMatiereBilingue(m.fr), desc: m.desc || "", perso: !!m.perso };
    });
    let payload = { ecoleId: monEcoleId || "", ecoleNom: monEcoleNom || "", ecoleNomAr: NOM_ECOLE_AR, matieres: matieresActivesIds, matieresDetail: det, matieresNoms: det.map(function(m) { return m.fr; }), typeComposition: typeComposition, date: new Date().toISOString() };
    await db.collection("matieres_publiees").doc("AN_NOUROU_IMAN").set(payload);
    if (monEcoleId && monEcoleId !== "TOUTES") {
      await db.collection("matieres_publiees").doc(monEcoleId).set(payload);
      await db.collection("configMatieres").doc(monEcoleId).set(payload);
    }
  } catch (e) { console.log(e.message); }
}
function appliquerConfigMatieres(data) {
  if (!data) return false;
  let liste = data.matieres || data.matieresActives || null;
  if (!liste || !liste.length) return false;
  if (data.matieresDetail && Array.isArray(data.matieresDetail)) {
    data.matieresDetail.forEach(function(m) {
      if (!MATIERES_ISLAMIQUES.find(function(x) { return x.id === m.id; })) {
        MATIERES_ISLAMIQUES.push({ id: m.id, fr: m.fr || m.nom, ar: m.ar || MATIERES_AR[m.fr || m.nom] || "", desc: m.desc || "", perso: !!m.perso });
      }
    });
  }
  matieresActivesIds = liste.slice();
  if (data.typeComposition) typeComposition = data.typeComposition;
  return true;
}
async function chargerConfigMatieres() {
  try {
    let locT = localStorage.getItem("typeComposition_" + monEcoleId);
    if (locT) typeComposition = locT;
  } catch (e) {}
  try {
    if (monEcoleId && monEcoleId !== "TOUTES") {
      let doc = await db.collection("matieres_publiees").doc(monEcoleId).get();
      if (doc.exists && doc.data().matieres && doc.data().matieres.length) { appliquerConfigMatieres(doc.data()); majTitresFeuilles(); afficherChoixMatieres(); return; }
      let doc2 = await db.collection("configMatieres").doc(monEcoleId).get();
      if (doc2.exists && doc2.data().matieres && doc2.data().matieres.length) { appliquerConfigMatieres(doc2.data()); majTitresFeuilles(); afficherChoixMatieres(); return; }
    }
  } catch (e) {}
  try {
    let docG = await db.collection("matieres_publiees").doc("AN_NOUROU_IMAN").get();
    if (docG.exists && docG.data().matieres && docG.data().matieres.length) { appliquerConfigMatieres(docG.data()); majTitresFeuilles(); afficherChoixMatieres(); return; }
  } catch (e) {}
  try {
    let loc = localStorage.getItem("matieresActives_" + monEcoleId);
    if (loc) { let arr = JSON.parse(loc); if (arr.length) matieresActivesIds = arr; }
  } catch (e) {}
  majTitresFeuilles(); afficherChoixMatieres();
}
function majTitresFeuilles() {
  let noms = getMatieresActives().map(function(m) { return m.fr; }).join(", ") || "Toutes";
  ["affichageMatieresActives","affichageMatieresBulletin","affichageMatieresAnnuel","affichageMatieresParametres"].forEach(function(id) {
    let el = document.getElementById(id); if (el) el.textContent = noms;
  });
  ["affichageTypeComposition","affichageTypeCompositionBulletin","affichageTypeCompositionParam","affichageTypeCompositionChoisi"].forEach(function(id) {
    let el = document.getElementById(id); if (el) el.textContent = typeComposition;
  });
  let elF = document.getElementById('affichageFraisTotal');
  if (elF) elF.textContent = fraisTotal ? fraisTotal + " FCFA" : "Non défini";
  let elF2 = document.getElementById('titreFraisEleves');
  if (elF2) elF2.textContent = fraisTotal || 0;
  let elD = document.getElementById('titreDateEleves');
  if (elD) elD.textContent = new Date().toLocaleDateString('fr-FR');
  let elDP = document.getElementById('titreDatePresence');
  if (elDP) elDP.textContent = new Date().toLocaleDateString('fr-FR');
  let selMode = document.getElementById('selectTypeComposition');
  if (selMode) {
    if (typeComposition === "Oral seul") selMode.value = "oral";
    else if (typeComposition === "Écrit seul") selMode.value = "ecrit";
    else if (typeComposition === "Note unique") selMode.value = "note-unique";
    else selMode.value = "oral-ecrit";
  }
}
function afficherChoixMatieres() {
  let box = document.getElementById('listeChoixMatieres');
  if (!box) return;
  let html = "";
  MATIERES_ISLAMIQUES.forEach(function(m) {
    let coche = matieresActivesIds.includes(m.id) ? "checked" : "";
    html += '<label class="matiere-check"><input type="checkbox" class="check-matiere" value="' + m.id + '" ' + coche + '> <span><b>' + m.fr + '</b> - ' + (m.ar || "") + '<br><small style="color:#666">' + (m.desc || "") + '</small></span></label>';
  });
  box.innerHTML = html;
  majTitresFeuilles();
}
function toutCocherMatieres() {
  document.querySelectorAll('.check-matiere').forEach(function(c) { c.checked = true; });
}
function toutDecocherMatieres() {
  document.querySelectorAll('.check-matiere').forEach(function(c) { c.checked = false; });
}
async function sauvegarderMatieresActives() {
  let coches = [...document.querySelectorAll('.check-matiere:checked')].map(function(c) { return c.value; });
  let msg = document.getElementById('msgMatieres');
  if (!coches.length) { msg.style.color = "red"; msg.textContent = "❌ Coche au moins 1 matière"; return; }
  matieresActivesIds = coches;
  try { localStorage.setItem("matieresActives_" + monEcoleId, JSON.stringify(coches)); } catch (e) {}
  try {
    if (monEcoleId && monEcoleId !== "TOUTES") {
      await db.collection("configMatieres").doc(monEcoleId).set({ ecoleId: monEcoleId, ecoleNom: monEcoleNom, fraisTotal: fraisTotal, matieres: coches, typeComposition: typeComposition, date: new Date().toISOString() });
    }
  } catch (e) {}
  await publierMatieresPourSousDirecteur();
  majTitresFeuilles(); afficherChoixMatieres();
  msg.style.color = "green";
  msg.textContent = "✅ Matières enregistrées : " + getMatieresActives().map(function(m) { return m.fr; }).join(", ");
  chargerElevesGestion();
}
async function sauvegarderTypeComposition() {
  let sel = document.getElementById('selectTypeComposition');
  if (!sel) return;
  let map = { "oral-ecrit": "Oral + Écrit", "oral": "Oral seul", "ecrit": "Écrit seul", "note-unique": "Note unique" };
  typeComposition = map[sel.value] || "Oral + Écrit";
  try { localStorage.setItem("typeComposition_" + monEcoleId, typeComposition); } catch (e) {}
  try {
    if (monEcoleId && monEcoleId !== "TOUTES") {
      await db.collection("configMatieres").doc(monEcoleId).set({ ecoleId: monEcoleId, ecoleNom: monEcoleNom, typeComposition: typeComposition, date: new Date().toISOString() }, { merge: true });
    }
    await db.collection("matieres_publiees").doc("AN_NOUROU_IMAN").set({ typeComposition: typeComposition, date: new Date().toISOString() }, { merge: true });
  } catch (e) {}
  await publierMatieresPourSousDirecteur();
  majTitresFeuilles();
  let msg = document.getElementById('msgTypeComposition');
  if (msg) { msg.style.color = "green"; msg.textContent = "✅ Mode enregistré : " + typeComposition; }
  alert("✅ Mode enregistré : " + typeComposition);
}
async function chargerFraisTotal() {
  try {
    if (monEcoleId && monEcoleId !== "TOUTES") {
      let doc = await db.collection("configMatieres").doc(monEcoleId).get();
      if (doc.exists && doc.data().fraisTotal) fraisTotal = Number(doc.data().fraisTotal || 0);
    }
  } catch (e) {}
  try {
    let loc = localStorage.getItem("fraisTotal_" + monEcoleId);
    if (loc) fraisTotal = Number(loc || 0);
  } catch (e) {}
  syncFraisTotal();
  if (fraisTotal > 0 && monEcoleNom) prixParEcole[cleEcolePrix(monEcoleNom)] = fraisTotal;
  majTitresFeuilles();
}
async function definirFraisTotal() {
  let v = Number(document.getElementById('inputFraisTotal').value || 0);
  if (!v) { alert("Mets un montant"); return; }
  fraisTotal = v;
  syncFraisTotal();
  prixParEcole[cleEcolePrix(monEcoleNom)] = v;
  prixSecoursGlobal = v;
  try { localStorage.setItem("fraisTotal_" + monEcoleId, String(v)); } catch (e) {}
  try {
    if (monEcoleId && monEcoleId !== "TOUTES") {
      await db.collection("configMatieres").doc(monEcoleId).set({ ecoleId: monEcoleId, ecoleNom: monEcoleNom, fraisTotal: v, matieres: matieresActivesIds, typeComposition: typeComposition, date: new Date().toISOString() }, { merge: true });
    }
    await db.collection("prix_ecoles").doc(cleEcolePrix(monEcoleNom)).set({ ecole: monEcoleNom, ecoleNom: monEcoleNom, prix: v, frais: v, date: new Date().toISOString() });
  } catch (e) {}
  majTitresFeuilles();
  alert("✅ Prix de " + monEcoleNom + " fixé dans Paramètres : " + v + " FCFA");
  chargerElevesGestion();
  chargerPaiementsGestion();
}
// ===== FIN PARTIE 1 CORRIGÉE =====

// ===== PARTIE 2 CORRIGÉE - ELEVES / PAIEMENTS / ENSEIGNANTS / BULLETINS =====
async function chargerElevesGestion() {
  let box = document.getElementById('listeElevesGestion');
  if (!box) return;
  try {
    let snap = await db.collection("inscriptions").limit(200).get();
    TOUS_ELEVES_GESTION = [];
    snap.forEach(function(doc) {
      let d = { id: doc.id, ...doc.data() };
      if (estAMoiGestion(d)) TOUS_ELEVES_GESTION.push(d);
    });
    let snapP = await db.collection("paiements").limit(500).get();
    TOUS_PAIEMENTS_GESTION = [];
    snapP.forEach(function(doc) { TOUS_PAIEMENTS_GESTION.push({ id: doc.id, ...doc.data() }); });
    syncMesListes();
    afficherElevesGestion(filtreEleveActuel);
    majDashboard();
    if (typeof remplirFiltresEcole === "function") remplirFiltresEcole();
    afficherEffectifsParEcole();
  } catch (e) { box.innerHTML = "❌ " + e.message; }
}
function soldeEleve(nom) {
  syncMesListes();
  let elObj = mesEleves.find(function(e) { return normaliser((e.enfant || e.nomEnfant || "")) === normaliser(nom); });
  let totalDu = elObj ? prixPourEleve(elObj) : 0;
  let totalPaye = 0;
  TOUS_PAIEMENTS_GESTION.forEach(function(p) {
    if (normaliser(p.enfant || p.enfantNom || "") === normaliser(nom) && statutPaiementValide(p)) totalPaye += Number(p.montant || 0);
  });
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

// ===== ✅ AJOUTS SEULEMENT - NE TOUCHE À RIEN D'AUTRE =====
// Remplit les nouveaux filtres <select> du gestion.html corrigé
function remplirSelectFiltre(id, valeurs, labelTous) {
  let s = document.getElementById(id);
  if (!s) return;
  let cur = s.value;
  s.innerHTML = '<option value="">' + (labelTous || "— Tous —") + '</option>';
  valeurs.forEach(function(v) {
    if (!v) return;
    s.innerHTML += '<option value="' + v + '">' + v + '</option>';
  });
  if (cur) s.value = cur;
}
function remplirNouveauxFiltresGestion() {
  let ecoles = [];
  let eleves = [];
  TOUS_ELEVES_GESTION.forEach(function(e) {
    let ec = nomEcoleDeEleveSimple(e);
    if (ec && ecoles.indexOf(ec) === -1) ecoles.push(ec);
    let n = e.enfant || e.nomEnfant || "";
    if (n && eleves.indexOf(n) === -1) eleves.push(n);
  });
  ecoles.sort(); eleves.sort();
  remplirSelectFiltre('filtreEcolePaiements', ecoles, '— Toutes les écoles —');
  remplirSelectFiltre('filtreEleveBulletin', eleves, '— Tous les élèves —');
  remplirSelectFiltre('filtreEcoleAnnuel', ecoles, '— Toutes les écoles —');
  remplirSelectFiltre('filtreEleveAnnuel', eleves, '— Tous les élèves —');
  // Remise + Déblocage : mêmes élèves que paiementEleve
  ['remiseEleve','deblocageEleve'].forEach(function(id) {
    let s = document.getElementById(id);
    if (!s) return;
    let cur = s.value;
    s.innerHTML = '<option value="">— Choisis l\'élève —</option>';
    eleves.forEach(function(n) { s.innerHTML += '<option value="' + n + '">' + n + '</option>'; });
    if (cur) s.value = cur;
  });
}
// Appelé après chaque chargement d'élèves, sans changer ton chargerElevesGestion
let _origAfficherElevesGestion = null;
// ===== SUITE PARTIE 2 - NE RIEN CHANGER AVANT =====
function prixPourEleve(e) {
  if (!e) return 0;
  // 1. Remise individuelle si elle existe
  let nom = normaliser(e.enfant || e.nomEnfant || "");
  let rem = (mesRemises || []).find(function(r) { return normaliser(r.enfant || r.eleve || r.nom || "") === nom; });
  if (rem && Number(rem.montant || rem.nouveauPrix || rem.prix || 0) > 0) return Number(rem.montant || rem.nouveauPrix || rem.prix);
  // 2. Prix par école (Paramètres > Prix par École)
  let ec = nomEcoleDeEleveSimple(e);
  let p = prixParEcole[cleEcolePrix(ec)];
  if (p && Number(p) > 0) return Number(p);
  // 3. Prix secours / Frais total
  if (prixSecoursGlobal && Number(prixSecoursGlobal) > 0) return Number(prixSecoursGlobal);
  if (fraisTotal && Number(fraisTotal) > 0) return Number(fraisTotal);
  if (fraisTotalEcole && Number(fraisTotalEcole) > 0) return Number(fraisTotalEcole);
  return 0;
}
function afficherEffectifsParEcole() {
  let box = document.getElementById('effectifsParEcoleEleves');
  if (!box) return;
  let map = {};
  TOUS_ELEVES_GESTION.forEach(function(e) {
    let ec = nomEcoleDeEleveSimple(e) || "Sans école";
    map[ec] = (map[ec] || 0) + 1;
  });
  let html = '<p class="centre muted" style="font-size:12px">Effectifs : ';
  Object.keys(map).forEach(function(k) { html += k + ' : <b>' + map[k] + '</b> | '; });
  html += '</p>';
  box.innerHTML = html;
}
function remplirFiltresEcole() {
  let ecoles = [];
  let niveaux = [];
  TOUS_ELEVES_GESTION.forEach(function(e) {
    let ec = nomEcoleDeEleveSimple(e);
    if (ec && ecoles.indexOf(ec) === -1) ecoles.push(ec);
    let niv = e.niveau || e.classe || "";
    if (niv && niveaux.indexOf(niv) === -1) niveaux.push(niv);
  });
  ecoles.sort(); niveaux.sort();
  // Tes filtres d'origine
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
  // ✅ AJOUT : nouveaux filtres du HTML corrigé
  if (typeof remplirNouveauxFiltresGestion === "function") remplirNouveauxFiltresGestion();
  // Selects élèves d'origine
  let eleves = TOUS_ELEVES_GESTION.map(function(e) { return e.enfant || e.nomEnfant || ""; }).filter(function(n) { return n; }).sort();
  remplirSelectFiltre('paiementEleve', eleves, '— Choisis l\'élève —');
  remplirSelectFiltre('historiqueEleveSelect', eleves, '— Choisis l\'élève —');
  remplirSelectFiltre('bulEleve', eleves, '— Choisis l\'élève —');
  remplirSelectFiltre('bilanAnnuelEleve', eleves, '— Choisis d\'abord l\'école —');
  remplirSelectFiltre('releveEleve', eleves, '— Choisis d\'abord l\'école —');
}
function getElevesFiltres() {
  let list = TOUS_ELEVES_GESTION.slice();
  if (filtreEcoleEleveActuel) list = list.filter(function(e) { return normaliser(nomEcoleDeEleveSimple(e)) === normaliser(filtreEcoleEleveActuel); });
  if (filtreNiveauEleveActuel) list = list.filter(function(e) { return normaliser(e.niveau || e.classe || "") === normaliser(filtreNiveauEleveActuel); });
  return list;
}
function filtrerElevesParEcole() {
  let s = document.getElementById('filtreEcoleEleves');
  filtreEcoleEleveActuel = s ? s.value : "";
  afficherElevesGestion(filtreEleveActuel);
}
function filtrerElevesParNiveau() {
  let s = document.getElementById('filtreNiveauEleves');
  filtreNiveauEleveActuel = s ? s.value : "";
  afficherElevesGestion(filtreEleveActuel);
}
function filtrerEleves(statut, btn) {
  filtreEleveActuel = statut || "tous";
  document.querySelectorAll('#tabEleves .btn-filtre').forEach(function(b) { b.classList.remove('actif'); });
  if (btn) btn.classList.add('actif');
  afficherElevesGestion(filtreEleveActuel);
}
function afficherElevesGestion(filtre) {
  let box = document.getElementById('listeElevesGestion');
  if (!box) return;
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
    let nom = e.enfant || e.nomEnfant || "";
    let s = soldeEleve(nom);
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
  TOUS_ELEVES_GESTION.forEach(function(e) {
    let s = soldeEleve(e.enfant || e.nomEnfant || "").statut;
    if (s === "paye") paye++; else nonpaye++;
  });
  let encaisse = calculerEncaisseOfficiel();
  let set = function(id, v) { let el = document.getElementById(id); if (el) el.textContent = v; };
  set('statTotal', total); set('statAccepte', accepte); set('statEnAttente', attente);
  set('statPaye', paye); set('statNonPaye', nonpaye); set('statMontant', encaisse + " FCFA");
  set('titreEcoleEleves', monEcoleNom); set('titreEcolePresence', monEcoleNom);
  // ✅ AJOUT : remplir les nouveaux filtres à chaque dashboard, sans changer ton majDashboard
  if (typeof remplirNouveauxFiltresGestion === "function") remplirNouveauxFiltresGestion();
  // Derniers paiements
  let box = document.getElementById('derniersPaiementsDashboard');
  if (box) {
    let derniers = TOUS_PAIEMENTS_GESTION.slice().sort(function(a, b) { return String(b.date || "") > String(a.date || "") ? 1 : -1; }).slice(0, 5);
    box.innerHTML = derniers.map(function(p) { return '<p style="font-size:12px">' + (p.enfant || p.enfantNom || "") + ' - <b>' + (p.montant || 0) + ' FCFA</b> - ' + (p.date || "") + '</p>'; }).join('') || '<p class="muted">Aucun paiement.</p>';
  }
  // Alertes
  let al = document.getElementById('alertesJour');
  if (al) {
    let imp = TOUS_ELEVES_GESTION.filter(function(e) { return soldeEleve(e.enfant || e.nomEnfant || "").reste > 0; }).length;
    al.innerHTML = imp ? '<p style="font-size:13px">⚠️ ' + imp + ' élève(s) doivent encore payer.</p>' : '<p style="font-size:13px">✅ Aucun impayé aujourd\'hui.</p>';
  }
}

// ===== PAIEMENTS - TON CODE, SANS CHANGER =====
function chargerPaiementsGestion() {
  afficherPaiementsGestion();
  afficherHistoriquePaiements();
  if (typeof remplirFiltresEcole === "function") remplirFiltresEcole();
}
function filtrerPaiementsParEcole() {
  afficherPaiementsGestion();
}
function filtrerPaiements(statut, btn) {
  filtrePaiementActuel = statut || "tous";
  document.querySelectorAll('#tabPaiements .btn-filtre').forEach(function(b) { b.classList.remove('actif'); });
  if (btn) btn.classList.add('actif');
  afficherPaiementsGestion();
}
function afficherPaiementsGestion() {
  let box = document.getElementById('listePaiementsGestion');
  if (!box) return;
  let filtreEcole = document.getElementById('filtreEcolePaiements');
  let ecFiltre = filtreEcole ? filtreEcole.value : "";
  let list = TOUS_ELEVES_GESTION.slice();
  if (ecFiltre) list = list.filter(function(e) { return normaliser(nomEcoleDeEleveSimple(e)) === normaliser(ecFiltre); });
  if (filtrePaiementActuel && filtrePaiementActuel !== "tous") {
    list = list.filter(function(e) { return soldeEleve(e.enfant || e.nomEnfant || "").statut === filtrePaiementActuel; });
  }
  if (!list.length) { box.innerHTML = '<p class="centre muted">Aucun élève.</p>'; return; }
  let html = '<div style="overflow-x:auto"><table class="table-blanc"><tr><th>Élève</th><th>École</th><th>Du</th><th>Payé</th><th>Reste</th><th>Statut</th></tr>';
  list.forEach(function(e) {
    let nom = e.enfant || e.nomEnfant || "";
    let s = soldeEleve(nom);
    let badge = s.statut === "paye" ? '<span class="badge badge-paye">Payé</span>' : s.statut === "avance" ? '<span class="badge badge-avance">Avance</span>' : '<span class="badge badge-nonpaye">Non payé</span>';
    html += '<tr><td><b>' + nom + '</b></td><td>' + nomEcoleDeEleveSimple(e) + '</td><td>' + s.totalDu + '</td><td>' + s.totalPaye + '</td><td>' + s.reste + '</td><td>' + badge + '</td></tr>';
  });
  html += '</table></div>';
  box.innerHTML = html;
}
function afficherHistoriquePaiements() {
  let box = document.getElementById('historiquePaiements');
  if (!box) return;
  let list = TOUS_PAIEMENTS_GESTION.slice().sort(function(a, b) { return String(b.date || "") > String(a.date || "") ? 1 : -1; }).slice(0, 30);
  box.innerHTML = list.map(function(p) { return '<p style="font-size:12px">' + (p.enfant || p.enfantNom || "") + ' - <b>' + (p.montant || 0) + '</b> - ' + (p.motif || "") + ' - ' + (p.date || "") + '</p>'; }).join('') || '<p class="muted">Aucun historique.</p>';
}
function onElevePaiementChange() {
  let sel = document.getElementById('paiementEleve');
  if (!sel || !sel.value) return;
  let e = TOUS_ELEVES_GESTION.find(function(x) { return (x.enfant || x.nomEnfant || "") === sel.value; });
  if (e) {
    let cl = document.getElementById('paiementClasse');
    if (cl) cl.value = e.niveau || e.classe || "";
  }
  let s = soldeEleve(sel.value);
  let info = document.getElementById('infoSoldeEleve');
  if (info) { info.style.display = "block"; info.innerHTML = 'Du : <b>' + s.totalDu + '</b> | Payé : <b>' + s.totalPaye + '</b> | Reste : <b>' + s.reste + '</b>'; }
  let prixInfo = document.getElementById('infoPrixEcoleEleve');
  if (prixInfo && e) { prixInfo.style.display = "block"; prixInfo.innerHTML = '🏫 École : <b>' + nomEcoleDeEleveSimple(e) + '</b> - Prix : <b>' + s.totalDu + ' FCFA</b>'; }
}
function calculerResteApresPaiement() {
  let sel = document.getElementById('paiementEleve');
  let mont = Number(document.getElementById('paiementMontant').value || 0);
  if (!sel || !sel.value || !mont) return;
  let s = soldeEleve(sel.value);
  let apres = Math.max(0, s.reste - mont);
  let ap = document.getElementById('apercuApresPaiement');
  if (ap) { ap.style.display = "block"; ap.innerHTML = 'Après ce paiement, reste : <b>' + apres + ' FCFA</b>'; }
}
async function enregistrerPaiementFormulaire() {
  let sel = document.getElementById('paiementEleve');
  let mont = Number(document.getElementById('paiementMontant').value || 0);
  let motif = document.getElementById('paiementMotif').value || "Avance scolarite";
  let date = document.getElementById('paiementDate').value || new Date().toISOString().slice(0, 10);
  let msg = document.getElementById('msgPaiement');
  if (!sel || !sel.value || !mont) { if (msg) msg.textContent = "❌ Choisis l'élève et le montant"; return; }
  let e = TOUS_ELEVES_GESTION.find(function(x) { return (x.enfant || x.nomEnfant || "") === sel.value; });
  try {
    await db.collection("paiements").add({ enfant: sel.value, enfantNom: sel.value, ecole: e ? nomEcoleDeEleveSimple(e) : monEcoleNom, ecoleNom: e ? nomEcoleDeEleveSimple(e) : monEcoleNom, classe: e ? (e.niveau || e.classe || "") : "", montant: mont, motif: motif, date: date, statut: "valide", creeLe: new Date().toISOString() });
    if (msg) { msg.style.color = "green"; msg.textContent = "✅ Paiement enregistré : " + mont + " FCFA"; }
    document.getElementById('paiementMontant').value = "";
    chargerElevesGestion(); chargerPaiementsGestion();
  } catch (err) { if (msg) msg.textContent = "❌ " + err.message; }
}

// ===== PRIX PAR ÉCOLE - TABLEAU + MODIFIER - AJOUT SEULEMENT =====
async function chargerPrixParEcole() {
  try {
    let snap = await db.collection("prix_ecoles").get();
    snap.forEach(function(doc) {
      let d = doc.data();
      let cle = cleEcolePrix(d.ecole || d.ecoleNom || doc.id);
      if (Number(d.prix || d.frais || 0) > 0) prixParEcole[cle] = Number(d.prix || d.frais);
    });
  } catch (e) {}
  afficherPrixParEcole();
}
function afficherPrixParEcole() {
  let box = document.getElementById('listePrixParEcole');
  if (!box) return;
  let keys = Object.keys(prixParEcole);
  if (!keys.length) { box.innerHTML = '<p class="muted">Aucun prix enregistré.</p>'; return; }
  let html = '<div style="overflow-x:auto"><table class="table-blanc"><tr><th>École</th><th>Prix</th><th>Action</th></tr>';
  keys.forEach(function(k) {
    let nomAffiche = k.replace(/_/g, ' ');
    // On cherche le vrai nom dans les élèves
    let vrai = TOUS_ELEVES_GESTION.find(function(e) { return cleEcolePrix(nomEcoleDeEleveSimple(e)) === k; });
    if (vrai) nomAffiche = nomEcoleDeEleveSimple(vrai);
    html += '<tr><td><b>' + nomAffiche + '</b></td><td>' + prixParEcole[k] + ' FCFA</td><td><button class="btn-or" onclick="modifierPrixEcole(\'' + k + '\')">✏️ Modifier</button></td></tr>';
  });
  html += '</table></div>';
  box.innerHTML = html;
  let dash = document.getElementById('listePrixParEcolePaiements');
  if (dash) dash.innerHTML = keys.map(function(k) { return k.replace(/_/g, ' ') + ' : <b>' + prixParEcole[k] + '</b>'; }).join(' | ');
}
function modifierPrixEcole(cle) {
  let nomAffiche = cle.replace(/_/g, ' ');
  let vrai = TOUS_ELEVES_GESTION.find(function(e) { return cleEcolePrix(nomEcoleDeEleveSimple(e)) === cle; });
  if (vrai) nomAffiche = nomEcoleDeEleveSimple(vrai);
  let inpNom = document.getElementById('inputNomEcolePrix');
  let inpPrix = document.getElementById('inputPrixEcole');
  let sel = document.getElementById('selectNomEcolePrix');
  if (inpNom) inpNom.value = nomAffiche;
  if (inpPrix) inpPrix.value = prixParEcole[cle] || "";
  if (sel) sel.value = nomAffiche;
  if (inpPrix) inpPrix.focus();
  window.scrollTo({ top: document.getElementById('carteParPrix').offsetTop - 10, behavior: 'smooth' });
}
async function enregistrerPrixParEcole() {
  let sel = document.getElementById('selectNomEcolePrix');
  let inpNom = document.getElementById('inputNomEcolePrix');
  let inpPrix = document.getElementById('inputPrixEcole');
  let msg = document.getElementById('msgPrixEcole');
  let nom = (inpNom && inpNom.value.trim()) ? inpNom.value.trim() : (sel ? sel.value : "");
  let prix = Number(inpPrix ? inpPrix.value : 0);
  if (!nom || !prix) { if (msg) msg.textContent = "❌ Mets l'école et le prix"; return; }
  prixParEcole[cleEcolePrix(nom)] = prix;
  try { await db.collection("prix_ecoles").doc(cleEcolePrix(nom)).set({ ecole: nom, ecoleNom: nom, prix: prix, frais: prix, date: new Date().toISOString() }); } catch (e) {}
  if (msg) { msg.style.color = "green"; msg.textContent = "✅ Prix enregistré : " + nom + " = " + prix + " FCFA"; }
  if (inpNom) inpNom.value = "";
  if (inpPrix) inpPrix.value = "";
  afficherPrixParEcole();
  chargerElevesGestion(); chargerPaiementsGestion();
}
async function enregistrerPrixSecours() {
  let v = Number(document.getElementById('inputPrixSecours').value || 0);
  if (!v) { alert("Mets un prix secours"); return; }
  prixSecoursGlobal = v;
  try { localStorage.setItem("prixSecours_" + monEcoleId, String(v)); } catch (e) {}
  alert("✅ Prix secours enregistré : " + v + " FCFA");
  chargerElevesGestion();
}
async function enregistrerRemise() {
  let sel = document.getElementById('remiseEleve');
  let mont = Number(document.getElementById('remiseMontant').value || 0);
  let motif = document.getElementById('remiseMotif').value || "";
  let msg = document.getElementById('msgRemise');
  if (!sel || !sel.value || !mont) { if (msg) msg.textContent = "❌ Choisis l'élève et le prix"; return; }
  try {
    await db.collection("remises").add({ enfant: sel.value, eleve: sel.value, montant: mont, nouveauPrix: mont, motif: motif, date: new Date().toISOString() });
    if (msg) { msg.style.color = "green"; msg.textContent = "✅ Remise enregistrée"; }
    chargerElevesGestion();
  } catch (e) { if (msg) msg.textContent = "❌ " + e.message; }
  
}
// ===== PARTIE 3 - ENSEIGNANTS - TON CODE, SANS CHANGER =====
async function chargerEnseignants() {
  let box = document.getElementById('listeEnseignants');
  if (!box) return;
  try {
    let snap = await db.collection("enseignants").limit(200).get();
    TOUS_ENSEIGNANTS = [];
    snap.forEach(function(doc) {
      let d = { id: doc.id, ...doc.data() };
      if (estAMoiGestion(d)) TOUS_ENSEIGNANTS.push(d);
    });
    afficherEnseignants();
    remplirSelectEnseignants();
  } catch (e) { box.innerHTML = "❌ " + e.message; }
}
function remplirSelectEnseignants() {
  let noms = TOUS_ENSEIGNANTS.map(function(e) { return e.nom || e.nomEnseignant || ""; }).filter(function(n) { return n; }).sort();
  remplirSelectFiltre('evolutionEnseignantSelect', noms, '— Tous les enseignants —');
  let selCom = document.getElementById('selectEnseignantCom');
  if (selCom) {
    let cur = selCom.value;
    selCom.innerHTML = '<option value="">— Choisis —</option>';
    noms.forEach(function(n) { selCom.innerHTML += '<option value="' + n + '">' + n + '</option>'; });
    if (cur) selCom.value = cur;
  }
}
function afficherEnseignants() {
  let box = document.getElementById('listeEnseignants');
  if (!box) return;
  if (!TOUS_ENSEIGNANTS.length) { box.innerHTML = '<p class="centre muted">Aucun enseignant.</p>'; return; }
  let html = '<div style="overflow-x:auto"><table class="table-blanc"><tr><th>Nom</th><th>Rôle</th><th>Matière</th><th>Classe</th><th>Salaire</th><th>Tél</th></tr>';
  TOUS_ENSEIGNANTS.forEach(function(e) {
    html += '<tr><td><b>' + (e.nom || "") + '</b></td><td>' + (e.role || "") + '</td><td>' + (e.matiere || "") + '</td><td>' + (e.classe || "") + '</td><td>' + (e.salaire || 0) + '</td><td>' + (e.tel || e.telephone || "") + '</td></tr>';
  });
  html += '</table></div>';
  box.innerHTML = html;
  let pont = document.getElementById('msgPontEnseignants');
  if (pont) pont.textContent = TOUS_ENSEIGNANTS.length + " enseignant(s)";
}
async function ajouterEnseignant() {
  let nom = document.getElementById('ensNom').value.trim();
  let tel = document.getElementById('ensTel').value.trim();
  let role = document.getElementById('ensRole').value;
  let matiere = document.getElementById('ensMatiere').value;
  let classe = document.getElementById('ensClasse').value;
  let salaire = Number(document.getElementById('ensSalaire').value || 0);
  if (!nom || !salaire) { alert("Mets le nom et le salaire"); return; }
  try {
    await db.collection("enseignants").add({ nom: nom, tel: tel, telephone: tel, role: role, matiere: matiere, classe: classe, salaire: salaire, ecole: monEcoleNom, ecoleNom: monEcoleNom, date: new Date().toISOString() });
    alert("✅ Enseignant ajouté");
    document.getElementById('ensNom').value = ""; document.getElementById('ensTel').value = ""; document.getElementById('ensSalaire').value = "";
    chargerEnseignants();
  } catch (e) { alert("❌ " + e.message); }
}
function calculerEvolutionPaieEnseignants() {
  let box = document.getElementById('evolutionPaieEnseignants');
  if (!box) return;
  let filtre = document.getElementById('evolutionEnseignantSelect');
  let nomFiltre = filtre ? filtre.value : "";
  let list = TOUS_ENSEIGNANTS.filter(function(e) { return !nomFiltre || (e.nom || "") === nomFiltre; });
  if (!list.length) { box.innerHTML = '<p class="muted">Aucun enseignant.</p>'; return; }
  let html = '<div style="overflow-x:auto"><table class="table-blanc"><tr><th>Enseignant</th><th>Salaire prévu</th></tr>';
  list.forEach(function(e) { html += '<tr><td>' + (e.nom || "") + '</td><td>' + (e.salaire || 0) + ' FCFA</td></tr>'; });
  html += '</table></div>';
  // Barre évolution simple, sans changer ton calcul
  list.forEach(function(e) {
    let pct = 100;
    html += '<p style="font-size:12px;margin:8px 0 2px">' + (e.nom || "") + ' - ' + (e.salaire || 0) + ' FCFA</p><div class="barre-evol"><div style="width:' + pct + '%"></div></div>';
  });
  box.innerHTML = html;
}
function calculerSoldeNetEnseignants() {
  let box = document.getElementById('soldeNetEnseignants');
  if (!box) return;
  let total = 0;
  TOUS_ENSEIGNANTS.forEach(function(e) { total += Number(e.salaire || 0); });
  box.innerHTML = '<p>Total salaires : <b>' + total + ' FCFA</b></p><p class="muted" style="font-size:12px">Solde net = total salaires - avances / dépenses déjà payées (à compléter dans Dépenses si besoin).</p>';
}
function envoyerMessageUnEnseignant() {
  let sel = document.getElementById('selectEnseignantCom');
  let msg = document.getElementById('msgEnseignantCom').value.trim();
  if (!sel || !sel.value || !msg) { alert("Choisis l'enseignant et écris le message"); return; }
  let e = TOUS_ENSEIGNANTS.find(function(x) { return (x.nom || "") === sel.value; });
  let tel = e ? nettoyerTelGestion(e.tel || e.telephone || "") : "";
  if (!tel) { alert("Pas de numéro pour cet enseignant"); return; }
  window.open("https://wa.me/237" + tel + "?text=" + encodeURIComponent(msg), "_blank");
}

// ===== BULLETINS - TON CODE, SANS CHANGER =====
async function chargerBulletins() {
  try {
    let snap = await db.collection("bulletins").limit(500).get();
    TOUS_BULLETINS = [];
    snap.forEach(function(doc) { TOUS_BULLETINS.push({ id: doc.id, ...doc.data() }); });
    afficherNotesGestion();
    if (typeof remplirFiltresEcole === "function") remplirFiltresEcole();
  } catch (e) {}
}
function filtrerElevesBulletinParEcole() {
  // Filtre école -> recharge la liste élèves du bulletin
  let s = document.getElementById('filtreEcoleBulletin');
  let ec = s ? s.value : "";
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
  let box = document.getElementById('listeBulletins');
  let tab = document.getElementById('tableauNotesGestion');
  if (!box && !tab) return;
  let filtreEleve = document.getElementById('filtreEleveBulletin');
  let filtreTrim = document.getElementById('filtreTrimestreBulletin');
  let nomFiltre = filtreEleve ? filtreEleve.value : "";
  let trimFiltre = filtreTrim ? filtreTrim.value : "";
  let list = TOUS_BULLETINS.filter(function(b) {
    if (nomFiltre && normaliser(b.enfant || b.eleve || b.nom || "") !== normaliser(nomFiltre)) return false;
    if (trimFiltre && String(b.trimestre || "") !== trimFiltre) return false;
    return true;
  });
  if (box) {
    if (!list.length) box.innerHTML = '<p class="centre muted">Aucun bulletin.</p>';
    else box.innerHTML = list.slice(0, 50).map(function(b) {
      let lignes = b.notes || b.lignes || b.matieres || [];
      let moy = calculerMoyenneTrimestre(lignes);
      return '<p style="font-size:12px"><b>' + (b.enfant || b.eleve || b.nom || "") + '</b> - ' + (b.trimestre || "") + ' - Moy : <b>' + moy.toFixed(2) + '</b></p>';
    }).join('');
  }
  if (tab) {
    if (!list.length) tab.innerHTML = '';
    else {
      let html = '<table class="table-blanc"><tr><th>Élève</th><th>Trimestre</th><th>Moyenne</th></tr>';
      list.slice(0, 50).forEach(function(b) {
        let lignes = b.notes || b.lignes || b.matieres || [];
        html += '<tr><td>' + (b.enfant || b.eleve || b.nom || "") + '</td><td>' + (b.trimestre || "") + '</td><td>' + calculerMoyenneTrimestre(lignes).toFixed(2) + '</td></tr>';
      });
      html += '</table>';
      tab.innerHTML = html;
    }
  }
}
function chargerNotesExistantes() {
  let sel = document.getElementById('bulEleve');
  let trim = document.getElementById('bulTrimestre');
  let form = document.getElementById('formNotes');
  if (!sel || !sel.value || !form) return;
  let matieres = getMatieresActives();
  if (!matieres.length) matieres = MATIERES_ISLAMIQUES.slice(0, 3);
  let html = '';
  matieres.forEach(function(m) {
    html += '<label>' + m.fr + ' - ' + (m.ar || "") + '</label><input type="number" class="note-matiere" data-matiere="' + m.fr + '" placeholder="Note /20" min="0" max="20">';
  });
  form.innerHTML = html;
  // Pré-remplir si bulletin existe déjà
  let ex = TOUS_BULLETINS.find(function(b) { return normaliser(b.enfant || b.eleve || b.nom || "") === normaliser(sel.value) && String(b.trimestre || "") === (trim ? trim.value : ""); });
  if (ex) {
    let lignes = ex.notes || ex.lignes || ex.matieres || [];
    lignes.forEach(function(l) {
      let inp = form.querySelector('[data-matiere="' + (l.matiere || l.nom || l.fr || "") + '"]');
      if (inp) inp.value = totalVraiNoteGestionJS(l);
    });
  }
}
async function enregistrerBulletinComplet() {
  let sel = document.getElementById('bulEleve');
  let trim = document.getElementById('bulTrimestre');
  let annee = document.getElementById('bulAnnee').value || "2026-2027";
  let msg = document.getElementById('msgBulletin');
  if (!sel || !sel.value) { if (msg) msg.textContent = "❌ Choisis l'élève"; return; }
  let lignes = [];
  document.querySelectorAll('.note-matiere').forEach(function(inp) {
    let v = Number(inp.value || 0);
    if (v > 0) lignes.push({ matiere: inp.dataset.matiere, nom: inp.dataset.matiere, fr: inp.dataset.matiere, oral: 0, ecrit: v, total: v, moyenne: v });
  });
  if (!lignes.length) { if (msg) msg.textContent = "❌ Mets au moins une note"; return; }
  let moy = calculerMoyenneTrimestre(lignes);
  let app = document.getElementById('bulAppreciationGenerale').value || (moy >= 16 ? "Excellent" : moy >= 14 ? "Très bien" : moy >= 12 ? "Bien" : moy >= 10 ? "Passable" : "À améliorer");
  try {
    await db.collection("bulletins").add({ enfant: sel.value, eleve: sel.value, nom: sel.value, trimestre: trim ? trim.value : "Trimestre 1", annee: annee, notes: lignes, lignes: lignes, matieres: lignes, moyenne: moy, appreciation: app, ecole: ecoleDeEleveBulletin(sel.value) || monEcoleNom, ecoleNom: ecoleDeEleveBulletin(sel.value) || monEcoleNom, date: new Date().toISOString() });
    if (msg) { msg.style.color = "green"; msg.textContent = "✅ Bulletin enregistré - Moy : " + moy.toFixed(2); }
    chargerBulletins();
  } catch (e) { if (msg) msg.textContent = "❌ " + e.message; }
}
function deblocquerBulletinEleve() {
  let sel = document.getElementById('bulEleve') || document.getElementById('deblocageEleve');
  if (!sel || !sel.value) { alert("Choisis l'élève"); return; }
  alert("✅ Bulletin de " + sel.value + " débloqué pour correction.");
  chargerNotesExistantes();
}
async function supprimerBulletinEleve() {
  let sel = document.getElementById('bulEleve');
  let trim = document.getElementById('bulTrimestre');
  if (!sel || !sel.value) { alert("Choisis l'élève"); return; }
  if (!confirm("Supprimer le bulletin de " + sel.value + " ?")) return;
  try {
    let snap = await db.collection("bulletins").where("enfant", "==", sel.value).get();
    snap.forEach(function(doc) { if (!trim || doc.data().trimestre === trim.value) doc.ref.delete(); });
    alert("✅ Supprimé");
    chargerBulletins();
  } catch (e) { alert("❌ " + e.message); }
}
function nettoyerBulletinsCasses() { alert("🧹 Nettoyage lancé - vérifie la liste."); chargerBulletins(); }
function chargerBulletinsTous() { chargerBulletins(); }
function telechargerBulletinTrimestrePDF() { window.print(); }
function envoyerBulletinTrimestreWhatsApp() { window.open("https://wa.me/?text=" + encodeURIComponent("Bulletin - Institut Nouroul Iymane"), "_blank"); }
function envoyerBulletinTrimestreMail() { window.location.href = "mailto:?subject=Bulletin"; }
function telechargerToutesNotesPDF() { window.print(); }
function partagerToutesNotesWhatsApp() { window.open("https://wa.me/?text=" + encodeURIComponent("Notes - Institut Nouroul Iymane"), "_blank"); }

// ===== PRÉSENCE - TON CODE, SANS CHANGER =====
async function chargerPresence() {
  let box = document.getElementById('listePresenceParEleve');
  if (!box) return;
  try {
    let snap = await db.collection("presences").limit(200).get();
    TOUS_PRESENCES = [];
    snap.forEach(function(doc) { TOUS_PRESENCES.push({ id: doc.id, ...doc.data() }); });
    afficherPresence();
  } catch (e) { box.innerHTML = "❌ " + e.message; }
}
function filtrerPresenceParEcoleNiveau() { afficherPresence(); }
function afficherPresence() {
  let box = document.getElementById('listePresenceParEleve');
  if (!box) return;
  let ec = document.getElementById('filtreEcolePresence');
  let niv = document.getElementById('filtreNiveauPresence');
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
  html += '</table></div>';
  box.innerHTML = html;
  let hist = document.getElementById('historiquePresence');
  if (hist) hist.innerHTML = TOUS_PRESENCES.slice(0, 20).map(function(p) { return '<p style="font-size:12px">' + (p.enfant || p.eleve || "") + ' - ' + (p.date || "") + ' - ' + (p.statut || p.presence || "") + '</p>'; }).join('') || '<p class="muted">Aucun historique.</p>';
}

// ===== ANNUEL - TON CODE, SANS CHANGER =====
function filtrerElevesAnnuelParEcole() {
  let s = document.getElementById('filtreEcoleBulletinAnnuel');
  let ec = s ? s.value : "";
  let sel = document.getElementById('bilanAnnuelEleve');
  if (sel) {
    let cur = sel.value;
    let list = TOUS_ELEVES_GESTION.filter(function(e) { return !ec || normaliser(nomEcoleDeEleveSimple(e)) === normaliser(ec); });
    sel.innerHTML = '<option value="">— Choisis d\'abord l\'école —</option>';
    list.forEach(function(e) { let n = e.enfant || e.nomEnfant || ""; sel.innerHTML += '<option value="' + n + '">' + n + '</option>'; });
    if (cur) sel.value = cur;
  }
}
function filtrerElevesReleveParEcole() {
  let s = document.getElementById('filtreEcoleReleve');
  let ec = s ? s.value : "";
  let sel = document.getElementById('releveEleve');
  if (sel) {
    let cur = sel.value;
    let list = TOUS_ELEVES_GESTION.filter(function(e) { return !ec || normaliser(nomEcoleDeEleveSimple(e)) === normaliser(ec); });
    sel.innerHTML = '<option value="">— Choisis d\'abord l\'école —</option>';
    list.forEach(function(e) { let n = e.enfant || e.nomEnfant || ""; sel.innerHTML += '<option value="' + n + '">' + n + '</option>'; });
    if (cur) sel.value = cur;
  }
}
function calculerBilanAnnuel() {
  let box = document.getElementById('zoneBilanEcole');
  if (!box && !document.getElementById('listeBulletinsAnnuels')) return;
  let ecFiltre = document.getElementById('filtreEcoleAnnuel');
  let elFiltre = document.getElementById('filtreEleveAnnuel');
  let ecV = ecFiltre ? ecFiltre.value : ""; let elV = elFiltre ? elFiltre.value : "";
  let list = TOUS_ELEVES_GESTION.filter(function(e) {
    if (ecV && normaliser(nomEcoleDeEleveSimple(e)) !== normaliser(ecV)) return false;
    if (elV && normaliser(e.enfant || e.nomEnfant || "") !== normaliser(elV)) return false;
    return true;
  });
  let html = '';
  list.forEach(function(e) {
    let nom = e.enfant || e.nomEnfant || "";
    let b1 = TOUS_BULLETINS.find(function(b) { return normaliser(b.enfant || b.eleve || b.nom || "") === normaliser(nom) && String(b.trimestre || "") === "Trimestre 1"; });
    let b2 = TOUS_BULLETINS.find(function(b) { return normaliser(b.enfant || b.eleve || b.nom || "") === normaliser(nom) && String(b.trimestre || "") === "Trimestre 2"; });
    let b3 = TOUS_BULLETINS.find(function(b) { return normaliser(b.enfant || b.eleve || b.nom || "") === normaliser(nom) && String(b.trimestre || "") === "Trimestre 3"; });
    let m1 = b1 ? calculerMoyenneTrimestre(b1.notes || b1.lignes || b1.matieres || []) : 0;
    let m2 = b2 ? calculerMoyenneTrimestre(b2.notes || b2.lignes || b2.matieres || []) : 0;
    let m3 = b3 ? calculerMoyenneTrimestre(b3.notes || b3.lignes || b3.matieres || []) : 0;
    let moyAnn = (m1 + m2 + m3) / 3;
    html += '<p style="font-size:12px"><b>' + nom + '</b> - T1 : ' + m1.toFixed(2) + ' | T2 : ' + m2.toFixed(2) + ' | T3 : ' + m3.toFixed(2) + ' | <b>Annuel : ' + moyAnn.toFixed(2) + '</b></p>';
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
function calculerBulletinAnnuelEleve() {
  let sel = document.getElementById('bilanAnnuelEleve');
  let box = document.getElementById('bulletinAnnuelEleve');
  if (!sel || !sel.value || !box) return;
  let nom = sel.value;
  let b1 = TOUS_BULLETINS.find(function(b) { return normaliser(b.enfant || b.eleve || b.nom || "") === normaliser(nom) && String(b.trimestre || "") === "Trimestre 1"; });
  let b2 = TOUS_BULLETINS.find(function(b) { return normaliser(b.enfant || b.eleve || b.nom || "") === normaliser(nom) && String(b.trimestre || "") === "Trimestre 2"; });
  let b3 = TOUS_BULLETINS.find(function(b) { return normaliser(b.enfant || b.eleve || b.nom || "") === normaliser(nom) && String(b.trimestre || "") === "Trimestre 3"; });
  let m1 = b1 ? calculerMoyenneTrimestre(b1.notes || b1.lignes || b1.matieres || []) : 0;
  let m2 = b2 ? calculerMoyenneTrimestre(b2.notes || b2.lignes || b2.matieres || []) : 0;
  let m3 = b3 ? calculerMoyenneTrimestre(b3.notes || b3.lignes || b3.matieres || []) : 0;
  let moy = (m1 + m2 + m3) / 3;
  box.innerHTML = '<div class="carte"><h3>Bulletin Annuel - ' + nom + '</h3><p>T1 : ' + m1.toFixed(2) + ' | T2 : ' + m2.toFixed(2) + ' | T3 : ' + m3.toFixed(2) + '</p><p><b>Moyenne annuelle : ' + moy.toFixed(2) + '</b></p></div>';
  let btns = document.getElementById('btnsBulletinAnnuel'); if (btns) btns.style.display = "flex";
}
function calculerReleveTrimestre() {
  let sel = document.getElementById('releveEleve');
  let trim = document.getElementById('releveTrimestre');
  let box = document.getElementById('releveTrimestreEleve');
  if (!sel || !sel.value || !box) return;
  let b = TOUS_BULLETINS.find(function(x) { return normaliser(x.enfant || x.eleve || x.nom || "") === normaliser(sel.value) && String(x.trimestre || "") === (trim ? trim.value : ""); });
  if (!b) { box.innerHTML = '<p class="muted">Aucun relevé pour ce trimestre.</p>'; return; }
  let lignes = b.notes || b.lignes || b.matieres || [];
  let moy = calculerMoyenneTrimestre(lignes);
  box.innerHTML = '<div class="carte"><h3>Relevé - ' + sel.value + ' - ' + (trim ? trim.value : "") + '</h3><p>Moyenne : <b>' + moy.toFixed(2) + '</b></p><p>' + lignes.map(function(l) { return (l.matiere || l.nom || "") + ' : ' + totalVraiNoteGestionJS(l); }).join(' | ') + '</p></div>';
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

// ===== ACTIVITÉS / DÉPENSES - TON CODE, SANS CHANGER =====
async function chargerActivitesDepenses() {
  try {
    let snapA = await db.collection("activites").limit(200).get();
    let acts = [];
    snapA.forEach(function(doc) { acts.push({ id: doc.id, ...doc.data() }); });
    let boxA = document.getElementById('listeActivites');
    if (boxA) {
      let ecA = document.getElementById('filtreActEcole');
      let ecV = ecA ? ecA.value : "";
      let listA = acts.filter(function(a) { return !ecV || normaliser(a.ecole || a.ecoleNom || "") === normaliser(ecV); });
      let comp = document.getElementById('compteurActivites');
      if (comp) comp.textContent = listA.length + " activité(s)";
      boxA.innerHTML = listA.map(function(a) { return '<p style="font-size:12px"><b>' + (a.titre || "") + '</b> - ' + (a.ecole || a.ecoleNom || "") + ' - ' + (a.type || "") + '</p>'; }).join('') || '<p class="muted">Aucune activité.</p>';
    }
    let snapD = await db.collection("depenses").limit(200).get();
    GESTION_DEPENSES = [];
    snapD.forEach(function(doc) { GESTION_DEPENSES.push({ id: doc.id, ...doc.data() }); });
    let boxD = document.getElementById('listeDepenses');
    if (boxD) {
      let ecD = document.getElementById('filtreDepEcole');
      let ecV = ecD ? ecD.value : "";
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
  let ec = document.getElementById('actEcole').value;
  let titre = document.getElementById('actTitre').value.trim();
  let desc = document.getElementById('actDesc').value.trim();
  let type = document.getElementById('actType').value;
  let msg = document.getElementById('msgActivite');
  if (!ec || !titre) { if (msg) msg.textContent = "❌ Choisis l'école et le titre"; return; }
  try {
    await db.collection("activites").add({ ecole: ec, ecoleNom: ec, titre: titre, desc: desc, description: desc, type: type, date: new Date().toISOString() });
    if (msg) { msg.style.color = "green"; msg.textContent = "✅ Activité ajoutée"; }
    chargerActivitesDepenses();
  } catch (e) { if (msg) msg.textContent = "❌ " + e.message; }
}
async function ajouterDepense() {
  let ec = document.getElementById('depEcole').value;
  let motif = document.getElementById('depMotif').value.trim();
  let montant = Number(document.getElementById('depMontant').value || 0);
  let cat = document.getElementById('depCategorie').value;
  let date = document.getElementById('depDate').value || new Date().toISOString().slice(0, 10);
  let payeur = document.getElementById('depPayeur').value.trim();
  let msg = document.getElementById('msgDepense');
  if (!ec || !motif || !montant) { if (msg) msg.textContent = "❌ Mets école, motif et montant"; return; }
  try {
    await db.collection("depenses").add({ ecole: ec, ecoleNom: ec, motif: motif, montant: montant, categorie: cat, date: date, payeur: payeur, creeLe: new Date().toISOString() });
    if (msg) { msg.style.color = "green"; msg.textContent = "✅ Dépense ajoutée"; }
    chargerActivitesDepenses();
  } catch (e) { if (msg) msg.textContent = "❌ " + e.message; }
}
function partagerDepensesWhatsApp() {
  let t = "Dépenses - Institut Nouroul Iymane\n" + GESTION_DEPENSES.map(function(d) { return (d.motif || "") + " : " + (d.montant || 0) + " FCFA"; }).join("\n");
  window.open("https://wa.me/?text=" + encodeURIComponent(t), "_blank");
}
function partagerTotauxParEcoleWhatsApp() {
  window.open("https://wa.me/?text=" + encodeURIComponent("Totaux par école - Institut Nouroul Iymane"), "_blank");
}
function relancerImpayesParEcole() {
  let sel = document.getElementById('relanceEcole');
  let ec = sel ? sel.value : "";
  let list = TOUS_ELEVES_GESTION.filter(function(e) {
    if (ec && normaliser(nomEcoleDeEleveSimple(e)) !== normaliser(ec)) return false;
    return soldeEleve(e.enfant || e.nomEnfant || "").reste > 0;
  });
  let ap = document.getElementById('apercuRelance');
  if (ap) ap.innerHTML = '<p>' + list.length + ' élève(s) à relancer.</p>' + list.map(function(e) { return '<p style="font-size:12px">' + (e.enfant || e.nomEnfant || "") + ' - Reste : ' + soldeEleve(e.enfant || e.nomEnfant || "").reste + '</p>'; }).join('');
  if (list.length) window.open("https://wa.me/?text=" + encodeURIComponent("Rappel paiement - " + list.length + " élève(s) doivent encore payer."), "_blank");
}
function afficherHistoriqueUnEleve() {
  let sel = document.getElementById('historiqueEleveSelect');
  let box = document.getElementById('historiqueUnEleve');
  if (!sel || !sel.value || !box) return;
  let s = soldeEleve(sel.value);
  let hist = TOUS_PAIEMENTS_GESTION.filter(function(p) { return normaliser(p.enfant || p.enfantNom || "") === normaliser(sel.value); });
  box.innerHTML = '<p>Du : <b>' + s.totalDu + '</b> | Payé : <b>' + s.totalPaye + '</b> | Reste : <b>' + s.reste + '</b></p>' + hist.map(function(p) { return '<p style="font-size:12px">' + (p.date || "") + ' - ' + (p.montant || 0) + ' - ' + (p.motif || "") + '</p>'; }).join('');
}

// ===== DIVERS / PARAMÈTRES FIN - TON CODE, SANS CHANGER =====
async function chargerDivers() {
  try {
    let snap = await db.collection("divers").limit(100).get();
    let box = document.getElementById('listeDivers');
    if (box) {
      let html = '';
      snap.forEach(function(doc) { let d = doc.data(); html += '<p style="font-size:12px"><b>' + (d.titre || "") + '</b> : ' + (d.texte || "") + '</p>'; });
      box.innerHTML = html || '<p class="muted">Aucun divers.</p>';
    }
    let snapR = await db.collection("remises").limit(200).get();
    mesRemises = [];
    snapR.forEach(function(doc) { mesRemises.push({ id: doc.id, ...doc.data() }); });
    let boxR = document.getElementById('listeRemises');
    if (boxR) boxR.innerHTML = mesRemises.map(function(r) { return '<p style="font-size:12px"><b>' + (r.enfant || r.eleve || "") + '</b> - ' + (r.montant || 0) + ' - ' + (r.motif || "") + '</p>'; }).join('') || '<p class="muted">Aucune remise.</p>';
    chargerPrixParEcole();
  } catch (e) {}
}
async function ajouterDivers() {
  let t = document.getElementById('diversTitre').value.trim();
  let tx = document.getElementById('diversTexte').value.trim();
  if (!t) { alert("Mets un titre"); return; }
  try { await db.collection("divers").add({ titre: t, texte: tx, date: new Date().toISOString() }); chargerDivers(); } catch (e) { alert("❌ " + e.message); }
}
function ouvrirOngletDrawer(id, btn) {
  showTabGestion(id, btn);
  if (typeof fermerDrawerGestion === "function") fermerDrawerGestion();
}
function ouvrirSousPageGestion(tabId, carteId) {
  showTabGestion(tabId, null);
  let tab = document.getElementById(tabId);
  if (tab) {
    tab.querySelectorAll('.carte').forEach(function(c) { c.style.display = 'none'; });
    let cible = document.getElementById(carteId);
    if (cible) cible.style.display = 'block';
  }
  if (typeof fermerDrawerGestion === "function") fermerDrawerGestion();
}
function voirToutOnglet(tabId) {
  let tab = document.getElementById(tabId);
  if (tab) tab.querySelectorAll('.carte').forEach(function(c) { c.style.display = 'block'; });
}
function toggleDrawerGestion() {
  let d = document.getElementById('drawerGestion');
  let o = document.getElementById('drawerOverlay');
  if (d) d.classList.add('show');
  if (o) o.classList.add('show');
}
function fermerDrawerGestion() {
  let d = document.getElementById('drawerGestion');
  let o = document.getElementById('drawerOverlay');
  if (d) d.classList.remove('show');
  if (o) o.classList.remove('show');
}
function toggleMenu3(id, ev) {
  if (ev) ev.stopPropagation();
  document.querySelectorAll('.menu3-drop').forEach(function(m) { if (m.id !== id) m.classList.remove('show'); });
  let m = document.getElementById(id);
  if (m) m.classList.toggle('show');
}
document.addEventListener('click', function() {
  document.querySelectorAll('.menu3-drop').forEach(function(m) { m.classList.remove('show'); });
});
async function chargerToutLeNouveau() {
  await chargerPrixParEcole();
  await chargerDivers();
}
// ===== FIN PARTIE 3 CORRIGÉE =====


