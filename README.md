# Sakan Homes

Find the apartment that fits your life in Amman, with the numbers worked out first.

**Live demo:** [English](https://naderdweik.github.io/sakan-homes/) · [العربية](https://naderdweik.github.io/sakan-homes/ar/)

> **Concept project.** Sakan Homes is a fictional business, not a real client. This site was designed and built as a portfolio piece by Nibnee.

![Sakan Homes, English version](screenshots/en.webp)

<details>
<summary>Arabic version</summary>

![Sakan Homes, Arabic version](screenshots/ar.webp)

</details>

## The brief (fictional)

Listings lived on Facebook groups and PDFs. Renters could not tell which areas fit their budget, buyers had no idea what a mortgage would cost each month, and viewings were arranged by a chain of phone calls that often ended in no-shows.

## The solution

A calm, architectural site with filterable listings and a price slider, a saved shortlist you can compare side by side, floor plans and amenities for every flat, a mortgage and rent calculator, and a viewing picker that shows only real free slots.

## Features

- Filterable listings with a price slider and sort
- Saved favourites and side-by-side compare
- Floor plans, galleries and amenities per flat
- Mortgage and rent affordability calculator
- Viewing picker with real free slots

## Pages

Home · Listings · Property · Compare · Calculator · Viewings

## Built with

- [Astro](https://astro.build) and TypeScript
- English (`/`) and right-to-left Arabic (`/ar`)

## Run it locally

Needs Node 22.12 or newer.

```sh
npm install
npm run dev      # http://localhost:4321
npm run build    # static build in dist/
```

## Code layout

- `src/site/`: the website itself: page sections, content in both languages, and artwork
- `src/layouts/Shell.astro`: HTML shell, photo credits and language switch
- `src/pages/`: the English and Arabic routes

Photos are from [Unsplash](https://unsplash.com), loaded from its CDN, with photographers credited in the site footer.
