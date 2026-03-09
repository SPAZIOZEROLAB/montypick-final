# MONTYPICK

MONTYPICK is a decision-support web app that helps compare Montgomery areas for a new business idea using official City of Montgomery open data.

## What it does

- lets a user choose a business type
- compares two Montgomery areas or benchmarks
- returns a weighted fit score out of 100
- explains the tradeoffs behind the recommendation
- links back to the official public datasets used in scoring

## Data sources

This project uses official City of Montgomery open data, including:

- Most Visited Locations
- Traffic Engineering Key Performance Indicators
- Received 311 Service Requests
- Environmental Nuisance (Old)
- Food Scores
- Park and Trail

Portal:

[City of Montgomery Open Data Portal](https://opendata.montgomeryal.gov/)

## Project structure

- `index.html` - main app shell
- `app.js` - UI logic and recommendation flow
- `city-data-service.js` - live data + fallback snapshot layer
- `styles.css` - visual system and responsive layout
- `data/` - local fallback snapshot data
- `assets/` - images and illustration assets

## Running locally

Open `index.html` in a browser, or serve the folder with a simple local static server.

## Deployment

This is a static front-end app and can be deployed easily on Netlify or GitHub Pages.
