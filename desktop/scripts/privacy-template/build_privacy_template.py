#!/usr/bin/env python3
"""Builds the privacy notice template (.odt) shared by AssociaGo and LibrePM.

Standard library only; the archive is reproducible (fixed timestamps), so both
apps can ship the same bytes and check them by SHA-256.

    python3 build_privacy_template.py <output.odt>
"""
import hashlib
import sys
import zipfile
from xml.sax.saxutils import escape

TITLE = "Informativa sul trattamento dei dati personali"
SUBTITLE = "ai sensi degli artt. 13 e 14 del Regolamento (UE) 2016/679 (GDPR)"

NOTICE = ("MODELLO DA ADATTARE. Sostituisci i testi tra [parentesi quadre] e togli le voci che non riguardano il tuo ente. "
          "Il modello è un punto di partenza e non è una consulenza legale: fallo verificare da un professionista o "
          "dal referente privacy dell'ente prima di usarlo. Consegna l'informativa a ogni persona registrata in "
          "anagrafica e conserva la copia firmata.")

# (heading, [paragraph or ("list", [items])])
SECTIONS = [
    ("1. Titolare del trattamento", [
        "[Denominazione dell'ente], con sede in [indirizzo completo], codice fiscale [codice fiscale], "
        "email [indirizzo email], PEC [indirizzo PEC, se presente].",
        "Responsabile della protezione dei dati (DPO): [nome e contatti, se nominato; altrimenti togliere la frase].",
    ]),
    ("2. Dati trattati", [
        ("list", [
            "dati anagrafici e di contatto: nome, cognome, data e luogo di nascita, codice fiscale, indirizzo, telefono, email;",
            "dati del rapporto con l'ente: iscrizione, numero di tessera, quote, cariche, ruoli, presenze, partecipazione ad attività ed eventi;",
            "[solo se pertinente] certificato medico per l'attività sportiva, che contiene dati relativi alla salute;",
            "[solo con consenso] fotografie e riprese video realizzate durante le attività.",
        ]),
    ]),
    ("3. Finalità e basi giuridiche", [
        ("list", [
            "a) gestione del rapporto associativo o di collaborazione e delle attività: esecuzione del rapporto (art. 6.1.b GDPR);",
            "b) tenuta del libro soci e dei registri, adempimenti contabili, fiscali e assicurativi: obbligo di legge (art. 6.1.c GDPR);",
            "c) [solo se pertinente] verifica dell'idoneità all'attività sportiva prevista dalla normativa: obbligo di legge (art. 6.1.c e art. 9.2 GDPR);",
            "d) invio di comunicazioni informative e newsletter: consenso (art. 6.1.a GDPR), revocabile in ogni momento;",
            "e) pubblicazione di fotografie e video su sito, social e materiale dell'ente: consenso (art. 6.1.a GDPR), revocabile in ogni momento.",
        ]),
    ]),
    ("4. Modalità del trattamento e strumenti", [
        "I dati sono trattati da persone autorizzate dall'ente, con strumenti informatici e cartacei e con misure di "
        "sicurezza adeguate. L'ente usa il software gestionale [nome del software, es. AssociaGo o LibrePM].",
        "I dati sono conservati [su un database locale nei dispositivi dell'ente] / [su un database remoto gestito da "
        "[nome del fornitore], con server in [paese]]. Indicare la soluzione effettivamente in uso.",
    ]),
    ("5. Destinatari dei dati", [
        ("list", [
            "componenti del consiglio direttivo e collaboratori autorizzati;",
            "[fornitore del database remoto o dell'hosting], nominato responsabile del trattamento (art. 28 GDPR);",
            "[consulente contabile o fiscale];",
            "[federazioni, enti di promozione, compagnie assicurative, RUNTS], quando previsto dall'affiliazione o dalla legge;",
            "autorità pubbliche, nei casi previsti dalla legge.",
        ]),
        "I dati non sono diffusi, salvo le immagini per cui hai dato il consenso.",
    ]),
    ("6. Trasferimento fuori dall'Unione europea", [
        "[I dati non sono trasferiti fuori dall'Unione europea.] / [I dati sono trasferiti in [paese] con le garanzie "
        "previste dagli artt. 44-49 GDPR, ad esempio clausole contrattuali standard.]",
    ]),
    ("7. Durata della conservazione", [
        ("list", [
            "dati del rapporto: per la sua durata e poi per [10] anni, per gli obblighi civilistici e fiscali;",
            "libro soci: per il tempo previsto dalla legge e dallo statuto;",
            "certificato medico: per la sua validità e per il tempo richiesto dalla normativa sportiva;",
            "dati trattati con il consenso: fino alla revoca del consenso.",
        ]),
    ]),
    ("8. Natura del conferimento", [
        "Il conferimento dei dati per le finalità a), b) e c) è necessario: senza questi dati l'ente non può "
        "instaurare o gestire il rapporto. Il consenso per le finalità d) ed e) è facoltativo e il rifiuto non ha "
        "conseguenze sul rapporto.",
    ]),
    ("9. Diritti dell'interessato", [
        "Puoi chiedere in ogni momento l'accesso ai tuoi dati, la rettifica, la cancellazione, la limitazione del "
        "trattamento, la portabilità e opporti al trattamento (artt. 15-22 GDPR), scrivendo a [indirizzo email]. "
        "Puoi revocare i consensi senza pregiudicare i trattamenti già eseguiti. Hai diritto di proporre reclamo al "
        "Garante per la protezione dei dati personali (www.garanteprivacy.it).",
    ]),
]

