# Legal requirements matrix

Engineering notes for attorney review. Not settled legal advice. Deadlines below are quoted from the cited texts and still need counsel to confirm they apply to this product.

## Constitution of the Dominican Republic

Sources: Presidency PDF (2015 text) and DGII Gaceta Oficial 2024 PDF.

- Article 44: privacy, honor, access to personal data, and principles of quality, lawfulness, loyalty, security, and purpose. Product impact: privacy notice, access, correction, deletion path.
- Article 70: habeas data. Product impact: a person can seek a court path if a request fails. The apps have no habeas-data desk.

## Law No. 172-13

Source: Presidency PDF `https://www.presidencia.gob.do/sites/default/files/statics/transparencia/marco-legal/leyes/Ley-172-13.pdf`.

- Articles 1 to 3: personal data in public or private files, national territory, public order.
- Article 5: information duty (purpose, recipients, file, identity and domicile of the responsible party, rights) and consent when consent is required.
- Article 6: definitions, including responsible party, processor (`encargado`), and international transfer.
- Articles 8 to 10: rectification in 10 business days after the claim is found valid; access in 5 business days after a personal or bailiff request; deletion exceptions for third-party harm and legal or contractual keep duties.
- Article 27: consent exceptions, including data needed for a contract.
- Article 28: assignment needs consent of at least one data subject, for related legitimate purposes.
- Articles 75 to 76: sensitive data. The product does not collect political, religious, health, or sexual-life data. A driver license is an identity document. Counsel should say whether it is sensitive under this law.
- Article 79: minors follow child-protection rules. The apps do not ask age.
- Article 80: international transfer limits.

Do not treat every RentFlow record as the same role. Account and billing may be RentFlow's own processing. Agency rental files may be agency-directed. Counsel must assign roles.

The Superintendencia de Bancos control articles in this law target credit-information companies. Do not assume that regime is the RentFlow regulator.

## Law No. 53-07

Source: PGR / Justicia PDF. Unauthorized access, data damage, and identity misuse. Product impact: acceptable-use clause. Not a security certification.

## Law No. 126-02

Source: DGII and INDOTEL PDFs. Digital documents and certified digital signatures. The rental sign flow stores a drawn signature image on a PDF. It is not an INDOTEL certified digital signature. Counsel should say what legal effect that drawn signature has.

## Law No. 358-05

Source: Pro Consumidor PDF and RAE DPEJ summary. Consumer rights, information, and Pro Consumidor. Clients use a free app and pay the agency. Agencies buy office plans. Whether RentFlow is a consumer provider, an agency is the rental provider, or both, needs counsel.

## Foreign laws

Vehicles may be priced in USD. The repo does not name target countries. GDPR, UK GDPR, and US state laws are not assumed to apply. Counsel should review after target markets and hosting region are known.

## Attorney questions

- Who is the responsible party, and what domicile must the notice publish?
- Is RentFlow a processor for agency rental files?
- Does Article 27.4 cover client booking and license hold?
- What is the legal effect of the drawn signature?
- Does Law 358-05 bind RentFlow, the agency, or both?
- What transfer basis applies once the Supabase region is known?
- May minors register or rent?
