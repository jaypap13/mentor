---
name: add-interview
description: Πρόσθεσε ή ενημέρωσε συνέντευξη ψυχολόγου στην ενότητα «Συνεντεύξεις» του Mentor (κείμενο από Word, φωτογραφία, βιογραφικό) με δομημένη, διαδραστική παρουσίαση χωρίς να αλλάξει ούτε λέξη. Χρησιμοποίησέ το όταν ο Ιάσονας στέλνει νέα συνέντευξη (.docx), φωτογραφία ή βιογραφικό ψυχολόγου, ή ζητά αλλαγή σε υπάρχουσα θεματική συνέντευξης.
---

# Προσθήκη / ενημέρωση συνέντευξης

Οι Συνεντεύξεις είναι θεματικές με ερωτοαπαντήσεις ψυχολόγων. Τα κείμενα ζουν στο backend, η εμφάνιση στο frontend.

| Τι | Πού |
|---|---|
| Κείμενα + στοιχεία ψυχολόγου | `backend/server.js`: πίνακες `*_INFO` και `INTERVIEW_THEMES` |
| Φωτογραφίες | `frontend/assets/interviews/<επώνυμο>.jpg` |
| Δομή καρτών (βελάκια, βήματα, πλαίσια) | `frontend/app.js`: `INTERVIEW_LAYOUT`, `renderInterviewCards`, `ivParagraphHtml`, `ivListItemHtml` |
| Στυλ | `frontend/style.css` (κλάσεις `iv-*`, `interview-author*`) |

## Κανόνες που δεν σπάνε ποτέ

1. **Το κείμενο δεν αλλάζει.** Ούτε λέξη, ούτε στίξη, ούτε τόνοι. Ορθογραφικά «λάθη» (π.χ. «Πως», «ΗR» με ελληνικό Η, «Αriston») μένουν όπως δόθηκαν. Μόνο χωρίζεται σε κομμάτια.
2. **Η έντονη (bold) επικεφαλίδα του Word** γίνεται μόνο ο `title` της θεματικής (κουμπί + τίτλος) και **παραλείπεται από το κείμενο**.
3. Το **βιογραφικό** μπαίνει ακριβώς όπως δόθηκε. Οι παράγραφοι χωρίζονται με `\n\n` (το CSS έχει `white-space: pre-line`).
4. Αν λείπει **όνομα** ψυχολόγου ή **φωτογραφία**, ζήτα τα. Μη μαντεύεις και μη βάζεις placeholder.
5. Νέες ετικέτες UI (π.χ. «Ορισμός», «Βήμα-βήμα», κείμενο κουμπιού) επιτρέπονται, αλλά λίγες και ουδέτερες. Δεν προσθέτεις περιεχόμενο που δεν είπε ο/η ψυχολόγος.

## Βήματα

### 1. Διάβασε το Word
```bash
D=<scratchpad>/iv && mkdir -p $D && cp "<upload>.docx" $D/in.docx
pandoc -t markdown $D/in.docx -o $D/in.md   # για να δεις bold / δομή
pandoc -t plain --wrap=none $D/in.docx -o $D/in.txt   # για τον έλεγχο λέξη-λέξη
```
Βρες: επικεφαλίδα (bold) → `title` θεματικής, ερωτήσεις → `title` κάθε item, απαντήσεις → `body`, εισαγωγή χωρίς ερώτηση → item με `title: ""`, κλείσιμο τύπου «Υστερόγραφο:» / «Μια τελευταία σκέψη:» → item με title που **τελειώνει σε `:`** (γίνεται κάρτα κλεισίματος και δεν μπαίνει στα περιεχόμενα). Αριθμοί στις ερωτήσεις μπαίνουν μόνο αν υπάρχουν στο Word.

### 2. Φωτογραφία
Τετράγωνο crop γύρω από το πρόσωπο, 600×600, JPEG:
```bash
python3 -I -c "
from PIL import Image
im=Image.open('<upload>.jpg').convert('RGB'); w,h=im.size
s=min(w,h,700); cx,cy=int(w*0.5),int(h*0.4)   # ρύθμισε cx,cy ώστε το πρόσωπο να είναι στο κέντρο
l=max(0,min(w-s,cx-s//2)); t=max(0,min(h-s,cy-s//2))
im.crop((l,t,l+s,t+s)).resize((600,600)).save('frontend/assets/interviews/<eponymo>.jpg',quality=86)"
```
Δες το αποτέλεσμα (Read) πριν συνεχίσεις.

### 3. Backend (`backend/server.js`)
- Νέος πίνακας `const <ΘΕΜΑ>_INFO = [ { title, body }, … ];` πάνω από το `const INTERVIEW_THEMES = [`, με σχόλιο «κείμενο ψυχολόγου, όπως δόθηκε».
- Νέα γραμμή στο `INTERVIEW_THEMES`:
  `{ id: "<λατινικά-χωρίς-κενά>", title, description, sections: X_INFO.filter((i) => i.title).map((i) => i.title), items: X_INFO, author: { name, photo: "assets/interviews/<eponymo>.jpg", bio } }`
- Το `description` είναι μια σύντομη περίληψη για τον AI coach (όχι ορατή στον χρήστη).
- Για **ψυχολόγο σε υπάρχουσα θεματική** (π.χ. burnout): πρόσθεσε μόνο το `author: {…}` στη γραμμή της.
- Έλεγξε σύνταξη: `node -e "require('vm').createScript(require('fs').readFileSync('backend/server.js','utf8'))"`

