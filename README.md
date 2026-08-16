# Հացի արտադրության կառավարում

Պատրաստի mobile-first MVP՝ GitHub Pages-ի համար։

## Ֆայլերը

- `index.html` — կայքի կառուցվածքը
- `style.css` — դիզայն և mobile responsive ոճեր
- `app.js` — ամբողջ տրամաբանությունը և IndexedDB տվյալների պահպանումը

## GitHub Pages հրապարակում

1. Ստեղծեք GitHub repository, օրինակ՝ `bread-production`.
2. Upload արեք այս ZIP-ի ներսի բոլոր ֆայլերը repository-ի root-ում։
3. GitHub → **Settings** → **Pages**։
4. **Build and deployment** → **Deploy from a branch**։
5. Branch՝ `main`, Folder՝ `/ (root)`։
6. Save։
7. Մի քանի րոպեից GitHub-ը կտա կայքի հասցեն։

## Արագ հրամաններ

Արտադրություն:
`MM 30`

Նույն հացի քանակը կուտակվում է.
`PM 100`
`PM 50`
→ 150

Հեռացում:
`-10 PM`

Բաշխում:
`Shop1 PM 40`
`Shop2 MidM 25`
`Courier MS 10`
`Continental MidS 20`

## Տվյալների պահպանում

MVP-ն օգտագործում է browser IndexedDB։ Տվյալները պահպանվում են տվյալ սարքի/բրաուզերի մեջ և չեն անհետանում էջը refresh անելուց կամ GitHub Pages-ը վերաբացելուց հետո։

GitHub Pages-ը ինքնուրույն server-side database չի տրամադրում։ Եթե հետագայում անհրաժեշտ է, որ նույն տվյալները միաժամանակ հասանելի լինեն տարբեր հեռախոսներից/աշխատակիցներից, պետք է ավելացնել online backend/database (օրինակ՝ Supabase/PostgreSQL)։

## Excel

Excel կոճակը ստեղծում է Excel-compatible `.xls` ֆայլ՝ առանց արտաքին գրադարանի, որպեսզի կայքը մնա պարզ և GitHub Pages-ի վրա հեշտ աշխատի։
