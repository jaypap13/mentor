#!/usr/bin/env python3
"""Ενημερώνει αυτόματα το «Mentor - Παρουσίαση εφαρμογής.docx».

Αλλάζει μόνο δύο σημεία του εγγράφου, που είναι σημαδεμένα με bookmarks:
  - auto_date:      η ημερομηνία στο εξώφυλλο (μήνας και έτος)
  - auto_changelog: η ενότητα «Ιστορικό αλλαγών» με τις τελευταίες αλλαγές από το git

Το υπόλοιπο κείμενο και τα screenshots δεν αλλάζουν αυτόματα.
Τρέχει από το GitHub Action .github/workflows/update-presentation.yml σε κάθε push στο main.
Χρειάζεται μόνο Python 3 (καμία εξωτερική βιβλιοθήκη).
"""
import datetime, html, re, subprocess, sys, zipfile, shutil, os, tempfile

DOC = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "Mentor - Παρουσίαση εφαρμογής.docx")
MAX_ITEMS = 20
MONTHS = ["Ιανουάριος", "Φεβρουάριος", "Μάρτιος", "Απρίλιος", "Μάιος", "Ιούνιος",
          "Ιούλιος", "Αύγουστος", "Σεπτέμβριος", "Οκτώβριος", "Νοέμβριος", "Δεκέμβριος"]
SKIP = re.compile(r"(Αυτόματη ενημέρωση παρουσίασης|^Merge )")

def git_log():
    out = subprocess.run(["git", "log", "--no-merges", "-n", str(MAX_ITEMS * 2), "--date=short", "--format=%ad\t%s"],
                         capture_output=True, text=True, check=True).stdout
    items = []
    for line in out.splitlines():
        date, _, subject = line.partition("\t")
        if subject and not SKIP.search(subject):
            items.append((date, subject))
    return items[:MAX_ITEMS]

def para(date, subject):
    d = datetime.date.fromisoformat(date)
    return ('<w:p><w:pPr><w:spacing w:after="80" w:line="276" w:lineRule="auto"/><w:ind w:left="284" w:hanging="284"/></w:pPr>'
            f'<w:r><w:rPr><w:b/><w:color w:val="4D8272"/></w:rPr><w:t xml:space="preserve">{d.day:02d}/{d.month:02d}/{d.year}  </w:t></w:r>'
            f'<w:r><w:t xml:space="preserve">{html.escape(subject, quote=False)}</w:t></w:r></w:p>')

def main():
    items = git_log()
    today = datetime.date.today()
    with zipfile.ZipFile(DOC) as z:
        files = {n: z.read(n) for n in z.namelist()}
    xml = files["word/document.xml"].decode("utf8")
    new = re.sub(r'(<w:bookmarkStart w:id="901" w:name="auto_date"/>.*?<w:t[^>]*>)(.*?)(</w:t>)',
                 lambda m: m.group(1) + f"{MONTHS[today.month - 1]} {today.year}" + m.group(3), xml, count=1, flags=re.S)
    body = "".join(para(d, s) for d, s in items) or para(today.isoformat(), "Δεν υπάρχουν ακόμα αλλαγές.")
    new = re.sub(r'(<w:p><w:bookmarkStart w:id="900" w:name="auto_changelog"/></w:p>).*?(<w:p><w:bookmarkEnd w:id="900"/></w:p>)',
                 lambda m: m.group(1) + body + m.group(2), new, count=1, flags=re.S)
    if "auto_changelog" not in new or "auto_date" not in new:
        sys.exit("Δεν βρέθηκαν τα bookmarks auto_date / auto_changelog στο έγγραφο.")
    if new == xml:
        print("Καμία αλλαγή."); return
    files["word/document.xml"] = new.encode("utf8")
    fd, tmp = tempfile.mkstemp(suffix=".docx"); os.close(fd)
    with zipfile.ZipFile(tmp, "w", zipfile.ZIP_DEFLATED) as z:
        for n, data in files.items():
            z.writestr(n, data)
    shutil.move(tmp, DOC)
    print(f"Ενημερώθηκε: {len(items)} αλλαγές, ημερομηνία {MONTHS[today.month - 1]} {today.year}.")

if __name__ == "__main__":
    main()
