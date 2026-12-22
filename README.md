# Dellivery NDR Rescue

**A Multilingual NDR Rescue and Delivery Operations Platform**

## Problem Statement

A prototype platform to help delivery operations teams recover failed shipments through multilingual conversations and TMS integration.

## Key Features

- NDR operations dashboard with shipment search and filters.
- 300 sample customer conversations.
- English, Hinglish, Hindi and Tamil support.
- PII-masked conversation details.
- Rule-based reply simulator.
- TMS NDR feed and shipment timeline.
- Delivery reattempt workflow with consent validation.
- Address update with pincode serviceability validation.
- COD-to-prepaid conversion.
- RTO workflow with consent validation.
- STOP opt-out protection.

## Technology Stack

- Next.js
- React
- TypeScript
- Node.js
- REST API
- TMS Sandbox API
- JSON and JSONL

## Dataset

The sample conversation dataset contains 300 records:

| Language | Conversations |
|---|---:|
| English | 94 |
| Hinglish | 88 |
| Hindi | 69 |
| Tamil | 49 |
| Total | 300 |

## Evaluation Results

The rule-based evaluation harness achieved 300 correct predictions out of 300 labeled sample conversations (100% exact action agreement). This is not live AI model accuracy.

Run evaluation:

``bash
node scripts/evaluate.js
``

Report: reports/evaluation-report.json

## Setup

Install dependencies:

``bash
npm install
``

Configure .env.local with TMS_BASE_URL and TMS_API_KEY. Never commit API credentials.

Start the application:

``bash
npm run dev
``

Open http://localhost:3000

## Important Routes

- / - Overview dashboard
- /conversations - Customer conversations
- /tms-feed - TMS NDR feed
- /shipments/[awb] - Shipment details

## Current Limitations

- WhatsApp Business API is not integrated.
- Reply engine is rule-based; no live LLM is used.
- Human takeover is a prototype workflow.
- Opt-out storage uses a local JSON file.
- Production authentication and durable storage remain future work.

## Project Status

This is a working sandbox prototype. TMS read integration, selected write workflows, consent guards, local opt-out protection and the evaluation harness have been implemented and tested. Production WhatsApp integration and live pilot metrics remain future work.

**Built for:** Forward Deployed Engineer Challenge