DECLARATION = ("Il/La sottoscritto/a ______________________________________, codice fiscale "
               "________________________, dichiara di aver ricevuto e letto la presente informativa.")
CONSENTS = [
    "d) comunicazioni informative e newsletter",
    "e) pubblicazione di fotografie e video",
]
MINOR = ("Per un interessato minorenne firma chi esercita la responsabilità genitoriale: "
         "______________________________________ (nome, cognome e firma).")


def p(style, text):
    return f'<text:p text:style-name="{style}">{escape(text)}</text:p>'


def content_xml():
    body = [p("Title", TITLE), p("Subtitle", SUBTITLE), p("Notice", NOTICE)]
    for heading, blocks in SECTIONS:
        body.append(f'<text:h text:style-name="Heading" text:outline-level="2">{escape(heading)}</text:h>')
        for block in blocks:
            if isinstance(block, tuple):
                items = "".join(f"<text:list-item>{p('Body', item)}</text:list-item>" for item in block[1])
                body.append(f'<text:list text:style-name="Bullets">{items}</text:list>')
            else:
                body.append(p("Body", block))
    body.append('<text:h text:style-name="Heading" text:outline-level="2">Dichiarazione di ricevuta e consensi</text:h>')
    body.append(p("Plain", DECLARATION))
    for consent in CONSENTS:
        body.append(p("Plain", f"{consent}:   ☐ acconsento     ☐ non acconsento"))
    body.append(p("Spaced", "Luogo e data ______________________________          Firma ______________________________"))
    body.append(p("Small", MINOR))
    return f"""<?xml version="1.0" encoding="UTF-8"?>
<office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0"
 xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0"
 xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0"
 xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" office:version="1.3">
<office:automatic-styles>
 <text:list-style style:name="Bullets">
  <text:list-level-style-bullet text:level="1" text:bullet-char="•">
   <style:list-level-properties text:list-level-position-and-space-mode="label-alignment">
    <style:list-level-label-alignment text:label-followed-by="listtab" fo:text-indent="-0.5cm" fo:margin-left="1cm"/>
   </style:list-level-properties>
  </text:list-level-style-bullet>
 </text:list-style>
</office:automatic-styles>
<office:body><office:text>{''.join(body)}</office:text></office:body>
</office:document-content>
"""