### 4. Δομή καρτών (`INTERVIEW_LAYOUT` στο `frontend/app.js`)
Κλειδί = ακριβώς ο `title` του item. Διάλεξε ό,τι βοηθά τον αναγνώστη να καταλάβει (βελάκια, βήματα, πλαίσια). Όλες οι επιλογές **μόνο χωρίζουν** το κείμενο:

| Επιλογή | Τι κάνει | Πότε |
|---|---|---|
| `icon: "ti-…"` | εικονίδιο στο σήμα της κάρτας (Tabler 2.47) | ερωτήσεις χωρίς αριθμό |
| `breaks: ["φράση", …]` | νέα παράγραφος πριν από κάθε φράση | πάντα, για να σπάσουν μεγάλα κομμάτια |
| `lead: true` | 1η παράγραφος τονισμένη | εισαγωγική πρόταση-κλειδί |
| `definition: true` (μαζί με `list`) | 1η παράγραφος σε πλαίσιο «Ορισμός» | «Τι είναι το …» |
| `list: { from, style: "arrows", label? }` | παράγραφοι από το `from` και μετά γίνονται λίστα με βελάκια | χαρακτηριστικά, συμπτώματα, επιπτώσεις |
| `list: { from, style: "steps", label? }` | αριθμημένα βήματα με γραμμή σύνδεσης | «Πώς αντιμετωπίζεις…», συμβουλές με σειρά |
| `tip: { start, icon, action: { label, nav } }` | μέσα σε σημείο λίστας, από τη φράση `start` γίνεται πλαίσιο + κουμπί που ανοίγει οθόνη | όταν το κείμενο αναφέρει κάτι που υπάρχει στην εφαρμογή (αναπνοή → `breathing-select`, μυϊκή χαλάρωση → `muscle-select`, μουσική → `music-select`, μέντορες → `mentors`) |
| `highlight: "φράση"` | από τη φράση ως το τέλος → πλαίσιο-παράθεμα | φράση-κλειδί, κλείσιμο |
| `note: "φράση"` | → πλαίσιο πληροφορίας | στοιχεία, πηγές (π.χ. ΠΟΥ) |
| `alert: "φράση"` | → πλαίσιο προσοχής | «αν νιώθεις ότι…», επείγοντα |
| `flow: { start, end }` | αλυσίδα «α → β → γ» ως διάγραμμα | μόνο αν το κείμενο έχει ήδη `→` |

Αυτόματα (χωρίς ρύθμιση): περιεχόμενα στην αρχή όταν υπάρχουν ≥3 ερωτήσεις, «1. … 2. … 3.» σε μία παράγραφο → αριθμημένη λίστα, γραμμές «- Τίτλος: κείμενο» → κάρτες συμβουλών.

Οι φράσεις στα `breaks`/`tip`/`highlight` πρέπει να υπάρχουν αυτούσιες στο κείμενο (και να έχουν κενό πριν, για τα `breaks`).

### 5. Έλεγχος
**α) Λέξη-λέξη με το Word** (πρέπει να βγει `IDENTICAL`):
```bash
node -e "
const s=require('fs').readFileSync('backend/server.js','utf8');
const a=s.indexOf('const BURNOUT_INFO'), b=s.indexOf('// Όλες οι θεματικές');
const T=new Function('app',s.slice(a,b)+';return INTERVIEW_THEMES;')({get(){}});
require('fs').writeFileSync('$D/themes.json',JSON.stringify(T.map(({id,title,items,author})=>({id,title,items,author:author||null}))));"
python3 -I -c "
import json,re; T=json.load(open('$D/themes.json')); m=[t for t in T if t['id']=='<id>'][0]
n=lambda t: re.sub(r'\s+',' ',t).strip()
mine=' '.join([m['title']]+[x for it in m['items'] for x in (it['title'],it['body'])])
print('IDENTICAL' if n(mine)==n(open('$D/in.txt').read()) else 'DIFF')"
```
**β) Εμφάνιση** σε headless Chromium (390×844): άνοιξε `frontend/index.html` με stub για `window.supabase` (το `auth.getSession` να επιστρέφει `{data:{session:null}}`) και `window.pdfjsLib`, κάνε route το `/api/interviews` στο `themes.json`, και κάλεσε `state.selectedInterviewTheme='<id>'; showScreen('burnout-info')`. Για screenshot όλης της σελίδας βάλε ψηλό viewport (π.χ. 390×7400) και κρύψε `#tab-bar, .help-now-btn`. Έλεγξε: κουμπί θεματικής, φωτογραφία, βιογραφικό, βελάκια/βήματα, ότι τα κουμπιά `data-iv-nav` ανοίγουν τη σωστή οθόνη, και μηδέν `pageerror`. Τα εικονίδια Tabler μπορεί να μη φορτώνουν στο τεστ (CDN), αυτό είναι φυσιολογικό.

### 6. Παράδοση
- Commit στο branch της συνεδρίας, push, PR με περιγραφή (τι μπήκε, πώς δομήθηκε, ότι ελέγχθηκε λέξη-λέξη).
- **Merge μόνο αν το ζητήσει ο Ιάσονας.**
- Πες του ότι το κείμενο το σερβίρει ο server στο **Render**: η αλλαγή εμφανίζεται online αφού γίνει merge και ενημερωθεί το Render, όχι μόνο το Vercel.
- Απάντηση στα ελληνικά, σύντομη: τι μπήκε, πώς δομήθηκε, screenshot, link του PR.
