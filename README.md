# Amazon Product Arbitrage Analyzer (Chrome Extension)

![Extension Screenshot](demo/screenshot02.png)
![Extension Screenshot](demo/sample-output.png)

A Chrome extension that scans Amazon US product listings, extracts variant ASINs, compares product prices between Amazon US and Amazon Mexico, converts MXN prices to USD, and exports potential arbitrage opportunities.

This tool automates multi-marketplace product analysis and helps identify price differences that may indicate profitable product opportunities.

---

# Problem

Manually comparing product prices between Amazon marketplaces is time-consuming and inefficient. Sellers often need to analyze hundreds of products across different regions to identify potential arbitrage opportunities.

This extension automates the process by scanning product listings, collecting variant data, comparing prices across marketplaces, and exporting structured results for further analysis.

---

# Features

- Scan Amazon US product listing pages
- Extract product ASINs, titles, and US prices
- Detect and process product variants
- Retrieve variant prices from Amazon US
- Retrieve product prices from Amazon Mexico
- Fetch real-time MXN → USD exchange rate
- Convert Mexico prices into USD
- Store results using Chrome Storage
- Export collected data as **CSV** or **JSON**

---

# Workflow

The extension follows the workflow below:

Amazon US Listing Page
↓
Extract Product ASINs
↓
Open Product Pages
↓
Extract Variant ASINs
↓
Retrieve Variant Prices (US)
↓
Open Amazon Mexico Pages
↓
Retrieve Mexico Prices
↓
Fetch Exchange Rate (MXN → USD)
↓
Convert Prices
↓
Export Results (CSV / JSON)

---

# Example Output

Example of the data collected by the extension:

```json

[
  {
    "asin": "B0XXXXXXX1",
    "title": "Sample Product Variant A",
    "price_us": "$24.99",
    "price_mx": "$599.00 MXN",
    "price_mx_to_usd": "29.95",
    "urun_no": 1,
    "varyant_no": 0
  },
  {
    "asin": "B0XXXXXXX2",
    "title": "Sample Product Variant B",
    "price_us": "$19.99",
    "price_mx": "$549.00 MXN",
    "price_mx_to_usd": "27.45",
    "urun_no": 1,
    "varyant_no": 1
  }
]

```

The extension can export the results in CSV or JSON format for further analysis.

---

# Tech Stack

JavaScript
Chrome Extensions (Manifest V3)
Chrome Tabs API
Chrome Storage API
DOM Scraping
JSON / CSV Export

---

# Project Structure

amazon-product-arbitrage-extension
│
├── manifest.json
├── content.js
├── background.js
├── popup.js
├── popup.html
├── icon.png
│
├── README.md
├── sample_output.json
│
└── demo
    ├── screenshot1.png
    ├── screenshot2.png
    ├── screenshot3.png
    ├── sample-output.png
    └── demo-video.mp4

---

# Demo

Screenshots and demo videos are included in the demo/ folder.

Example:
    demo/
    ├── screenshot1.png
    ├── screenshot2.png
    └── demo-video.mp4

---

# Installation

1. Clone this repository
git clone https://github.com/yourusername/amazon-product-arbitrage-extension
2. Open Chrome and go to
chrome://extensions
3. Enable Developer Mode
4. Click Load unpacked
5. Select the project folder

The extension will now be installed locally.

---

# Usage

1. Open an Amazon US product listing page
2. Click the extension icon
3. Press Check Products
4. The extension will:
    - scan the page
    - detect product variants
    - fetch prices
    - compare US and Mexico prices
5. Export the results as CSV or JSON

---

# Project Status

This project is still under development and may be improved in the future.
Amazon page structures change frequently, so some selectors may require updates over time.

---

# Notes

This project is shared for educational and portfolio purposes.
The tool demonstrates browser automation, DOM scraping, data processing, and multi-marketplace price comparison.