STYLES = """<?xml version="1.0" encoding="UTF-8"?>
<office:document-styles xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0"
 xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0"
 xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0"
 xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" office:version="1.3">
<office:font-face-decls/>
<office:styles>
 <style:default-style style:family="paragraph">
  <style:paragraph-properties fo:margin-bottom="0.18cm" fo:line-height="125%"/>
  <style:text-properties fo:font-size="10.5pt" fo:language="it" fo:country="IT"/>
 </style:default-style>
 <style:style style:name="Body" style:family="paragraph"><style:paragraph-properties fo:text-align="justify"/></style:style>
 <style:style style:name="Title" style:family="paragraph">
  <style:paragraph-properties fo:text-align="center" fo:margin-bottom="0.1cm"/>
  <style:text-properties fo:font-size="16pt" fo:font-weight="bold"/>
 </style:style>
 <style:style style:name="Subtitle" style:family="paragraph">
  <style:paragraph-properties fo:text-align="center" fo:margin-bottom="0.5cm"/>
  <style:text-properties fo:font-size="11pt" fo:font-style="italic"/>
 </style:style>
 <style:style style:name="Notice" style:family="paragraph">
  <style:paragraph-properties fo:padding="0.25cm" fo:border="0.5pt solid #7a5c00" fo:background-color="#fff4cc" fo:margin-bottom="0.5cm"/>
  <style:text-properties fo:font-size="9.5pt" fo:color="#3d2e00"/>
 </style:style>
 <style:style style:name="Heading" style:family="paragraph">
  <style:paragraph-properties fo:margin-top="0.4cm" fo:margin-bottom="0.15cm" fo:keep-with-next="always"/>
  <style:text-properties fo:font-size="11.5pt" fo:font-weight="bold"/>
 </style:style>
 <style:style style:name="Plain" style:family="paragraph"><style:paragraph-properties fo:text-align="start"/></style:style>
 <style:style style:name="Spaced" style:family="paragraph"><style:paragraph-properties fo:margin-top="1cm"/></style:style>
 <style:style style:name="Small" style:family="paragraph">
  <style:paragraph-properties fo:margin-top="0.6cm"/><style:text-properties fo:font-size="9pt"/>
 </style:style>
</office:styles>
<office:automatic-styles>
 <style:page-layout style:name="A4">
  <style:page-layout-properties fo:page-width="21cm" fo:page-height="29.7cm" fo:margin-top="2cm" fo:margin-bottom="2cm" fo:margin-left="2.2cm" fo:margin-right="2.2cm"/>
 </style:page-layout>
</office:automatic-styles>
<office:master-styles><style:master-page style:name="Standard" style:page-layout-name="A4"/></office:master-styles>
</office:document-styles>
"""

META = """<?xml version="1.0" encoding="UTF-8"?>
<office:document-meta xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0"
 xmlns:meta="urn:oasis:names:tc:opendocument:xmlns:meta:1.0" xmlns:dc="http://purl.org/dc/elements/1.1/" office:version="1.3">
<office:meta><dc:title>Informativa privacy - modello</dc:title><dc:language>it-IT</dc:language>
<meta:generator>AssociaGo/LibrePM privacy template 1</meta:generator></office:meta>
</office:document-meta>
"""

MANIFEST = """<?xml version="1.0" encoding="UTF-8"?>
<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.3">
 <manifest:file-entry manifest:full-path="/" manifest:version="1.3" manifest:media-type="application/vnd.oasis.opendocument.text"/>
 <manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/>
 <manifest:file-entry manifest:full-path="styles.xml" manifest:media-type="text/xml"/>
 <manifest:file-entry manifest:full-path="meta.xml" manifest:media-type="text/xml"/>
</manifest:manifest>
"""


def build(path):
    entries = [("mimetype", "application/vnd.oasis.opendocument.text", zipfile.ZIP_STORED),
               ("META-INF/manifest.xml", MANIFEST, zipfile.ZIP_DEFLATED),
               ("meta.xml", META, zipfile.ZIP_DEFLATED),
               ("styles.xml", STYLES, zipfile.ZIP_DEFLATED),
               ("content.xml", content_xml(), zipfile.ZIP_DEFLATED)]
    with zipfile.ZipFile(path, "w") as odt:
        for name, data, method in entries:
            info = zipfile.ZipInfo(name, date_time=(1980, 1, 1, 0, 0, 0))  # reproducible bytes
            info.compress_type = method
            info.external_attr = 0o644 << 16
            odt.writestr(info, data.encode("utf-8"))
    with open(path, "rb") as built:
        return hashlib.sha256(built.read()).hexdigest()


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    print(build(sys.argv[1]))
